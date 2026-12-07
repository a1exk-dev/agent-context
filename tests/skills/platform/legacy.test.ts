import { describe, expect, it } from "vitest";
import type { ClaudeEvent, ToolCall } from "./legacy.ts";
import {
    loadOutcome,
    mainCalls,
    renderTranscript,
    summarize,
    tokenCount,
    toolCalls,
} from "./legacy.ts";

async function* stream(...items: unknown[]): AsyncGenerator<string> {
    for (const item of items) {
        yield typeof item === "string" ? item : JSON.stringify(item);
    }
}

const toolUse = (
    name: string,
    input: Record<string, unknown>,
    parent?: string,
): ClaudeEvent => ({
    type: "assistant",
    parent_tool_use_id: parent ?? null,
    message: { content: [{ type: "tool_use", name, input }] },
});

// Loads when the agent reads SKILL.md, misses when it edits a file first.
const decide = (calls: ToolCall[]): boolean | null => {
    for (const call of calls) {
        if (call.name === "Read") return true;
        if (call.name === "Edit") return false;
    }
    return null;
};

describe("loadOutcome", () => {
    it("stops at the first decision and keeps the calls of the main agent", async () => {
        const outcome = await loadOutcome(
            stream(
                "not json",
                toolUse("Bash", { command: "git status" }),
                toolUse("Edit", {}, "sub-1"),
                toolUse("Read", { file_path: "SKILL.md" }),
                toolUse("Edit", {}),
            ),
            decide,
        );
        expect(outcome).toEqual({
            hit: true,
            limit: false,
            calls: [
                { name: "Bash", input: { command: "git status" } },
                { name: "Read", input: { file_path: "SKILL.md" } },
            ],
        });
    });

    it("counts no load when the run ends with no decision", async () => {
        const outcome = await loadOutcome(
            stream(toolUse("Bash", { command: "ls" }), { type: "result" }),
            decide,
        );
        expect(outcome.hit).toBe(false);
    });

    it("gives no decision when the stream stops before a result", async () => {
        const outcome = await loadOutcome(
            stream(toolUse("Bash", { command: "ls" })),
            decide,
        );
        expect(outcome.hit).toBeNull();
    });

    it("records a usage limit", async () => {
        const outcome = await loadOutcome(
            stream({ type: "result", result: "You've hit your usage limit" }),
            decide,
        );
        expect(outcome.limit).toBe(true);
    });

    it("gives the decision each event so far, so a text block can decide", async () => {
        const text: ClaudeEvent = {
            type: "assistant",
            message: { content: [{ type: "text", text: "Done." }] },
        };
        const outcome = await loadOutcome(
            stream(toolUse("Bash", { command: "ls" }), text),
            (_calls, events) =>
                events.some((event) => JSON.stringify(event).includes("Done."))
                    ? false
                    : null,
        );
        expect(outcome.hit).toBe(false);
        expect(outcome.calls).toHaveLength(1);
    });
});

describe("summarize", () => {
    it("gives the tool name, and for a shell command its first 60 characters", () => {
        expect(summarize({ name: "Read", input: { file_path: "a" } })).toBe(
            "Read",
        );
        expect(
            summarize({ name: "Bash", input: { command: "x".repeat(70) } }),
        ).toBe(`Bash: ${"x".repeat(60)}`);
    });
});

describe("mainCalls", () => {
    it("gives the tool calls of the main agent only", () => {
        expect(
            mainCalls([
                toolUse("Bash", { command: "ls" }),
                toolUse("Edit", {}, "sub-1"),
                { type: "result" },
            ]),
        ).toEqual([{ name: "Bash", input: { command: "ls" } }]);
    });
});

describe("tokenCount", () => {
    it("adds the input, output, and cache tokens", () => {
        expect(
            tokenCount({
                input_tokens: 1,
                output_tokens: 20,
                cache_read_input_tokens: 300,
                cache_creation_input_tokens: 4000,
                other: 50000,
            }),
        ).toBe(4321);
        expect(tokenCount(undefined)).toBe(0);
    });
});

describe("renderTranscript", () => {
    it("renders text, tool calls, tool results, and the final result", () => {
        const events = [
            { type: "system", subtype: "init" },
            {
                type: "assistant",
                parent_tool_use_id: null,
                message: {
                    content: [
                        { type: "text", text: "  Reading the file.\n" },
                        {
                            type: "tool_use",
                            id: "toolu_1",
                            name: "Read",
                            input: { file_path: "AGENTS.md" },
                        },
                    ],
                },
            },
            {
                type: "user",
                parent_tool_use_id: null,
                message: {
                    content: [
                        {
                            type: "tool_result",
                            tool_use_id: "toolu_1",
                            content: "# Project",
                        },
                    ],
                },
            },
            { type: "result", result: "Done." },
        ];
        expect(renderTranscript(events)).toBe(
            [
                "TEXT:\nReading the file.\n",
                'TOOL CALL Read (id toolu_1):\n{\n "file_path": "AGENTS.md"\n}\n',
                "TOOL RESULT (for toolu_1):\n# Project\n",
                "FINAL RESULT:\nDone.\n",
            ].join("\n"),
        );
    });

    it("labels subagent events with the description of their Agent call", () => {
        const events = [
            {
                type: "assistant",
                message: {
                    content: [
                        {
                            type: "tool_use",
                            id: "toolu_a",
                            name: "Agent",
                            input: { description: "loading reviewer" },
                        },
                    ],
                },
            },
            {
                type: "user",
                parent_tool_use_id: "toolu_a",
                message: {
                    content: [
                        {
                            type: "tool_result",
                            tool_use_id: "toolu_b",
                            content: [
                                { type: "text", text: "line 1" },
                                { type: "text", text: "line 2" },
                            ],
                        },
                    ],
                },
            },
        ];
        expect(renderTranscript(events).split("\n\n")[1]).toBe(
            "[subagent loading reviewer] TOOL RESULT (for toolu_b):\nline 1\nline 2\n",
        );
    });
});

describe("toolCalls", () => {
    it("reads tool calls from a Claude Code assistant event", () => {
        const event = {
            type: "assistant",
            message: {
                content: [
                    { type: "text", text: "Loading." },
                    {
                        type: "tool_use",
                        id: "toolu_1",
                        name: "Skill",
                        input: { skill: "agent-instructions" },
                    },
                ],
            },
        };
        expect(toolCalls(event)).toEqual([
            { name: "Skill", input: { skill: "agent-instructions" } },
        ]);
    });

    it("reads no tool calls from other events", () => {
        expect(toolCalls({ type: "result", result: "Done." })).toEqual([]);
    });
});
