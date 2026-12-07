// The Claude Code parser with transcripts of real `claude -p` runs
// (Claude Code 2.1.337) in the git-commit test project.
// cspell:ignore Bqmi

import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import {
    claudeCommand,
    claudePromptCommand,
    parseClaude,
    readClaudeSession,
    runEnv,
} from "./claude.ts";
import { renderTranscript, type Step } from "./run-record.ts";

const FIXTURES = join(import.meta.dirname, "fixtures/claude");

function lines(name: string): string[] {
    return readFileSync(join(FIXTURES, name), "utf8").split("\n");
}

const kinds = (steps: Step[]) => steps.map((step) => step.kind);
const rawNames = (steps: Step[]) =>
    steps.flatMap((step) => (step.kind === "text" ? [] : [step.rawName]));

describe("runEnv", () => {
    // Saved from a Claude Code session in a cloud container (values cut).
    const session = {
        PATH: "/usr/bin",
        LANG: "C.UTF-8",
        CLAUDECODE: "1",
        CLAUDE_CODE_SESSION_ID: "27b0600d",
        CLAUDE_CODE_REMOTE: "true",
        CLAUDE_CODE_REMOTE_SESSION_ID: "cse_01Gu",
        CLAUDE_CODE_SYNC_SKILLS: "1",
        CLAUDE_CODE_INCLUDE_PARTIAL_MESSAGES: "true",
        CLAUDE_CONFIG_DIR: "/root/.claude",
        CLAUDE_EFFORT: "medium",
        CCR_PRELOAD_CLAUDE: "1",
        CODEX_THREAD_ID: "019a",
        OPENCODE: "1",
    };
    // The login and provider variables of a real install.
    const login = {
        PATH: "/usr/bin",
        ANTHROPIC_API_KEY: "sk-ant-x",
        ANTHROPIC_BASE_URL: "https://api.anthropic.com",
        CLAUDE_CODE_OAUTH_TOKEN: "oat-x",
        CLAUDE_CODE_USE_BEDROCK: "1",
        CLAUDE_CODE_USE_VERTEX: "1",
        CLAUDE_CODE_SKIP_BEDROCK_AUTH: "1",
        AWS_REGION: "us-east-1",
        CLOUD_ML_REGION: "us-east5",
    };
    const home = "/tmp/claude-home-x";
    const folders = {
        HOME: home,
        XDG_CONFIG_HOME: `${home}/.config`,
        XDG_DATA_HOME: `${home}/.local/share`,
        XDG_STATE_HOME: `${home}/.local/state`,
        XDG_CACHE_HOME: `${home}/.cache`,
    };

    it("drops the session variables of the parent harness and the markers", () => {
        expect(runEnv(session, home)).toEqual({
            PATH: "/usr/bin",
            LANG: "C.UTF-8",
            ...folders,
        });
    });

    it("keeps the login and provider variables", () => {
        expect(runEnv(login, home)).toEqual({ ...login, ...folders });
    });
});

