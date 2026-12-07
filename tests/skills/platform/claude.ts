// The Claude Code adapter: `claude -p --output-format stream-json` in a
// temporary home. `parseClaude` calls no Bun API, so vitest can import it on
// Node.

import { randomUUID } from "node:crypto";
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
import { PERMISSION_TOOL, SERVER } from "./claude-questions.ts";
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

type Block = {
    type?: string;
    text?: string;
    id?: string;
    name?: string;
    input?: Input;
    tool_use_id?: string;
    is_error?: boolean;
    content?: unknown;
};
type ClaudeEvent = {
    type?: string;
    subtype?: string;
    model?: string;
    tool_use_id?: string;
    status?: string;
    parent_tool_use_id?: string | null;
    message?: { id?: string; model?: string; content?: Block[] | string };
    result?: string;
    is_error?: boolean;
    usage?: Record<string, number>;
    total_cost_usd?: number;
};

const KINDS: Record<string, ToolKind> = {
    Bash: "shell",
    Read: "read",
    Glob: "read",
    Grep: "read",
    Edit: "edit",
    MultiEdit: "edit",
    Write: "edit",
    NotebookEdit: "edit",
    Agent: "subagent",
    Task: "subagent",
    AskUserQuestion: "question",
};

function kindOf(name: string, input: Input, skill: string): ToolKind {
    if (name === "Skill") {
        return String(input.skill ?? "") === skill ? "skill-load" : "other";
    }
    if (
        name === "Read" &&
        String(input.file_path ?? "").endsWith(`/${skill}/SKILL.md`)
    ) {
        return "skill-load";
    }
    return KINDS[name] ?? "other";
}

function parseLine(line: string): ClaudeEvent[] {
    try {
        return [JSON.parse(line) as ClaudeEvent];
    } catch {
        return [];
    }
}

// The run record of the stream-json lines of a run so far. A forced Skill
// loads with the prompt and gives no tool call, so the record starts with
// one `skill-load` step for it. A stream with no result event gives the
// `error` outcome and no cost. The cost is `total_cost_usd` of the result
// event. `at` and `end` of a tool step are the numbers of its
// lines among the JSON lines. A background subagent returns at once, and its
// `task_notification` line gives its end. The adapter sets `timeout` and the early stop.
export function parseClaude(lines: string[], options: ParseOptions): RunRecord {
    const events = lines.flatMap(parseLine);
    const steps: Step[] = [];
    if (options.forced) {
        steps.push({
            kind: "skill-load",
            id: "forced",
            rawName: `/${options.skill}`,
            input: { skill: options.skill },
            output: null,
            error: false,
        });
    }
    const calls = new Map<string, ToolStep>();
    const subagents = new Map<string, SubagentRecord>();
    let model: string | null = null;

    function stepsOf(parent: string | null | undefined): Step[] {
        if (!parent) return steps;
        let subagent = subagents.get(parent);
        if (!subagent) {
            subagent = {
                id: parent,
                description: String(calls.get(parent)?.input.description ?? ""),
                model: null,
                effort: "unknown",
                steps: [],
                lastMessage: "",
            };
            subagents.set(parent, subagent);
        }
        return subagent.steps;
    }

    events.forEach((event, at) => {
        if (event.type === "system" && event.subtype === "init") {
            model = event.model ?? model;
        }
        const content = event.message?.content;
        const blocks = Array.isArray(content) ? content : [];
        const own = stepsOf(event.parent_tool_use_id);
        if (event.type === "assistant") {
            const parent = event.parent_tool_use_id;
            const subagent = parent ? subagents.get(parent) : undefined;
            if (subagent) subagent.model ??= event.message?.model ?? null;
            for (const block of blocks) {
                if (block.type === "text" && block.text) {
                    own.push({ kind: "text", text: block.text });
                } else if (block.type === "tool_use") {
                    const name = block.name ?? "";
                    const input = block.input ?? {};
                    const step: ToolStep = {
                        kind: kindOf(name, input, options.skill),
                        id: block.id ?? "",
                        rawName: name,
                        input,
                        output: null,
                        error: false,
                        message: event.message?.id ?? "",
                        at,
                    };
                    own.push(step);
                    calls.set(step.id, step);
                }
            }
        } else if (event.type === "user") {
            for (const block of blocks) {
                const step = calls.get(block.tool_use_id ?? "");
                if (block.type !== "tool_result" || !step) continue;
                step.output = resultText(block.content);
                step.error = block.is_error === true;
                if (!step.output.startsWith("Async agent launched")) {
                    step.end = at;
                }
            }
        } else if (event.subtype === "task_notification") {
            const step = calls.get(event.tool_use_id ?? "");
            if (!step) return;
            step.end = at;
            step.error = event.status !== "completed";
        }
    });
    for (const subagent of subagents.values()) {
        subagent.lastMessage = calls.get(subagent.id)?.output ?? "";
    }

    const result = events.findLast((event) => event.type === "result");
    const lastText = steps.findLast((step) => step.kind === "text");
    const lastMessage =
        result?.result ?? (lastText?.kind === "text" ? lastText.text : "");
    const usage = result?.usage ?? {};
    return {
        platform: "claude",
        model,
        effort: "unknown",
        steps,
        subagents: [...subagents.values()],
        lastMessage: result ? lastMessage : "",
        tokens: {
            input: usage.input_tokens ?? 0,
            output: usage.output_tokens ?? 0,
            cacheRead: usage.cache_read_input_tokens ?? 0,
            cacheWrite: usage.cache_creation_input_tokens ?? 0,
        },
        costUsd: result?.total_cost_usd ?? null,
        outcome: hitUsageLimit(lastMessage)
            ? "limit"
            : !result || result.is_error
              ? "error"
              : "completed",
    };
}

