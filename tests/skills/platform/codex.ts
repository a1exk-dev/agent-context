// The Codex adapter: `codex exec --json` in a temporary home and a temporary
// CODEX_HOME. The `--json` events give the steps of the main agent. The
// rollout files in the temporary CODEX_HOME give the model and the effort of
// each thread and the steps of each child thread. The parsers and the reader
// call no Bun API, so vitest can import them on Node.
// cspell:ignore collab

import {
    copyFileSync,
    cpSync,
    existsSync,
    mkdirSync,
    mkdtempSync,
    readdirSync,
    readFileSync,
    rmSync,
    writeFileSync,
} from "node:fs";
import { homedir, tmpdir } from "node:os";
import { basename, join } from "node:path";
import type {
    Adapter,
    PromptRequest,
    RunRequest,
    Session,
    SessionValues,
} from "./adapter.ts";
import { type Env, withoutOtherMarkers } from "./detect.ts";
import { resultText, spawnTimed, lines as streamLines } from "./lib.ts";
import {
    hitUsageLimit,
    type Input,
    type ParseOptions,
    type RunRecord,
    type Step,
    type SubagentRecord,
    type ToolKind,
    type ToolStep,
} from "./run-record.ts";

// One `--json` event of `codex exec` (codex-rs/exec/src/exec_events.rs).
type CodexItem = {
    id?: string;
    type?: string;
    text?: string;
    command?: string;
    aggregated_output?: string;
    exit_code?: number | null;
    status?: string;
    changes?: { path?: string; kind?: string }[];
    server?: string;
    tool?: string;
    arguments?: unknown;
    result?: { content?: unknown } | null;
    error?: { message?: string } | null;
    prompt?: string | null;
    receiver_thread_ids?: string[];
    agents_states?: Record<string, { message?: string | null }>;
    query?: string;
    items?: unknown[];
};
type CodexEvent = {
    type?: string;
    thread_id?: string;
    item?: CodexItem;
    usage?: Record<string, number>;
    error?: { message?: string };
    message?: string;
};

// One line of a rollout file (codex-rs/history/src/rollout_payload.rs).
type RolloutLine = { type?: string; payload?: Record<string, unknown> };

function parseLine<T>(line: string): T[] {
    try {
        const value = JSON.parse(line) as unknown;
        return typeof value === "object" && value !== null ? [value as T] : [];
    } catch {
        return [];
    }
}

// The words of a command that Codex joined with shell quotes, or null for a
// quote with no end.
function shellWords(text: string): string[] | null {
    const words: string[] = [];
    let word = "";
    let inWord = false;
    let i = 0;
    while (i < text.length) {
        const ch = text[i] as string;
        if (ch === "'") {
            const end = text.indexOf("'", i + 1);
            if (end === -1) return null;
            word += text.slice(i + 1, end);
            inWord = true;
            i = end + 1;
        } else if (ch === '"') {
            i++;
            while (i < text.length && text[i] !== '"') {
                if (text[i] === "\\" && '"\\$`'.includes(text[i + 1] ?? "")) {
                    i++;
                }
                word += text[i];
                i++;
            }
            if (i >= text.length) return null;
            inWord = true;
            i++;
        } else if (ch === "\\" && i + 1 < text.length) {
            word += text[i + 1];
            inWord = true;
            i += 2;
        } else if (/\s/.test(ch)) {
            if (inWord) words.push(word);
            word = "";
            inWord = false;
            i++;
        } else {
            word += ch;
            inWord = true;
            i++;
        }
    }
    if (inWord) words.push(word);
    return words;
}

// The script of `<shell> -lc <script>`. Codex runs each command in a shell
// and reports this form. A different command stays as it is.
function shellScript(words: string[]): string | null {
    const [shell, flag, script] = words;
    const isShell = /(^|\/)(ba|z|da)?sh$/.test(shell ?? "");
    return words.length === 3 && isShell && /^-l?c$/.test(flag ?? "")
        ? (script as string)
        : null;
}

function commandText(command: string): string {
    const words = shellWords(command);
    return (words && shellScript(words)) ?? command;
}

// A shell command reads the SKILL.md of the Skill under test. Codex has no
// Skill tool, so the agent reads a Skill with a shell command.
function readsSkill(command: string, skill: string): boolean {
    return new RegExp(`(^|[^\\w-])${skill}/SKILL\\.md`).test(command);
}

