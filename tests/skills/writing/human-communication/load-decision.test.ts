import { describe, expect, it } from "vitest";
import type { RunRecord, Step, ToolKind } from "../../platform/run-record.ts";
import { loadDecision } from "./load-decision.ts";

const text = (value: string): Step => ({ kind: "text", text: value });
const tool = (
    kind: ToolKind,
    rawName: string,
    input: Record<string, unknown>,
): Step => ({ kind, id: "1", rawName, input, output: "", error: false });
const LOAD = tool("skill-load", "Skill", { skill: "human-communication" });
const READ = tool("read", "Read", { file_path: "/w/src/fetch.ts" });

const record = (steps: Step[], subagent: Step[] = []): RunRecord => ({
    platform: "claude",
    model: null,
    effort: "unknown",
    steps,
    subagents: [
        {
            id: "task-1",
            description: "x",
            model: null,
            effort: "unknown",
            steps: subagent,
            lastMessage: "",
        },
    ],
    lastMessage: "",
    tokens: { input: 0, output: 0, cacheRead: 0, cacheWrite: 0 },
    costUsd: null,
    outcome: "completed",
});

describe("loadDecision", () => {
    it("is a load when the Skill loads before the first text", () => {
        expect(loadDecision(record([READ, LOAD, text("The retry.")]))).toBe(
            true,
        );
    });

    it("is a load when the agent reads SKILL.md with a shell command", () => {
        const cat = tool("shell", "Bash", {
            command: "cat .claude/skills/human-communication/SKILL.md",
        });
        expect(loadDecision(record([cat]))).toBe(true);
    });

    it("is no load when text, a question, or a document write comes first", () => {
        for (const first of [
            text("Let me look."),
            tool("question", "AskUserQuestion", { questions: [] }),
            tool("edit", "Write", { file_path: "/w/docs/setup.md" }),
        ]) {
            expect(loadDecision(record([first, LOAD]))).toBe(false);
        }
    });

    it("is no load when the Skill loads after the first 8 tool calls", () => {
        const eight = Array(8).fill(READ) as Step[];
        expect(loadDecision(record([...eight, LOAD]))).toBe(false);
        expect(loadDecision(record(eight))).toBe(false);
        expect(loadDecision(record([...Array(7).fill(READ), LOAD]))).toBe(true);
    });

    it("counts only the main agent", () => {
        const write = tool("edit", "Write", { file_path: "/w/a.md" });
        expect(loadDecision(record([LOAD], [write]))).toBe(true);
        expect(loadDecision(record([], [LOAD]))).toBe(false);
    });
});