const configDir = (env: Env) =>
    env.CLAUDE_CONFIG_DIR ?? join(homedir(), ".claude");

// The login file of Claude Code on Linux and Windows, and on macOS when the
// Keychain has no login.
function credentialsFile(env: Env): string {
    return join(configDir(env), ".credentials.json");
}

// The model of the last assistant line of the transcript, or null when the
// transcript has no such line. A line that does not parse gives no model.
function lastModel(file: string): string | null {
    const lines = readFileSync(file, "utf8").split("\n");
    for (const line of lines.reverse()) {
        const event = parseLine(line)[0];
        if (event?.type !== "assistant") continue;
        const model = event.message?.model;
        return typeof model === "string" && model !== "" ? model : null;
    }
    return null;
}

// The model and the effort of the main session. The model comes from the
// transcript `<config>/projects/*/<CLAUDE_CODE_SESSION_ID>.jsonl`, the effort
// from $CLAUDE_EFFORT. A transcript that the adapter cannot find, read, or
// parse gives no model. With no $CLAUDE_EFFORT, the effort is `default`.
export function readClaudeSession(env: Env): SessionValues {
    const effort = env.CLAUDE_EFFORT || "default";
    const id = env.CLAUDE_CODE_SESSION_ID;
    const projects = join(configDir(env), "projects");
    if (!id || !existsSync(projects)) return { model: null, effort };
    for (const project of readdirSync(projects)) {
        const file = join(projects, project, `${id}.jsonl`);
        if (!existsSync(file)) continue;
        try {
            return { model: lastModel(file), effort };
        } catch {
            return { model: null, effort };
        }
    }
    return { model: null, effort };
}

// Copies only the login of Claude Code into the temporary home `home`: the
// login file, or on macOS the Keychain item that Claude Code keeps its login
// in. A login in a variable of the environment, for example
// ANTHROPIC_API_KEY, needs no copy.
function copyLogin(home: string, env: Env): void {
    const target = join(home, ".claude", ".credentials.json");
    mkdirSync(join(home, ".claude"), { recursive: true });
    const file = credentialsFile(env);
    if (existsSync(file)) {
        copyFileSync(file, target);
        return;
    }
    if (process.platform !== "darwin") return;
    const keychain = Bun.spawnSync([
        "security",
        "find-generic-password",
        "-s",
        "Claude Code-credentials",
        "-w",
    ]);
    if (keychain.exitCode === 0) {
        writeFileSync(target, keychain.stdout.toString().trim(), {
            mode: 0o600,
        });
    }
}

// The CLAUDE_* variables of a real install that give the login or the
// provider. The ANTHROPIC_* and cloud variables have other prefixes and stay.
const LOGIN_VARIABLES = new Set([
    "CLAUDE_CODE_OAUTH_TOKEN",
    "CLAUDE_CODE_USE_BEDROCK",
    "CLAUDE_CODE_USE_VERTEX",
    "CLAUDE_CODE_USE_FOUNDRY",
    "CLAUDE_CODE_SKIP_BEDROCK_AUTH",
    "CLAUDE_CODE_SKIP_VERTEX_AUTH",
    "CLAUDE_CODE_SKIP_FOUNDRY_AUTH",
]);