describe("parseClaude", () => {
    it("records a forced Skill, a subagent, the tokens, and the last message", () => {
        const record = parseClaude(lines("forced-subagent.jsonl"), {
            skill: "git-commit",
            forced: true,
        });
        expect(record.platform).toBe("claude");
        expect(record.model).toBe("claude-opus-5-5");
        expect(kinds(record.steps)).toEqual([
            "skill-load",
            "text",
            "subagent",
            "shell",
            "text",
            "shell",
            "text",
        ]);
        expect(rawNames(record.steps)).toEqual([
            "/git-commit",
            "Agent",
            "Bash",
            "Bash",
        ]);
        expect(record.subagents).toHaveLength(1);
        const [subagent] = record.subagents;
        expect(subagent?.id).toBe("toolu_013ebA257LLHwH4gQm4LM7CG");
        expect(subagent?.description).toBe("Report exports of strings.ts");
        expect(subagent?.model).toBe("claude-opus-5-5");
        expect(kinds(subagent?.steps ?? [])).toEqual(["read"]);
        expect(subagent?.lastMessage).toContain("slugify");
        expect(record.tokens).toEqual({
            input: 6,
            output: 1128,
            cacheRead: 73914,
            cacheWrite: 15559,
        });
        expect(record.outcome).toBe("completed");
        expect(record.lastMessage).toMatch(
            /^I committed the change to `src\/strings.ts`\./,
        );
    });

    it("gives the command, the output, and the error flag of a shell step", () => {
        const record = parseClaude(lines("load-skill-call.jsonl"), {
            skill: "git-commit",
            forced: false,
        });
        const shell = record.steps[1];
        expect(shell).toMatchObject({
            kind: "shell",
            rawName: "Bash",
            input: {
                command:
                    "cat -n docs/agents/commit-policy.md; git status --porcelain",
            },
            error: false,
        });
        expect(shell?.kind !== "text" && shell?.output).toMatch(
            /^ {5}1\t# Commit policy/,
        );
    });

    it("counts a Skill call as skill-load only for the Skill under test", () => {
        const own = parseClaude(lines("load-skill-call.jsonl"), {
            skill: "git-commit",
            forced: false,
        });
        expect(kinds(own.steps)).toEqual([
            "skill-load",
            "shell",
            "shell",
            "shell",
            "text",
        ]);
        const other = parseClaude(lines("load-skill-call.jsonl"), {
            skill: "tdd",
            forced: false,
        });
        expect(other.steps[0]?.kind).toBe("other");
    });

    it("gives the read and edit kinds", () => {
        const record = parseClaude(lines("edit-write.jsonl"), {
            skill: "git-commit",
            forced: false,
        });
        expect(kinds(record.steps)).toEqual([
            "text",
            "shell",
            "read",
            "edit",
            "edit",
            "text",
        ]);
        expect(rawNames(record.steps)).toEqual([
            "Bash",
            "Read",
            "Write",
            "Edit",
        ]);
    });

    it("gives the error outcome for a run that ends with an error", () => {
        const record = parseClaude(lines("error-model.jsonl"), {
            skill: "git-commit",
            forced: false,
        });
        expect(record.outcome).toBe("error");
        expect(record.model).toBe("claude-no-such-model");
    });

    it("gives the cost of the run from total_cost_usd of the result event", () => {
        const record = parseClaude(lines("edit-write.jsonl"), {
            skill: "git-commit",
            forced: false,
        });
        expect(record.costUsd).toBe(0.1063616);
    });

    it("gives no cost for a stream with no result event", () => {
        const all = lines("edit-write.jsonl");
        const record = parseClaude(
            all.filter((line) => !line.includes('"type":"result"')),
            { skill: "git-commit", forced: false },
        );
        expect(record.costUsd).toBeNull();
    });

    it("gives the steps so far of a stream that has no result yet", () => {
        const all = lines("load-skill-call.jsonl");
        const firstBash = all.findIndex((line) =>
            line.includes('"name":"Bash"'),
        );
        const record = parseClaude(all.slice(0, firstBash + 1), {
            skill: "git-commit",
            forced: false,
        });
        expect(kinds(record.steps)).toEqual(["skill-load", "shell"]);
        expect(record.outcome).toBe("error");
        expect(record.lastMessage).toBe("");
    });

    it("gives a transcript with the subagent steps after the subagent call", () => {
        const record = parseClaude(lines("forced-subagent.jsonl"), {
            skill: "git-commit",
            forced: true,
        });
        const text = renderTranscript(record);
        const call = text.indexOf("TOOL CALL subagent Agent");
        const inner = text.indexOf(
            "[subagent Report exports of strings.ts] TOOL CALL read Read",
        );
        const result = text.indexOf(
            "TOOL RESULT (for toolu_013ebA257LLHwH4gQm4LM7CG)",
        );
        expect(text.startsWith("TOOL CALL skill-load /git-commit")).toBe(true);
        expect(call).toBeGreaterThan(-1);
        expect(inner).toBeGreaterThan(call);
        expect(result).toBeGreaterThan(inner);
        expect(text).toContain("FINAL RESULT (completed):\nI committed");
    });

    it("gives the message, the start, and the end of each tool step", () => {
        const record = parseClaude(lines("forced-subagent.jsonl"), {
            skill: "git-commit",
            forced: true,
        });
        // Lines 6 and 9 of the transcript start the Agent and the first Bash
        // call of message ...DH. The Bash result is line 12, the Agent
        // result line 18. Line 20 starts the second Bash call of message
        // ...1T, and its result is line 22.
        expect(record.steps.slice(2).filter((s) => s.kind !== "text")).toEqual([
            expect.objectContaining({
                rawName: "Agent",
                message: "msg_011ChmKSSBqmiYrxFaeYEeDH",
                at: 6,
                end: 18,
            }),
            expect.objectContaining({
                rawName: "Bash",
                message: "msg_011ChmKSSBqmiYrxFaeYEeDH",
                at: 9,
                end: 12,
            }),
            expect.objectContaining({
                rawName: "Bash",
                message: "msg_011ChmKSvbP81aKBB27v3y1T",
                at: 20,
                end: 22,
            }),
        ]);
    });

    // Synthetic, in the form of the task_notification line of
    // forced-subagent.jsonl: a background subagent returns at once, and its
    // report comes with a later task_notification line.
    it("ends a background subagent at its task_notification line", () => {
        const background = (status: string) => [
            '{"type":"assistant","parent_tool_use_id":null,"message":{"id":"msg_1","content":[{"type":"tool_use","id":"toolu_a","name":"Agent","input":{"description":"Check","prompt":"Read."}}]}}',
            '{"type":"user","parent_tool_use_id":null,"message":{"content":[{"type":"tool_result","tool_use_id":"toolu_a","content":[{"type":"text","text":"Async agent launched successfully."}]}]}}',
            '{"type":"assistant","parent_tool_use_id":null,"message":{"id":"msg_2","content":[{"type":"tool_use","id":"toolu_b","name":"Bash","input":{"command":"ls"}}]}}',
            '{"type":"user","parent_tool_use_id":null,"message":{"content":[{"type":"tool_result","tool_use_id":"toolu_b","content":"a.md"}]}}',
            `{"type":"system","subtype":"task_notification","tool_use_id":"toolu_a","status":"${status}"}`,
        ];
        const done = parseClaude(background("completed"), {
            skill: "git-commit",
            forced: false,
        });
        expect(done.steps[0]).toMatchObject({ at: 0, end: 4, error: false });
        const failed = parseClaude(background("failed"), {
            skill: "git-commit",
            forced: false,
        });
        expect(failed.steps[0]).toMatchObject({ end: 4, error: true });
    });

    // Synthetic: no recorded run hit the usage limit. The text has the form
    // of the limit message of Claude Code.
    it("gives the limit outcome for a run that hit the usage limit", () => {
        const record = parseClaude(
            [
                '{"type":"result","subtype":"success","is_error":true,"result":"You\'ve hit your session limit · resets 5pm"}',
            ],
            { skill: "git-commit", forced: false },
        );
        expect(record.outcome).toBe("limit");
    });
});

