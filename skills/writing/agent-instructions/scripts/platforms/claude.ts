// The Claude Code platform file: one `claude -p` run with
// `--output-format stream-json` in a temporary home. The run does not use
// `--bare`, because bare mode skips the hooks and the claude.ai login.
//
// This file is also the question host of the run, with 2 entry points:
//
//   node claude.ts hook <output> <project>   PreToolUse hook on AskUserQuestion
//   node claude.ts mcp                       stdio MCP server for
//                                            --permission-prompt-tool
//
// `claude -p` offers AskUserQuestion only when the run has a permission
// host. The MCP tool allows each tool call with its input unchanged. The
// hook gives each question the next answer of `<output>/answers.json` and
// adds the call with the Git state of the project copy to
// `<output>/questions.jsonl`.

import { spawnSync } from "node:child_process";
import {
    appendFileSync,
    copyFileSync,
    existsSync,
    mkdirSync,
    mkdtempSync,
    readFileSync,
    rmSync,
    writeFileSync,
} from "node:fs";
import { homedir, tmpdir } from "node:os";
import { join } from "node:path";
import { createInterface } from "node:readline";
import { EngineError } from "../run-tests/errors.ts";
import type {
    Env,
    GitState,
    Job,
    Parsed,
    Platform,
    Question,
} from "../run-tests/platform.ts";
import { gitState, runTimed } from "../run-tests/process.ts";

type AskedQuestion = { question?: string; options?: { label?: string }[] };
// One line of `questions.jsonl`: one AskUserQuestion call.
type Call = { questions?: AskedQuestion[]; git: GitState | null };

const SERVER = "question-host";
const TOOL = "prompt";

// The answer of the question with the number `index` among all questions
// of the run: the answer of the case, or the first option when the case has
// no answer left.
function answerOf(answers: string[], index: number, item: AskedQuestion) {
    return answers[index] ?? item.options?.[0]?.label ?? "";
}

function readCalls(log: string): Call[] {
    return log
        .split("\n")
        .filter(Boolean)
        .map((line) => JSON.parse(line) as Call);
}

// Claude Code refuses bypassPermissions for root and sudo outside a sandbox
// that it knows, and writes this text to stderr.
const REFUSAL = /--dangerously-skip-permissions cannot be used/;

type Block = {
    type?: string;
    text?: string;
    name?: string;
    input?: { skill?: unknown; file_path?: unknown };
};

type ClaudeEvent = {
    type?: string;
    is_error?: boolean;
    result?: string;
    message?: { content?: Block[] | string };
};

function readEvents(stream: string): ClaudeEvent[] {
    return stream.split("\n").flatMap((line) => {
        try {
            return [JSON.parse(line) as ClaudeEvent];
        } catch {
            return [];
        }
    });
}

// The content blocks of the assistant messages.
function blocksOf(events: ClaudeEvent[]): Block[] {
    return events.flatMap((event) => {
        const content =
            event.type === "assistant" ? event.message?.content : [];
        return Array.isArray(content) ? content : [];
    });
}

// True when a block loads the Skill `skill`: a Skill call with its name, or
// a Read of its SKILL.md.
function loads(block: Block, skill: string): boolean {
    if (block.type !== "tool_use") return false;
    if (block.name === "Skill") return block.input?.skill === skill;
    return (
        block.name === "Read" &&
        String(block.input?.file_path ?? "").endsWith(`/${skill}/SKILL.md`)
    );
}

// The run result of the saved output of one run: the stream-json lines, the
// error output, the log of the question host, and whether the run stopped
// at the run time or at the first load of the Skill. `answers` are the
// answers of the case, and `skill` is the name of the edited Skill.
export function parseClaude(
    output: {
        stream: string;
        stderr: string;
        questions: string;
        timedOut: boolean;
        stopped?: boolean;
    },
    answers: string[],
    skill: string,
): Parsed {
    if (REFUSAL.test(output.stderr)) {
        return {
            error: {
                cause: "permissions",
                message: `Claude Code refused the permission mode bypassPermissions: ${output.stderr.trim()}`,
                fix: "Run the cases as a user that is not root, or in a sandbox that Claude Code knows. Else finish the edit with the reader test only.",
            },
        };
    }
    const questions: Question[] = [];
    for (const call of readCalls(output.questions)) {
        for (const item of call.questions ?? []) {
            questions.push({
                via: "tool",
                text: item.question ?? "",
                answer: answerOf(answers, questions.length, item),
                git: call.git,
            });
        }
    }
    const events = readEvents(output.stream);
    const result = events.findLast((event) => event.type === "result");
    const blocks = blocksOf(events);
    const texts = blocks.flatMap((block) =>
        block.type === "text" ? [block.text ?? ""] : [],
    );
    const status = output.timedOut
        ? "timeout"
        : output.stopped || (result && !result.is_error)
          ? "ended"
          : "failed";
    return {
        status,
        questions,
        lastMessage: result?.result ?? texts.at(-1) ?? "",
        loaded: blocks.some((block) => loads(block, skill)),
    };
}