// The environment of a run: `env` with the temporary home and the XDG
// folders in it, so that no user-level Skill or configuration reaches the
// run. It drops the markers of the other harnesses, and each CLAUDE* and
// CCR_* variable of the parent session except the login and provider
// variables. Examples are CLAUDE_CONFIG_DIR, the session id, and
// CLAUDE_CODE_SYNC_SKILLS, which brings the account Skills of a cloud
// container.
export function runEnv(env: Env, home: string): Env {
    const result = withoutOtherMarkers("claude", env);
    for (const name of Object.keys(result)) {
        const session = name.startsWith("CLAUDE") || name.startsWith("CCR_");
        if (session && !LOGIN_VARIABLES.has(name)) delete result[name];
    }
    return {
        ...result,
        HOME: home,
        XDG_CONFIG_HOME: join(home, ".config"),
        XDG_DATA_HOME: join(home, ".local", "share"),
        XDG_STATE_HOME: join(home, ".local", "state"),
        XDG_CACHE_HOME: join(home, ".cache"),
    };
}

function makeHome(env: Env): string {
    const home = mkdtempSync(join(tmpdir(), "claude-home-"));
    copyLogin(home, env);
    return home;
}

export const LOGIN_HELP = `A Claude Code run in a temporary home cannot log in.
The runner copies only the login file ~/.claude/.credentials.json, or on macOS
the Keychain item "Claude Code-credentials", into the home of each run. A login
in the environment, for example ANTHROPIC_API_KEY, also works.
Log in with \`claude\` and \`/login\`, or set ANTHROPIC_API_KEY. Then start the
runner again.`;

async function checkLogin(env: Env): Promise<void> {
    const home = makeHome(env);
    try {
        const status = Bun.spawnSync(["claude", "auth", "status"], {
            env: runEnv(env, home),
            cwd: home,
            stdin: "ignore",
        });
        let loggedIn = false;
        try {
            loggedIn = JSON.parse(status.stdout.toString()).loggedIn === true;
        } catch {
            loggedIn = false;
        }
        if (!loggedIn) throw new Error(LOGIN_HELP);
    } finally {
        rmSync(home, { recursive: true, force: true });
    }
}

// The turn of a session: the first turn starts the session with its id, and
// each later turn resumes it.
export type Turn = { id: string; resume: boolean };

// The command of a run. With the effort `default`, the command gives no
// effort, so that the run uses the default of the model. A run with no
// subagents cannot call the subagent tool. `turn` is the turn of a session of
// more than one turn, or null. `host` is the folder of the question host, or
// null for a run with no question host.
export function claudeCommand(
    request: Pick<
        RunRequest,
        "prompt" | "skill" | "force" | "model" | "effort" | "noSubagents"
    >,
    turn: Turn | null = null,
    host: string | null = null,
): string[] {
    const prompt = request.force
        ? `/${request.skill} ${request.prompt}`
        : request.prompt;
    const cmd = [
        "claude",
        "-p",
        prompt,
        "--output-format",
        "stream-json",
        "--verbose",
        "--permission-mode",
        "bypassPermissions",
    ];
    if (turn) cmd.push(turn.resume ? "--resume" : "--session-id", turn.id);
    if (host) {
        cmd.push(
            "--settings",
            join(host, "settings.json"),
            "--mcp-config",
            join(host, "mcp.json"),
            "--permission-prompt-tool",
            PERMISSION_TOOL,
        );
    }
    cmd.push("--model", request.model);
    if (request.effort !== "default") cmd.push("--effort", request.effort);
    if (request.noSubagents) cmd.push("--disallowedTools", "Agent");
    return cmd;
}

const HOST_SCRIPT = join(import.meta.dirname, "claude-questions.ts");

// Writes the question host to `<home>/question-host`, outside the test
// project, so that the host never shows in the Git state of the project.
// Gives the folder of the host.
function installHost(
    home: string,
    request: Pick<RunRequest, "answers" | "hostError">,
): string {
    const host = join(home, "question-host");
    mkdirSync(host, { recursive: true });
    writeFileSync(
        join(host, "answers.json"),
        JSON.stringify(request.answers ?? []),
    );
    if (request.hostError !== undefined) {
        writeFileSync(join(host, "error.txt"), request.hostError);
    }
    const hook = [process.execPath, HOST_SCRIPT, "hook", host]
        .map((part) => JSON.stringify(part))
        .join(" ");
    const settings = {
        hooks: {
            PreToolUse: [
                {
                    matcher: "AskUserQuestion",
                    hooks: [{ type: "command", command: hook }],
                },
            ],
        },
    };
    const mcp = {
        mcpServers: {
            [SERVER]: {
                type: "stdio",
                command: process.execPath,
                args: [HOST_SCRIPT, "mcp"],
            },
        },
    };
    writeFileSync(join(host, "settings.json"), JSON.stringify(settings));
    writeFileSync(join(host, "mcp.json"), JSON.stringify(mcp));
    return host;
}

