// The load decision with the run records of real `claude -p` runs in an
// empty project with wtf in .claude/skills/.

import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { parseClaude } from "../../platform/claude.ts";
import { wtfLoad } from "./load-decision.ts";

const FIXTURES = join(import.meta.dirname, "fixtures/load");
const lines = (name: string) =>
    readFileSync(join(FIXTURES, name), "utf8").split("\n");
const record = (name: string, forced = false) =>
    parseClaude(lines(name), { skill: "wtf", forced });

describe("wtfLoad", () => {
    it("is a load for the forced call of the Operator", () => {
        expect(wtfLoad(record("claude-call.jsonl", true))).toBe(true);
    });

    it("is no load for a plain request", () => {
        expect(wtfLoad(record("claude-plain.jsonl"))).toBe(false);
    });

    it("is a load when the agent reads SKILL.md", () => {
        expect(wtfLoad(record("claude-read.jsonl"))).toBe(true);
    });

    it("is no load when Claude Code refuses the Skill tool call", () => {
        expect(wtfLoad(record("claude-blocked.jsonl"))).toBe(false);
    });

    it("is a load when the Skill tool call succeeds", () => {
        const blocked = record("claude-blocked.jsonl");
        const steps = blocked.steps.map((step) =>
            step.kind === "skill-load" ? { ...step, error: false } : step,
        );
        expect(wtfLoad({ ...blocked, steps })).toBe(true);
    });

    it("is a load when a shell command reads SKILL.md", () => {
        const plain = record("claude-plain.jsonl");
        const cat = {
            kind: "shell" as const,
            id: "1",
            rawName: "Bash",
            input: { command: "cat .claude/skills/wtf/SKILL.md" },
            output: "",
            error: false,
        };
        expect(wtfLoad({ ...plain, steps: [cat] })).toBe(true);
    });
});
