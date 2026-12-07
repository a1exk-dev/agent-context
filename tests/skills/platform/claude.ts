// The Claude Code adapter: `claude -p --output-format stream-json` in a
// temporary home. `parseClaude` calls no Bun API, so vitest can import it on
// Node.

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
import type { Adapter, RunRequest, SessionValues } from "./adapter.ts";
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
// `error` outcome. `at` and `end` of a tool step are the numbers of its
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

// The command of a run. With the effort `default`, the command gives no
// effort, so that the run uses the default of the model. A run with no
// subagents cannot call the subagent tool.
export function claudeCommand(
    request: Pick<
        RunRequest,
        "prompt" | "skill" | "force" | "model" | "effort" | "noSubagents"
    >,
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
        "--model",
        request.model,
    ];
    if (request.effort !== "default") cmd.push("--effort", request.effort);
    if (request.noSubagents) cmd.push("--disallowedTools", "Agent");
    return cmd;
}

async function run(request: RunRequest): Promise<RunRecord> {
    const options = { skill: request.skill, forced: request.force };
    const home = makeHome(request.env);
    const cmd = claudeCommand(request);
    const { proc, exited } = spawnTimed(
        cmd,
        {
            cwd: request.work,
            env: runEnv(request.env, home),
            stdin: "ignore",
            stdout: "pipe",
            stderr: "pipe",
        },
        request.timeoutSeconds,
    );
    const stderr = new Response(proc.stderr).text();
    const raw: string[] = [];
    let stopped = false;
    try {
        for await (const line of streamLines(proc.stdout)) {
            raw.push(line);
            if (request.stop?.(parseClaude(raw, options))) {
                stopped = true;
                break;
            }
        }
    } finally {
        proc.kill();
    }
    const { timedOut } = await exited;
    rmSync(home, { recursive: true, force: true });
    if (request.rawDir) {
        mkdirSync(request.rawDir, { recursive: true });
        writeFileSync(join(request.rawDir, "stream.jsonl"), raw.join("\n"));
        const text = await stderr;
        if (text) writeFileSync(join(request.rawDir, "stderr.txt"), text);
    }
    const record = parseClaude(raw, options);
    if (stopped) return { ...record, outcome: "completed" };
    if (timedOut && record.outcome !== "limit") {
        return { ...record, outcome: "timeout" };
    }
    return record;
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
};