// The command of a one-prompt call: no tools, no MCP servers, no slash
// commands, and no settings files. The prompt goes to stdin, so that a
// large prompt does not hit the size limit of one argument.
export function claudePromptCommand(
    request: Pick<PromptRequest, "model" | "effort">,
): string[] {
    const cmd = [
        "claude",
        "-p",
        "--output-format",
        "stream-json",
        "--verbose",
        "--tools",
        "",
        "--strict-mcp-config",
        "--disable-slash-commands",
        "--setting-sources",
        "",
        "--system-prompt",
        "You grade output tests. Obey the instructions in the prompt.",
        "--model",
        request.model,
    ];
    if (request.effort !== "default") cmd.push("--effort", request.effort);
    return cmd;
}

// Runs `cmd` in `cwd` with the temporary home `home`, and gives the run
// record of its stream. It keeps the stream and the error output in
// `rawDir`, when it is not null.
async function runStream(
    cmd: string[],
    options: {
        cwd: string;
        env: Env;
        home: string;
        stdin: "ignore" | Blob;
        timeoutSeconds: number;
        rawDir: string | null;
        parse: ParseOptions;
        stop?: (record: RunRecord) => boolean;
    },
): Promise<RunRecord> {
    const { proc, exited } = spawnTimed(
        cmd,
        {
            cwd: options.cwd,
            env: runEnv(options.env, options.home),
            stdin: options.stdin,
            stdout: "pipe",
            stderr: "pipe",
        },
        options.timeoutSeconds,
    );
    const stderr = new Response(proc.stderr).text();
    const raw: string[] = [];
    let stopped = false;
    try {
        for await (const line of streamLines(proc.stdout)) {
            raw.push(line);
            if (options.stop?.(parseClaude(raw, options.parse))) {
                stopped = true;
                break;
            }
        }
    } finally {
        proc.kill();
    }
    const { timedOut } = await exited;
    if (options.rawDir) {
        mkdirSync(options.rawDir, { recursive: true });
        writeFileSync(join(options.rawDir, "stream.jsonl"), raw.join("\n"));
        const text = await stderr;
        if (text) writeFileSync(join(options.rawDir, "stderr.txt"), text);
    }
    const record = parseClaude(raw, options.parse);
    if (stopped) return { ...record, outcome: "completed" };
    if (timedOut && record.outcome !== "limit") {
        return { ...record, outcome: "timeout" };
    }
    return record;
}

// One turn in the temporary home `home`. The question host of a request
// replaces the question host of an earlier turn.
async function runTurn(
    request: RunRequest,
    home: string,
    turn: Turn | null,
): Promise<RunRecord> {
    rmSync(join(home, "question-host"), { recursive: true, force: true });
    const host =
        request.answers !== undefined || request.hostError !== undefined
            ? installHost(home, request)
            : null;
    return runStream(claudeCommand(request, turn, host), {
        cwd: request.work,
        env: request.env,
        home,
        stdin: "ignore",
        timeoutSeconds: request.timeoutSeconds,
        rawDir: request.rawDir,
        parse: { skill: request.skill, forced: request.force },
        stop: request.stop,
    });
}

// A one-prompt call in a new temporary home and a new empty folder.
async function onePrompt(request: PromptRequest): Promise<RunRecord> {
    const home = makeHome(request.env);
    const work = mkdtempSync(join(tmpdir(), "claude-prompt-"));
    try {
        return await runStream(claudePromptCommand(request), {
            cwd: work,
            env: request.env,
            home,
            stdin: new Blob([request.prompt]),
            timeoutSeconds: request.timeoutSeconds,
            rawDir: request.rawDir,
            parse: { skill: "", forced: false },
        });
    } finally {
        rmSync(home, { recursive: true, force: true });
        rmSync(work, { recursive: true, force: true });
    }
}

// A session of more than one turn: `--session-id` for the first turn and
// `--resume` for each later turn, in one temporary home, because Claude Code
// keeps the transcript of the session in that home. The home copies the
// login from the environment of the first turn.
function session(): Session {
    const id = randomUUID();
    let home: string | null = null;
    return {
        async run(request) {
            const resume = home !== null;
            home ??= makeHome(request.env);
            return runTurn(request, home, { id, resume });
        },
        async close() {
            if (home) rmSync(home, { recursive: true, force: true });
        },
    };
}

async function run(request: RunRequest): Promise<RunRecord> {
    const home = makeHome(request.env);
    try {
        return await runTurn(request, home, null);
    } finally {
        rmSync(home, { recursive: true, force: true });
    }
}

export const claude: Adapter = {
    platform: "claude",
    checkLogin,
    readSession: readClaudeSession,
    installSkill(work, source) {
        cpSync(source, join(work, ".claude", "skills", basename(source)), {
            recursive: true,
        });
    },
    run,
    session,
    onePrompt,
};