describe("readClaudeSession", () => {
    // Lines of a real Claude Code 2.1.337 transcript, with the content cut.
    // The first assistant line had the model claude-opus-5-5, as the other
    // lines have. The test changed it, to show that only the last line counts.
    const config = join(FIXTURES, "session");
    const session = "27b0600d-47b1-4a4b-9119-74a7eb6c3e84";

    it("reads the model of the last assistant line and $CLAUDE_EFFORT", () => {
        expect(
            readClaudeSession({
                CLAUDE_CONFIG_DIR: config,
                CLAUDE_CODE_SESSION_ID: session,
                CLAUDE_EFFORT: "high",
            }),
        ).toEqual({ model: "claude-opus-5-5", effort: "high" });
    });

    it("gives the effort default with no $CLAUDE_EFFORT", () => {
        expect(
            readClaudeSession({
                CLAUDE_CONFIG_DIR: config,
                CLAUDE_CODE_SESSION_ID: session,
            }),
        ).toEqual({ model: "claude-opus-5-5", effort: "default" });
    });

    it.each([
        [
            "a transcript that does not parse",
            "5c1e0a77-0000-4000-8000-000000000001",
        ],
        ["no transcript", "00000000-0000-4000-8000-000000000000"],
        ["no session id", undefined],
    ])("gives no model for %s", (_, id) => {
        expect(
            readClaudeSession({
                CLAUDE_CONFIG_DIR: config,
                CLAUDE_CODE_SESSION_ID: id,
                CLAUDE_EFFORT: "high",
            }).model,
        ).toBeNull();
    });

    it("gives no model when the config folder has no projects folder", () => {
        expect(
            readClaudeSession({
                CLAUDE_CONFIG_DIR: join(FIXTURES, "none"),
                CLAUDE_CODE_SESSION_ID: session,
            }).model,
        ).toBeNull();
    });
});