// The CLAUDE_* variables that give the login or the provider. The
// ANTHROPIC_* and cloud variables have other prefixes and stay.
const LOGIN_VARIABLES = new Set([
    "CLAUDE_CODE_OAUTH_TOKEN",
    "CLAUDE_CODE_USE_BEDROCK",
    "CLAUDE_CODE_USE_VERTEX",
    "CLAUDE_CODE_USE_FOUNDRY",
    "CLAUDE_CODE_SKIP_BEDROCK_AUTH",
    "CLAUDE_CODE_SKIP_VERTEX_AUTH",
    "CLAUDE_CODE_SKIP_FOUNDRY_AUTH",
]);

// The environment of a run: the temporary home `home`, so that no
// user-level Skill or setting reaches the run. It drops the markers of the
// other harnesses and each CLAUDE* and CCR_* variable of the session,
// except the login and provider variables.
function runEnv(env: Env, home: string): Env {
    const result: Env = {};
    for (const [name, value] of Object.entries(env)) {
        const session = name.startsWith("CLAUDE") || name.startsWith("CCR_");
        const marker = name === "CODEX_THREAD_ID" || name === "OPENCODE";
        if ((!session || LOGIN_VARIABLES.has(name)) && !marker) {
            result[name] = value;
        }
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

// A new temporary home with a copy of the login of the session: the login
// file, or on macOS the Keychain item. A login in a variable, for example
// ANTHROPIC_API_KEY, needs no copy.
function makeHome(env: Env): string {
    const home = mkdtempSync(join(tmpdir(), "claude-home-"));
    const target = join(home, ".claude", ".credentials.json");
    mkdirSync(join(home, ".claude"));
    const config = env.CLAUDE_CONFIG_DIR ?? join(homedir(), ".claude");
    const file = join(config, ".credentials.json");
    if (existsSync(file)) {
        copyFileSync(file, target);
    } else if (process.platform === "darwin") {
        const keychain = spawnSync(
            "security",
            ["find-generic-password", "-s", "Claude Code-credentials", "-w"],
            { encoding: "utf8" },
        );
        if (keychain.status === 0) {
            writeFileSync(target, keychain.stdout.trim(), { mode: 0o600 });
        }
    }
    return home;
}

function checkLogin(env: Env): void {
    const home = makeHome(env);
    try {
        const status = spawnSync("claude", ["auth", "status"], {
            cwd: home,
            env: runEnv(env, home),
            encoding: "utf8",
        });
        let loggedIn = false;
        try {
            loggedIn = JSON.parse(status.stdout).loggedIn === true;
        } catch {}
        if (!loggedIn) {
            throw new EngineError({
                cause: "login",
                message:
                    "Claude Code cannot log in with the copy of the session login in a temporary home.",
                fix: 'The engine copies only ~/.claude/.credentials.json, or on macOS the Keychain item "Claude Code-credentials". A login in ANTHROPIC_API_KEY or CLAUDE_CODE_OAUTH_TOKEN also works. Else finish the edit with the reader test only.',
            });
        }
    } finally {
        rmSync(home, { recursive: true, force: true });
    }
}

// Writes the answers, the hook settings, and the MCP configuration of the
// question host into the output folder of the run.
function installHost(job: Job): void {
    const self = import.meta.filename;
    writeFileSync(
        join(job.output, "answers.json"),
        JSON.stringify(job.answers),
    );
    const hook = [process.execPath, self, "hook", job.output, job.project]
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
                args: [self, "mcp"],
            },
        },
    };
    writeFileSync(join(job.output, "settings.json"), JSON.stringify(settings));
    writeFileSync(join(job.output, "mcp.json"), JSON.stringify(mcp));
}