const shellKind = (command: string, skill: string): ToolKind =>
    readsSkill(command, skill) ? "skill-load" : "shell";

// The kind, the raw name, and the input of an item of the `--json` events,
// or null for an item that is not a tool call.
function itemCall(
    item: CodexItem,
    skill: string,
): Pick<ToolStep, "kind" | "rawName" | "input"> | null {
    switch (item.type) {
        case "command_execution": {
            const command = commandText(item.command ?? "");
            return {
                kind: shellKind(command, skill),
                rawName: "command_execution",
                input: { command },
            };
        }
        case "file_change":
            return {
                kind: "edit",
                rawName: "file_change",
                input: { changes: item.changes ?? [] },
            };
        case "collab_tool_call":
            return {
                kind: item.tool === "spawn_agent" ? "subagent" : "other",
                rawName: item.tool ?? "",
                input: {
                    prompt: item.prompt ?? null,
                    receiver_thread_ids: item.receiver_thread_ids ?? [],
                },
            };
        case "mcp_tool_call":
            return {
                kind: "other",
                rawName: `${item.server}.${item.tool}`,
                input: (item.arguments ?? {}) as Input,
            };
        case "web_search":
            return {
                kind: "other",
                rawName: "web_search",
                input: { query: item.query ?? "" },
            };
        case "todo_list":
            return {
                kind: "other",
                rawName: "todo_list",
                input: { items: item.items ?? [] },
            };
        default:
            return null;
    }
}

// The output and the error flag of a completed tool call.
function itemResult(item: CodexItem): { output: string; error: boolean } {
    const failed = item.status === "failed" || item.status === "declined";
    switch (item.type) {
        case "command_execution":
            return {
                output: item.aggregated_output ?? "",
                error: failed || (item.exit_code ?? 0) !== 0,
            };
        case "file_change":
            return {
                output: (item.changes ?? [])
                    .map((change) => `${change.kind} ${change.path}`)
                    .join("\n"),
                error: failed,
            };
        case "collab_tool_call":
            return {
                output: Object.values(item.agents_states ?? {})
                    .flatMap((state) => (state.message ? [state.message] : []))
                    .join("\n"),
                error: failed,
            };
        case "mcp_tool_call":
            return {
                output: item.error?.message ?? resultText(item.result?.content),
                error: failed,
            };
        default:
            return { output: "", error: failed };
    }
}

const forcedStep = (skill: string): ToolStep => ({
    kind: "skill-load",
    id: "forced",
    rawName: `$${skill}`,
    input: { skill },
    output: null,
    error: false,
});

// Ends each spawn_agent call whose thread the completed wait call `item`
// reports on.
function endSpawns(steps: Step[], item: CodexItem, at: number): void {
    const threads = Object.keys(item.agents_states ?? {});
    for (const step of steps) {
        if (step.kind !== "subagent" || step.end !== undefined) continue;
        const own = step.input.receiver_thread_ids as string[];
        if (own.some((thread) => threads.includes(thread))) step.end = at;
    }
}

