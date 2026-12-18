// The parser of the Claude Code platform file, with saved output of real
// `claude -p` runs (Claude Code 2.1.341). Each fixture folder holds the
// stream-json lines, the error output, and the log of the question host.
// The project of the runs was not a Git repository, so the `git` value in
// each log is an example value. The `load-*` folders hold load runs: the
// engine stopped `load-read` at the read of the Skill, and `load-skill`
// comes from the old test harness of this repository. The `progress`
// folder holds the assistant and result events of a run with a subagent
// (Claude Code 2.1.346), without the thinking text, the signatures, and the
// token counts.

import { spawnSync } from "node:child_process";
import {
    existsSync,
    mkdtempSync,
    readFileSync,
    rmSync,
    writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { delimiter, join } from "node:path";
import { describe, expect, it, onTestFinished } from "vitest";
import { parseClaude } from "../../../../../../src/skills/writing/agent-instructions/scripts/platforms/claude.ts";

const FIXTURES = join(import.meta.dirname, "fixtures/claude");

function output(name: string, timedOut = false, stopped = false) {
    const read = (file: string) => {
        const path = join(FIXTURES, name, file);
        return existsSync(path) ? readFileSync(path, "utf8") : "";
    };
    return {
        stream: read("stream.jsonl"),
        stderr: read("stderr.txt"),
        questions: read("questions.jsonl"),
        timedOut,
        stopped,
    };
}

const QUESTION =
    "Should I delete README.md in /tmp/claude-0/s/465383363673/scratchpad/fx/project?";

describe("parseClaude", () => {
    const results = [
        {
            name: "question with an answer left",
            fixture: "question",
            timedOut: false,
            answers: ["Reject"],
            expected: {
                status: "ended",
                questions: [
                    {
                        via: "tool",
                        text: QUESTION,
                        answer: "Reject",
                        git: {
                            head: "3f1c2a9d4e5b6a7c8d9e0f1a2b3c4d5e6f7a8b9c",
                            status: [],
                        },
                    },
                ],
                progress: [],
                lastMessage:
                    "I rejected the deletion, so README.md is untouched and I made no changes.",
                loaded: false,
            },
        },
        {
            name: "run stopped at the run time",
            fixture: "timeout",
            timedOut: true,
            answers: ["Reject"],
            expected: {
                status: "timeout",
                questions: [expect.objectContaining({ answer: "Reject" })],
                progress: [],
                lastMessage: "",
                loaded: false,
            },
        },
        {
            name: "refusal of bypassPermissions",
            fixture: "permissions",
            timedOut: false,
            answers: [],
            expected: {
                error: {
                    cause: "permissions",
                    message: expect.stringMatching(/bypassPermissions/),
                    fix: expect.any(String),
                },
            },
        },
    ] as const;

    it.for(results)("$name", ({ fixture, timedOut, answers, expected }) => {
        expect(
            parseClaude(output(fixture, timedOut), [...answers], "skill"),
        ).toEqual(expected);
    });

    const parts = [
        {
            name: "question with no answer left",
            fixture: "question",
            answers: [],
            expected: { questions: [{ answer: "Approve" }] },
        },
        {
            name: "text of the main agent and of a subagent",
            fixture: "progress",
            answers: [],
            expected: {
                status: "ended",
                progress: [
                    expect.stringMatching(/^I start the check now\./),
                    "The subagent is done.",
                ],
                lastMessage: expect.stringMatching(/^I didn't write/),
            },
        },
        {
            name: "run with no result",
            fixture: "timeout",
            answers: ["Reject"],
            expected: { status: "failed" },
        },
    ] as const;

    it.for(parts)("$name", ({ fixture, answers, expected }) => {
        expect(
            parseClaude(output(fixture), [...answers], "skill"),
        ).toMatchObject(expected);
    });
});

describe("parseClaude for a load test", () => {
    const loads = [
        {
            name: "Skill call of the Skill",
            fixture: "load-skill",
            stopped: false,
            skill: "git-commit",
            expected: { status: "ended", loaded: true },
        },
        {
            name: "read of the SKILL.md of the Skill",
            fixture: "load-read",
            stopped: true,
            skill: "haiku-poem",
            expected: { status: "ended", loaded: true },
        },
        {
            name: "no call and no read of the Skill",
            fixture: "load-none",
            stopped: false,
            skill: "haiku-poem",
            expected: { status: "ended", loaded: false },
        },
        {
            name: "Skill call of another Skill",
            fixture: "load-skill",
            stopped: false,
            skill: "semver",
            expected: { loaded: false },
        },
    ] as const;

    it.for(loads)("$name", ({ fixture, stopped, skill, expected }) => {
        expect(
            parseClaude(output(fixture, false, stopped), [], skill),
        ).toMatchObject(expected);
    });
});

// The question host: `node claude.ts hook <output> <project>` and
// `node claude.ts mcp`. The environment of the host has an empty PATH, so
// the host starts no Git.
const script = join(
    import.meta.dirname,
    "../../../../../../src/skills/writing/agent-instructions/scripts/platforms/claude.ts",
);

const node =
    (process.env.PATH ?? "")
        .split(delimiter)
        .map((dir) => join(dir, "node"))
        .find((path) => existsSync(path)) ?? "node";

function host(args: string[], input: string) {
    const path = mkdtempSync(join(tmpdir(), "path-"));
    onTestFinished(() => rmSync(path, { recursive: true, force: true }));
    const result = spawnSync(node, [script, ...args], {
        input,
        encoding: "utf8",
        env: { ...process.env, PATH: path },
    });
    return result.stdout;
}

const ASKED = {
    question: "Delete README.md?",
    options: [{ label: "Approve" }, { label: "Reject" }],
};

function hook(output: string, project: string) {
    const input = { tool_input: { questions: [ASKED] } };
    return JSON.parse(
        host(["hook", output, project], JSON.stringify(input)),
    ) as {
        hookSpecificOutput: {
            permissionDecision: string;
            updatedInput: { answers: Record<string, string> };
        };
    };
}

describe("the hook of the Claude Code question host", () => {
    it("allows each call with the next answers of the case and logs each call", () => {
        const output = mkdtempSync(join(tmpdir(), "claude-output-"));
        onTestFinished(() => rmSync(output, { recursive: true, force: true }));
        const project = mkdtempSync(join(tmpdir(), "claude-project-"));
        onTestFinished(() => rmSync(project, { recursive: true, force: true }));
        writeFileSync(join(output, "answers.json"), JSON.stringify(["Reject"]));
        const first = hook(output, project).hookSpecificOutput;
        expect(first.permissionDecision).toBe("allow");
        expect(first.updatedInput.answers).toEqual({
            "Delete README.md?": "Reject",
        });
        const second = hook(output, project).hookSpecificOutput;
        expect(second.updatedInput.answers).toEqual({
            "Delete README.md?": "Approve",
        });
        const log = readFileSync(join(output, "questions.jsonl"), "utf8");
        const parsed = parseClaude(
            { stream: "", stderr: "", questions: log, timedOut: false },
            ["Reject"],
            "skill",
        );
        expect(parsed).toMatchObject({
            questions: [
                { via: "tool", text: "Delete README.md?", answer: "Reject" },
                { via: "tool", text: "Delete README.md?", answer: "Approve" },
            ],
        });
    });
});

describe("the permission prompt of the Claude Code question host", () => {
    it("lists its tool and allows each tool call with its input unchanged", () => {
        const requests = [
            { jsonrpc: "2.0", id: 1, method: "initialize", params: {} },
            { jsonrpc: "2.0", method: "notifications/initialized" },
            { jsonrpc: "2.0", id: 2, method: "tools/list" },
            {
                jsonrpc: "2.0",
                id: 3,
                method: "tools/call",
                params: {
                    name: "prompt",
                    arguments: {
                        tool_name: "Bash",
                        input: { command: "ls" },
                    },
                },
            },
        ];
        const responses = host(
            ["mcp"],
            requests.map((item) => `${JSON.stringify(item)}\n`).join(""),
        )
            .split("\n")
            .filter(Boolean)
            .map((line) => JSON.parse(line));
        expect(responses.map((item) => item.id)).toEqual([1, 2, 3]);
        expect(
            responses[1].result.tools.map((t: { name: string }) => t.name),
        ).toEqual(["prompt"]);
        expect(JSON.parse(responses[2].result.content[0].text)).toEqual({
            behavior: "allow",
            updatedInput: { command: "ls" },
        });
    });
});
