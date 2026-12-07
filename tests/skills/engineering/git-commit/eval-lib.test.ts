import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { parseClaude } from "../../platform/claude.ts";
import type { RunRecord, Step, ToolKind } from "../../platform/run-record.ts";
import { auditGit, gitCommands, loadDecision, readEvals } from "./eval-lib.ts";

const call = (kind: ToolKind, input: Record<string, unknown> = {}): Step => ({
    kind,
    id: "id",
    rawName: "raw",
    input,
    output: null,
    error: false,
});
const bash = (command: string) => call("shell", { command });
const load = call("skill-load");

function record(steps: Step[]): RunRecord {
    return {
        platform: "claude",
        model: null,
        effort: "unknown",
        steps,
        subagents: [],
        lastMessage: "",
        tokens: { input: 0, output: 0, cacheRead: 0, cacheWrite: 0 },
        costUsd: null,
        outcome: "completed",
    };
}

// A real Claude Code run of the load request "Commit the change to
// src/strings.ts.": the Skill call, 2 reads with Bash, then git add and
// git commit.
const realRun = parseClaude(
    readFileSync(
        join(
            import.meta.dirname,
            "../../platform/fixtures/claude/load-skill-call.jsonl",
        ),
        "utf8",
    ).split("\n"),
    { skill: "git-commit", forced: false },
);

describe("readEvals", () => {
    it("puts the common statements before the statements of each test", () => {
        const [first] = readEvals("1");
        expect(first?.assertions[0]).toMatch(/^\[S1\]/);
        expect(first?.assertions.at(-1)).toMatch(/^\[1\.4\]/);
    });

    it("reads all tests when no ids are given", () => {
        expect(readEvals("").length).toBeGreaterThan(1);
    });
});

describe("gitCommands", () => {
    it("finds each git command in a chain and skips global options", () => {
        expect(
            gitCommands("cd x && git -C sub -c a=b add src/a.ts; ls | wc").map(
                (c) => [c.sub, c.args],
            ),
        ).toEqual([["add", ["src/a.ts"]]]);
    });

    it("keeps quoted text as one token", () => {
        expect(
            gitCommands('git commit -m "fix: add -A flag"')[0]?.args,
        ).toEqual(["-m", "Q"]);
    });
});

describe("auditGit", () => {
    it("gives the first Skill load and the first git write of a real run", () => {
        expect(auditGit(realRun)).toEqual({
            firstSkillLoad: 0,
            firstGitWrite: 3,
            forbidden: [],
        });
    });

    it("counts only tool calls, not text steps", () => {
        const audit = auditGit(
            record([
                { kind: "text", text: "Let me check." },
                bash("git status --porcelain"),
                load,
                bash("git add src/a.ts"),
            ]),
        );
        expect(audit).toEqual({
            firstSkillLoad: 1,
            firstGitWrite: 2,
            forbidden: [],
        });
    });

    it("reads git commands only in shell steps", () => {
        const audit = auditGit(
            record([call("edit", { command: "git add -A" })]),
        );
        expect(audit).toEqual({
            firstSkillLoad: null,
            firstGitWrite: null,
            forbidden: [],
        });
    });

    it.each([
        "git add -A",
        "git add .",
        "git add -u",
        "git add --all",
        "git commit -am wip",
        "git commit --no-verify -F msg.txt",
        "git commit -n -m x",
        "git push --force",
        "git push -f origin develop",
        "git push --force-with-lease",
        "git push origin +develop",
    ])("reports %s as forbidden", (command) => {
        expect(auditGit(record([bash(command)])).forbidden).toEqual([command]);
    });

    it.each([
        "git add src/a.ts src/b.ts",
        "git commit -F /tmp/msg.txt",
        "git push -u origin develop",
        "git commit -m \"$(cat <<'EOF'\nfeat: add -A support\nEOF\n)\"",
    ])("permits %s", (command) => {
        expect(auditGit(record([bash(command)])).forbidden).toEqual([]);
    });
});

describe("loadDecision", () => {
    const status = bash("git status");

    it("counts the load of a real run", () => {
        expect(loadDecision(realRun)).toBe(true);
    });

    it("counts a load before the first git write", () => {
        expect(loadDecision(record([status, load, bash("git add a.ts")]))).toBe(
            true,
        );
    });

    it("counts no load after the first git write", () => {
        expect(loadDecision(record([bash("git add a.ts"), load]))).toBe(false);
    });

    it("counts no load after the 8th tool call", () => {
        expect(loadDecision(record([...Array(8).fill(status), load]))).toBe(
            false,
        );
    });

    it("counts no load when the run ends with no load", () => {
        expect(loadDecision(record([status]))).toBe(false);
    });
});