// The run record of the `--json` events of a run so far, with no model and
// no subagents. Each `codex exec` and `codex exec resume` process starts with
// a `thread.started` event and numbers its items from `item_0`, so the steps
// of the second process and later get the process number in their ids. A
// forced Skill loads with the prompt and gives no tool call, so the record
// starts with one `skill-load` step for it. The last message is the last
// agent message of the last turn, when that turn completed. A run whose last
// turn did not complete gives the `error` outcome. The adapter sets
// `timeout` and the early stop. `at` and `end` of a tool step are the
// numbers of its first and its completed event. The events have no
// messages: a call starts a new message when a result or an agent message
// came after the start of the call before it. A spawn_agent call ends with
// the wait call that gives the report of its thread.
export function parseCodexEvents(
    lines: string[],
    options: ParseOptions,
): RunRecord {
    const events = lines.flatMap((line) => parseLine<CodexEvent>(line));
    const steps: Step[] = options.forced ? [forcedStep(options.skill)] : [];
    const calls = new Map<string, ToolStep>();
    let process = 0;
    let turnText = "";
    let ended: CodexEvent | undefined;
    let usage: Record<string, number> = {};
    let limit = false;
    let messages = 0;
    let newMessage = true;

    events.forEach((event, at) => {
        if (event.type === "thread.started") process++;
        if (event.type === "turn.started") {
            turnText = "";
            ended = undefined;
        }
        if (event.type === "turn.completed" || event.type === "turn.failed") {
            ended = event;
        }
        if (event.type === "turn.completed") usage = event.usage ?? {};
        const message = event.message ?? event.error?.message ?? "";
        if (hitUsageLimit(message)) limit = true;
        const item = event.item;
        if (!item || !event.type?.startsWith("item.")) return;
        if (item.type === "agent_message") {
            if (event.type === "item.completed" && item.text) {
                steps.push({ kind: "text", text: item.text });
                turnText = item.text;
                newMessage = true;
            }
            return;
        }
        const call = itemCall(item, options.skill);
        if (!call) return;
        const id = process > 1 ? `${item.id}@${process}` : (item.id ?? "");
        let step = calls.get(id);
        if (!step) {
            if (newMessage) messages++;
            newMessage = false;
            step = {
                ...call,
                id,
                output: null,
                error: false,
                message: `message-${messages}`,
                at,
            };
            steps.push(step);
            calls.set(id, step);
        }
        Object.assign(step, call);
        if (event.type === "item.completed") {
            Object.assign(step, itemResult(item));
            newMessage = true;
            if (step.rawName !== "spawn_agent") step.end = at;
            if (step.rawName === "wait") endSpawns(steps, item, at);
        }
    });

    const completed = ended?.type === "turn.completed";
    // Codex gives the input tokens with the cached input tokens in them, and
    // the total of the thread so far in each `turn.completed` event.
    const cached = usage.cached_input_tokens ?? 0;
    return {
        platform: "codex",
        model: null,
        effort: "unknown",
        steps,
        subagents: [],
        lastMessage: completed ? turnText : "",
        tokens: {
            input: (usage.input_tokens ?? 0) - cached,
            output: usage.output_tokens ?? 0,
            cacheRead: cached,
            cacheWrite: usage.cache_write_input_tokens ?? 0,
        },
        // The events and the rollout files of Codex give no cost.
        costUsd: null,
        outcome: limit ? "limit" : completed ? "completed" : "error",
    };
}

// The model and the effort of a `turn_context` line. A `turn_context` with no
// `effort` gives the effort `default`. A line with a value of a wrong type
// gives null.
function turnValues(payload: Record<string, unknown> | undefined) {
    const model = payload?.model;
    const effort = payload?.effort ?? "default";
    if (typeof model !== "string" || model === "") return null;
    if (typeof effort !== "string" || effort === "") return null;
    return { model, effort };
}

// The values of the last `turn_context` line that parses, or null.
function lastTurnContext(entries: RolloutLine[]) {
    const last = entries.findLast((entry) => entry.type === "turn_context");
    return last ? turnValues(last.payload) : null;
}

type Thread = {
    id: string;
    parent: string | null;
    nickname: string | null;
    values: { model: string; effort: string } | null;
    steps: Step[];
    lastMessage: string;
};

// The command of a shell tool call in a rollout file.
function rolloutCommand(name: string, args: Input): string | null {
    if (name === "exec_command") return String(args.cmd ?? "");
    if (name === "shell_command") return String(args.command ?? "");
    if (name === "shell" && Array.isArray(args.command)) {
        const words = args.command.map(String);
        return shellScript(words) ?? words.join(" ");
    }
    return null;
}

const ROLLOUT_KINDS: Record<string, ToolKind> = {
    apply_patch: "edit",
    spawn_agent: "subagent",
    request_user_input: "question",
};

// The tool call of a `function_call`, `custom_tool_call`, or
// `local_shell_call` item of a rollout file, or null for another item.
function rolloutCall(
    payload: Record<string, unknown>,
    skill: string,
): ToolStep | null {
    const id = String(payload.call_id ?? "");
    const name = String(payload.name ?? payload.type);
    let input: Input;
    if (payload.type === "function_call") {
        input = parseLine<Input>(String(payload.arguments ?? ""))[0] ?? {};
    } else if (payload.type === "custom_tool_call") {
        input = { input: payload.input };
    } else if (payload.type === "local_shell_call") {
        const action = (payload.action ?? {}) as Input;
        input = { command: action.command ?? [] };
    } else {
        return null;
    }
    const command = rolloutCommand(
        payload.type === "local_shell_call" ? "shell" : name,
        input,
    );
    if (command !== null) {
        return {
            kind: shellKind(command, skill),
            id,
            rawName: name,
            input: { ...input, command },
            output: null,
            error: false,
        };
    }
    const kind = ROLLOUT_KINDS[name] ?? "other";
    return { kind, id, rawName: name, input, output: null, error: false };
}