describe("claudePromptCommand", () => {
    it("gives the flags of the one-prompt call with no tools, with the model and the effort", () => {
        expect(
            claudePromptCommand({ model: "claude-opus-5-5", effort: "high" }),
        ).toEqual([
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
            "claude-opus-5-5",
            "--effort",
            "high",
        ]);
    });

    it("passes no effort for the effort default", () => {
        const cmd = claudePromptCommand({
            model: "claude-opus-5-5",
            effort: "default",
        });
        expect(cmd).not.toContain("--effort");
        expect(cmd.slice(-2)).toEqual(["--model", "claude-opus-5-5"]);
    });
});

describe("claudeCommand", () => {
    const request = {
        prompt: "commit this",
        skill: "git-commit",
        force: false,
        model: "claude-opus-5-5",
    };

    it("passes the requested model and effort", () => {
        expect(claudeCommand({ ...request, effort: "high" }).slice(-4)).toEqual(
            ["--model", "claude-opus-5-5", "--effort", "high"],
        );
    });

    it("passes no effort for the effort default", () => {
        const cmd = claudeCommand({ ...request, effort: "default" });
        expect(cmd).not.toContain("--effort");
        expect(cmd.slice(-2)).toEqual(["--model", "claude-opus-5-5"]);
    });

    it("denies the subagent tool for a run with no subagents", () => {
        const cmd = claudeCommand({
            ...request,
            effort: "high",
            noSubagents: true,
        });
        expect(cmd.slice(-2)).toEqual(["--disallowedTools", "Agent"]);
        expect(claudeCommand({ ...request, effort: "high" })).not.toContain(
            "--disallowedTools",
        );
    });

    it("starts the first turn of a session with its id, and resumes it later", () => {
        const first = claudeCommand(
            { ...request, effort: "high" },
            {
                id: "0b5c",
                resume: false,
            },
        );
        expect(first.join(" ")).toContain("--session-id 0b5c");
        const later = claudeCommand(
            { ...request, effort: "high" },
            {
                id: "0b5c",
                resume: true,
            },
        );
        expect(later.join(" ")).toContain("--resume 0b5c");
        expect(later).not.toContain("--session-id");
    });

    it("loads the question host from its folder", () => {
        const cmd = claudeCommand(
            { ...request, effort: "high" },
            null,
            "/tmp/home/question-host",
        ).join(" ");
        expect(cmd).toContain(
            "--settings /tmp/home/question-host/settings.json",
        );
        expect(cmd).toContain("--mcp-config /tmp/home/question-host/mcp.json");
        expect(cmd).toContain(
            "--permission-prompt-tool mcp__question-host__prompt",
        );
    });
});