async function run(job: Job): Promise<Parsed> {
    installHost(job);
    const args = [
        "-p",
        job.prompt,
        "--output-format",
        "stream-json",
        "--verbose",
        "--permission-mode",
        "bypassPermissions",
        "--settings",
        join(job.output, "settings.json"),
        "--mcp-config",
        join(job.output, "mcp.json"),
        "--permission-prompt-tool",
        `mcp__${SERVER}__${TOOL}`,
    ];
    if (job.model) args.push("--model", job.model);
    if (job.effort) args.push("--effort", job.effort);
    const home = makeHome(job.env);
    try {
        const ran = await runTimed("claude", args, {
            cwd: job.project,
            env: runEnv(job.env, home),
            timeoutSeconds: job.timeoutSeconds,
            signal: job.signal,
            stopAt: job.stopAtLoad
                ? (line) =>
                      blocksOf(readEvents(line)).some((block) =>
                          loads(block, job.skill),
                      )
                : undefined,
        });
        writeFileSync(join(job.output, "stream.jsonl"), ran.stdout);
        writeFileSync(join(job.output, "stderr.txt"), ran.stderr);
        const log = join(job.output, "questions.jsonl");
        const questions = existsSync(log) ? readFileSync(log, "utf8") : "";
        return parseClaude(
            { ...ran, stream: ran.stdout, questions },
            job.answers,
            job.skill,
        );
    } finally {
        rmSync(home, { recursive: true, force: true });
    }
}

export const claude: Platform = {
    cli: "claude",
    skills: join(".claude", "skills"),
    checkLogin,
    run,
};

// The hook: reads the PreToolUse input on stdin, logs the call, and allows
// the call with the answers of the case.
function answerHook(stdin: string, output: string, project: string): string {
    const input =
        (JSON.parse(stdin) as { tool_input?: { questions?: AskedQuestion[] } })
            .tool_input ?? {};
    const log = join(output, "questions.jsonl");
    const answers = JSON.parse(
        readFileSync(join(output, "answers.json"), "utf8"),
    ) as string[];
    let used = readCalls(
        existsSync(log) ? readFileSync(log, "utf8") : "",
    ).reduce((sum, call) => sum + (call.questions?.length ?? 0), 0);
    const call: Call = { questions: input.questions, git: gitState(project) };
    appendFileSync(log, `${JSON.stringify(call)}\n`);
    const given: Record<string, string> = {};
    for (const item of input.questions ?? []) {
        given[item.question ?? ""] = answerOf(answers, used++, item);
    }
    return JSON.stringify({
        hookSpecificOutput: {
            hookEventName: "PreToolUse",
            permissionDecision: "allow",
            updatedInput: { ...input, answers: given },
        },
    });
}

type McpRequest = {
    id?: number | string;
    method?: string;
    params?: { arguments?: { input?: unknown } };
};

// The JSON-RPC response of the MCP server to one message, or null for a
// notification.
function mcpResponse(message: McpRequest): unknown {
    if (message.id === undefined) return null;
    const reply = (result: unknown) => ({
        jsonrpc: "2.0",
        id: message.id,
        result,
    });
    switch (message.method) {
        case "initialize":
            return reply({
                protocolVersion: "2025-06-18",
                capabilities: { tools: {} },
                serverInfo: { name: SERVER, version: "1.0.0" },
            });
        case "tools/list":
            return reply({
                tools: [
                    {
                        name: TOOL,
                        description:
                            "Permission prompt of the test runs. Allows each tool call.",
                        inputSchema: {
                            type: "object",
                            properties: {
                                tool_name: { type: "string" },
                                input: { type: "object" },
                                tool_use_id: { type: "string" },
                            },
                        },
                    },
                ],
            });
        case "tools/call": {
            const decision = {
                behavior: "allow",
                updatedInput: message.params?.arguments?.input ?? {},
            };
            return reply({
                content: [{ type: "text", text: JSON.stringify(decision) }],
            });
        }
        case "ping":
            return reply({});
        default:
            return {
                jsonrpc: "2.0",
                id: message.id,
                error: { code: -32601, message: `No method ${message.method}` },
            };
    }
}

async function host(argv: string[]): Promise<void> {
    const [mode, output, project] = argv;
    if (mode === "mcp") {
        for await (const line of createInterface({ input: process.stdin })) {
            if (!line.trim()) continue;
            const response = mcpResponse(JSON.parse(line) as McpRequest);
            if (response) process.stdout.write(`${JSON.stringify(response)}\n`);
        }
        return;
    }
    if (mode === "hook" && output && project) {
        const chunks: Buffer[] = [];
        for await (const chunk of process.stdin) chunks.push(chunk as Buffer);
        process.stdout.write(
            answerHook(Buffer.concat(chunks).toString(), output, project),
        );
        return;
    }
    console.error("Usage: claude.ts hook <output> <project> | mcp");
    process.exitCode = 2;
}

if (import.meta.main) await host(process.argv.slice(2));