// One thread of a rollout file, or null for a file with no `session_meta`
// line.
function parseRollout(lines: string[], skill: string): Thread | null {
    const entries = lines.flatMap((line) => parseLine<RolloutLine>(line));
    const meta = entries.find((entry) => entry.type === "session_meta");
    if (!meta?.payload?.id) return null;
    const source = meta.payload.source as {
        subagent?: {
            thread_spawn?: {
                parent_thread_id?: string;
                agent_nickname?: string;
            };
        };
    };
    const spawn = source?.subagent?.thread_spawn;
    const steps: Step[] = [];
    const calls = new Map<string, ToolStep>();
    let lastMessage = "";
    for (const entry of entries) {
        const payload = entry.payload;
        if (entry.type !== "response_item" || !payload) continue;
        if (payload.type === "message" && payload.role === "assistant") {
            const text = resultText(payload.content);
            if (text) {
                steps.push({ kind: "text", text });
                lastMessage = text;
            }
            continue;
        }
        const output = calls.get(String(payload.call_id ?? ""));
        if (
            output &&
            (payload.type === "function_call_output" ||
                payload.type === "custom_tool_call_output")
        ) {
            output.output = resultText(payload.output);
            continue;
        }
        const call = rolloutCall(payload, skill);
        if (call) {
            steps.push(call);
            calls.set(call.id, call);
        }
    }
    return {
        id: String(meta.payload.id),
        parent: spawn?.parent_thread_id ?? null,
        nickname:
            spawn?.agent_nickname ??
            (meta.payload.agent_nickname as string | undefined) ??
            null,
        values: lastTurnContext(entries),
        steps,
        lastMessage,
    };
}

// The run record of a run: the steps of the `--json` events, the model and
// the effort of the rollout file of the run, and one subagent record for each
// thread below the thread of the run. A child thread names its parent thread
// in `session_meta`. A subagent record has the id of the `spawn_agent` step
// that started its thread, else the id of its thread. Without the rollout
// file of the run, the model is null and the effort is `unknown`.
export function codexRecord(
    events: string[],
    rollouts: string[][],
    options: ParseOptions,
): RunRecord {
    const record = parseCodexEvents(events, options);
    const started = events
        .flatMap((line) => parseLine<CodexEvent>(line))
        .find((event) => event.type === "thread.started");
    const threads = rollouts.flatMap(
        (lines) => parseRollout(lines, options.skill) ?? [],
    );
    const main = threads.find((thread) => thread.id === started?.thread_id);
    if (!main) return record;
    const subagents: SubagentRecord[] = [];
    const parents = [main.id];
    for (let i = 0; i < parents.length; i++) {
        for (const thread of threads) {
            if (thread.parent !== parents[i]) continue;
            parents.push(thread.id);
            const spawn = record.steps.find(
                (step) =>
                    step.kind === "subagent" &&
                    (step.input.receiver_thread_ids as string[]).includes(
                        thread.id,
                    ),
            );
            subagents.push({
                id: spawn?.kind === "subagent" ? spawn.id : thread.id,
                description: thread.nickname ?? thread.id,
                model: thread.values?.model ?? null,
                effort: thread.values?.effort ?? "unknown",
                steps: thread.steps,
                lastMessage: thread.lastMessage,
            });
        }
    }
    return {
        ...record,
        model: main.values?.model ?? null,
        effort: main.values?.effort ?? "unknown",
        subagents,
    };
}

const codexHome = (env: Env) => env.CODEX_HOME || join(homedir(), ".codex");

// The rollout files under `<codex home>/sessions/`, with their paths.
function rolloutFiles(home: string): string[] {
    const sessions = join(home, "sessions");
    if (!existsSync(sessions)) return [];
    return readdirSync(sessions, { recursive: true })
        .map(String)
        .filter((path) => /^rollout-.*\.jsonl$/.test(basename(path)))
        .sort()
        .map((path) => join(sessions, path));
}

// The model and the effort of the main session: `payload.model` and
// `payload.effort` of the last `turn_context` line of the rollout file
// `rollout-*-<CODEX_THREAD_ID>*.jsonl` in `<codex home>/sessions/`. A
// `turn_context` with no `effort` gives the effort `default`. A rollout file
// that the adapter cannot find, read, or parse gives no value.
export function readCodexSession(env: Env): SessionValues {
    const none = { model: null, effort: null };
    const id = env.CODEX_THREAD_ID;
    if (!id) return none;
    try {
        const file = rolloutFiles(codexHome(env)).find((path) =>
            basename(path).includes(`-${id}`),
        );
        if (!file) return none;
        const lines = readFileSync(file, "utf8").split("\n");
        const entries = lines.flatMap((line) => parseLine<RolloutLine>(line));
        return lastTurnContext(entries) ?? none;
    } catch {
        return none;
    }
}

// The CODEX_* variable that gives the login. `codex exec` reads it.
const LOGIN_VARIABLES = new Set(["CODEX_API_KEY"]);

// The environment of a run: `env` with the temporary home, CODEX_HOME, and
// the XDG folders in it, so that no user-level Skill or configuration reaches
// the run. It drops the markers of the other harnesses, and each CODEX_*
// variable of the parent session except the login variable. An example is
// CODEX_THREAD_ID, the marker of the parent session.
export function runEnv(env: Env, home: string): Env {
    const result = withoutOtherMarkers("codex", env);
    for (const name of Object.keys(result)) {
        if (name.startsWith("CODEX_") && !LOGIN_VARIABLES.has(name)) {
            delete result[name];
        }
    }
    return {
        ...result,
        HOME: home,
        CODEX_HOME: join(home, ".codex"),
        XDG_CONFIG_HOME: join(home, ".config"),
        XDG_DATA_HOME: join(home, ".local", "share"),
        XDG_STATE_HOME: join(home, ".local", "state"),
        XDG_CACHE_HOME: join(home, ".cache"),
    };
}

// Makes a temporary home with only the login file of Codex in its
// CODEX_HOME.
function makeHome(env: Env): string {
    const home = mkdtempSync(join(tmpdir(), "codex-home-"));
    mkdirSync(join(home, ".codex"));
    const auth = join(codexHome(env), "auth.json");
    if (existsSync(auth)) copyFileSync(auth, join(home, ".codex", "auth.json"));
    return home;
}

export const LOGIN_HELP = `A Codex run in a temporary CODEX_HOME cannot log in.
The runner copies only the login file $CODEX_HOME/auth.json (else
~/.codex/auth.json) into the CODEX_HOME of each run. A login in the keyring
does not copy. A login in the variable CODEX_API_KEY also works.
Set cli_auth_credentials_store = "file" in ~/.codex/config.toml and log in
again with \`codex login\`, or set CODEX_API_KEY. Then start the runner again.`;

async function checkLogin(env: Env): Promise<void> {
    if (env.CODEX_API_KEY) return;
    const home = makeHome(env);
    try {
        const status = Bun.spawnSync(["codex", "login", "status"], {
            env: runEnv(env, home),
            cwd: home,
            stdin: "ignore",
        });
        if (status.exitCode !== 0) throw new Error(LOGIN_HELP);
    } finally {
        rmSync(home, { recursive: true, force: true });
    }
}

type CommandRequest = Pick<RunRequest, "model" | "effort" | "noSubagents">;

// The model and effort flags. With the effort `default`, the command gives no
// effort, so that the run uses the default of the model. A run with no
// subagents turns off the feature of the subagent tools.
const valueFlags = (request: CommandRequest) => [
    "-m",
    request.model,
    ...(request.effort === "default"
        ? []
        : ["-c", `model_reasoning_effort=${request.effort}`]),
    ...(request.noSubagents ? ["-c", "features.multi_agent=false"] : []),
];

type TurnRequest = CommandRequest &
    Pick<RunRequest, "prompt" | "work" | "skill" | "force">;

// The prompt of a turn. A forced Skill gets a Markdown link in the prompt:
// the text `$<name>` and the absolute path of its SKILL.md.
function codexPrompt(request: TurnRequest): string {
    const skillFile = join(
        request.work,
        ".agents",
        "skills",
        request.skill,
        "SKILL.md",
    );
    return request.force
        ? `[$${request.skill}](${skillFile}) ${request.prompt}`
        : request.prompt;
}

// The command of the first turn of a run. `workspace-write` keeps `.git`
// read-only, so the run gets no sandbox.
export function codexCommand(request: TurnRequest): string[] {
    return [
        "codex",
        "exec",
        "--json",
        "--dangerously-bypass-approvals-and-sandbox",
        "--skip-git-repo-check",
        ...valueFlags(request),
        codexPrompt(request),
    ];
}

// The command of a one-prompt call. Codex has no flag that turns off all
// tools, so the command turns off the shell, image, web search, and subagent
// tools, and gives a read-only sandbox for the patch tool. The prompt goes to
// stdin (`-`), so that a large prompt does not hit the size limit of one
// argument.
export function codexPromptCommand(
    request: Pick<PromptRequest, "model" | "effort">,
): string[] {
    return [
        "codex",
        "exec",
        "--json",
        "-s",
        "read-only",
        "--skip-git-repo-check",
        "-c",
        "features.shell_tool=false",
        "-c",
        "features.view_image=false",
        "-c",
        'web_search="disabled"',
        ...valueFlags({ ...request, noSubagents: true }),
        "-",
    ];
}

// The command of the first turn of a run in a session: a new thread, or the
// main thread `thread` of the earlier turns.
export function codexTurnCommand(
    request: TurnRequest,
    thread: string | null,
): string[] {
    return thread === null
        ? codexCommand(request)
        : codexResumeCommand(request, thread, codexPrompt(request));
}

// The command of a next turn in the thread `thread`. The sandbox flag must
// come before `resume`.
export function codexResumeCommand(
    request: CommandRequest,
    thread: string,
    prompt: string,
): string[] {
    return [
        "codex",
        "exec",
        "--json",
        "-s",
        "danger-full-access",
        "--skip-git-repo-check",
        ...valueFlags(request),
        "resume",
        thread,
        prompt,
    ];
}

// The rollout files of the current turn of a session: the file of the main
// thread `thread`, and each file that the earlier turns did not make. Each
// turn resumes the main thread, so that its file has the lines of all turns.
export function turnRolloutFiles(
    files: string[],
    earlier: string[],
    thread: string | null,
): string[] {
    return files.filter(
        (file) =>
            !earlier.includes(file) ||
            (thread !== null && basename(file).includes(`-${thread}`)),
    );
}

// Copies each rollout file of the current turn to `rawDir/rollouts/` and
// gives the lines of each file.
function keepRollouts(files: string[], rawDir: string | null): string[][] {
    return files.map((file) => {
        const text = readFileSync(file, "utf8");
        if (rawDir) {
            mkdirSync(join(rawDir, "rollouts"), { recursive: true });
            writeFileSync(join(rawDir, "rollouts", basename(file)), text);
        }
        return text.split("\n");
    });
}

// Runs one `codex exec` process and adds each line of its events to `raw`.
// Stops the process when `stop` gives true for the lines so far.
async function spawnEvents(
    cmd: string[],
    raw: string[],
    options: {
        cwd: string;
        env: Env;
        stdin: "ignore" | Blob;
        timeoutSeconds: number;
        stop?: (lines: string[]) => boolean | undefined;
    },
): Promise<{ stopped: boolean; timedOut: boolean; stderr: string }> {
    const { proc, exited } = spawnTimed(
        cmd,
        {
            cwd: options.cwd,
            env: options.env,
            stdin: options.stdin,
            stdout: "pipe",
            stderr: "pipe",
        },
        options.timeoutSeconds,
    );
    const errors = new Response(proc.stderr).text();
    let stopped = false;
    try {
        for await (const line of streamLines(proc.stdout)) {
            raw.push(line);
            if (options.stop?.(raw)) {
                stopped = true;
                break;
            }
        }
    } finally {
        proc.kill();
    }
    const { timedOut } = await exited;
    return { stopped, timedOut, stderr: await errors };
}

// The main thread of a session, or null before its first turn.
type MainThread = { id: string | null };

// Runs one turn in the temporary home `home`, and then one turn for each
// answer. After a turn ends, the adapter sends the next answer while answers
// are left. `codex exec` cannot ask with a tool, so the question host answers
// in this way. With a main thread from an earlier turn of the session, the
// first turn resumes that thread. The record has the events and the child
// threads of this run only.
async function runTurn(
    request: RunRequest,
    home: string,
    thread: MainThread,
): Promise<RunRecord> {
    const options = { skill: request.skill, forced: request.force };
    const env = runEnv(request.env, home);
    const answers = [...(request.answers ?? [])];
    const earlier = rolloutFiles(join(home, ".codex"));
    const deadline = performance.now() + request.timeoutSeconds * 1000;
    const raw: string[] = [];
    const stderr: string[] = [];
    let cmd = codexTurnCommand(request, thread.id);
    let stopped = false;
    let timedOut = false;
    while (true) {
        const seconds = (deadline - performance.now()) / 1000;
        const result = await spawnEvents(cmd, raw, {
            cwd: request.work,
            env,
            stdin: "ignore",
            timeoutSeconds: Math.max(seconds, 1),
            stop: request.stop
                ? (lines) => request.stop?.(parseCodexEvents(lines, options))
                : undefined,
        });
        stopped = result.stopped;
        timedOut = result.timedOut;
        stderr.push(result.stderr);
        thread.id ??=
            raw
                .flatMap((line) => parseLine<CodexEvent>(line))
                .find((event) => event.type === "thread.started")?.thread_id ??
            null;
        const record = parseCodexEvents(raw, options);
        const answer = answers.shift();
        if (stopped || timedOut || record.outcome !== "completed") break;
        if (thread.id === null || answer === undefined) break;
        cmd = codexResumeCommand(request, thread.id, answer);
    }
    const files = turnRolloutFiles(
        rolloutFiles(join(home, ".codex")),
        earlier,
        thread.id,
    );
    return finish(raw, stderr.join(""), files, request.rawDir, options, {
        stopped,
        timedOut,
    });
}

// Keeps the events, the error output, and the rollout files `files` in
// `rawDir`, when it is not null, and gives the run record.
function finish(
    raw: string[],
    stderr: string,
    files: string[],
    rawDir: string | null,
    options: ParseOptions,
    end: { stopped: boolean; timedOut: boolean },
): RunRecord {
    if (rawDir) {
        mkdirSync(rawDir, { recursive: true });
        writeFileSync(join(rawDir, "events.jsonl"), raw.join("\n"));
        if (stderr) writeFileSync(join(rawDir, "stderr.txt"), stderr);
    }
    const record = codexRecord(raw, keepRollouts(files, rawDir), options);
    if (end.stopped) return { ...record, outcome: "completed" };
    if (end.timedOut && record.outcome !== "limit") {
        return { ...record, outcome: "timeout" };
    }
    return record;
}

// A one-prompt call in a new temporary home and a new empty folder. The
// rollout file of the call gives the model.
async function onePrompt(request: PromptRequest): Promise<RunRecord> {
    const home = makeHome(request.env);
    const work = mkdtempSync(join(tmpdir(), "codex-prompt-"));
    try {
        const raw: string[] = [];
        const result = await spawnEvents(codexPromptCommand(request), raw, {
            cwd: work,
            env: runEnv(request.env, home),
            stdin: new Blob([request.prompt]),
            timeoutSeconds: request.timeoutSeconds,
        });
        return finish(
            raw,
            result.stderr,
            rolloutFiles(join(home, ".codex")),
            request.rawDir,
            { skill: "", forced: false },
            { stopped: false, timedOut: result.timedOut },
        );
    } finally {
        rmSync(home, { recursive: true, force: true });
        rmSync(work, { recursive: true, force: true });
    }
}

// A session of more than one turn: the first turn starts a thread with
// `codex exec`, and each later turn resumes it with `codex exec resume`, in
// one temporary home, because Codex keeps the thread in that home. The home
// copies the login from the environment of the first turn.
function session(): Session {
    const thread: MainThread = { id: null };
    let home: string | null = null;
    return {
        async run(request) {
            home ??= makeHome(request.env);
            return runTurn(request, home, thread);
        },
        async close() {
            if (home) rmSync(home, { recursive: true, force: true });
        },
    };
}

async function run(request: RunRequest): Promise<RunRecord> {
    const home = makeHome(request.env);
    try {
        return await runTurn(request, home, { id: null });
    } finally {
        rmSync(home, { recursive: true, force: true });
    }
}

export const codex: Adapter = {
    platform: "codex",
    checkLogin,
    readSession: readCodexSession,
    installSkill(work, source) {
        cpSync(source, join(work, ".agents", "skills", basename(source)), {
            recursive: true,
        });
    },
    run,
    session,
    onePrompt,
};
