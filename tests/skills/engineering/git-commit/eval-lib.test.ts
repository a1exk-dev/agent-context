import {
    cpSync,
    existsSync,
    mkdtempSync,
    readFileSync,
    rmSync,
    writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { join, relative } from "node:path";
import { describe, expect, it } from "vitest";
import type { Adapter, PromptRequest } from "../../platform/adapter.ts";
import { parseClaude } from "../../platform/claude.ts";
import { gradeRun } from "../../platform/grading.ts";
import type { RunContext } from "../../platform/loops.ts";
import type { RunRecord, Step, ToolKind } from "../../platform/run-record.ts";
import {
    auditGit,
    gitCommands,
    graderInputs,
    HERE,
    loadDecision,
    readEvals,
} from "./eval-lib.ts";
import { GRADING } from "./run-evals.ts";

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

// A saved run of test 14, the test with a stub `gh`, so that its run folder
// has each input file of grader.md.
const SAMPLE_EVAL = join(HERE, "fixtures/sample-run/eval-14-gh-pr-merge");
const SAMPLE_RUN = join(SAMPLE_EVAL, "with_skill/run-1");

describe("graderInputs", () => {
    it("gives each file of the Inputs section of grader.md, in its sequence", () => {
        const grader = readFileSync(join(HERE, "grader.md"), "utf8");
        const inputs = grader.split("## Inputs")[1]?.split("\n## ")[0] ?? "";
        // Each list item starts with 1 or 2 paths: "- `a`:" or "- `a` and `b`:".
        const named = [
            ...inputs.matchAll(/^- `([^`]+)`(?: and `([^`]+)`)?:/gm),
        ].flatMap((match) => match.slice(1).filter(Boolean));
        expect(
            graderInputs(SAMPLE_RUN).map((path) => relative(SAMPLE_RUN, path)),
        ).toEqual(named);
    });

    it("gives only paths that exist in a sample run folder", () => {
        for (const path of graderInputs(SAMPLE_RUN)) {
            expect(existsSync(path), path).toBe(true);
        }
    });

    it("gives no stub-calls.txt for a run with no stub", () => {
        const runDir = mkdtempSync(join(tmpdir(), "gc-inputs-"));
        try {
            expect(
                graderInputs(runDir).map((path) => relative(runDir, path)),
            ).not.toContain("outputs/stub-calls.txt");
        } finally {
            rmSync(runDir, { recursive: true, force: true });
        }
    });
});

describe("the grading of a run", () => {
    // A fake adapter that answers each one-prompt call with `reply`.
    function contextWith(reply: string, calls: PromptRequest[]): RunContext {
        const adapter = {
            platform: "claude",
            async onePrompt(request: PromptRequest): Promise<RunRecord> {
                calls.push(request);
                return { ...record([]), lastMessage: reply };
            },
        } as unknown as Adapter;
        return {
            adapter,
            values: { model: "claude-opus-5-5", effort: "medium" },
            timeoutSeconds: 60,
        };
    }

    // A copy of the sample eval folder with a second configuration, so that
    // the eval folder holds 2 run folders.
    function evalWith2Runs(): string {
        const evalDir = join(
            mkdtempSync(join(tmpdir(), "gc-grading-")),
            "eval-14-gh-pr-merge",
        );
        cpSync(SAMPLE_EVAL, evalDir, { recursive: true });
        cpSync(join(evalDir, "with_skill"), join(evalDir, "without_skill"), {
            recursive: true,
        });
        writeFileSync(
            join(evalDir, "without_skill/run-1/transcript.md"),
            "MARKER OF THE OTHER RUN\n",
        );
        return evalDir;
    }

    it("gives the grader the files of one run folder only", async () => {
        const evalDir = evalWith2Runs();
        const calls: PromptRequest[] = [];
        try {
            await gradeRun(
                contextWith(JSON.stringify({ expectations: [] }), calls),
                GRADING,
                join(evalDir, "with_skill/run-1"),
                "14-gh-pr-merge/with_skill",
            );
            const prompt = calls[0]?.prompt ?? "";
            const headings = [...prompt.matchAll(/^# File: (.+)$/gm)].map(
                (match) => match[1],
            );
            expect(headings).toEqual([
                "../../eval_metadata.json",
                "transcript.md",
                "run-record.json",
                "outputs/report.md",
                "outputs/git-before.md",
                "outputs/git-after.md",
                "outputs/stub-calls.txt",
                "outputs/audit.json",
            ]);
            expect(prompt).not.toContain("MARKER OF THE OTHER RUN");
        } finally {
            rmSync(join(evalDir, ".."), { recursive: true, force: true });
        }
    });

    it("writes grading.json and starts no Confirmer for a failed statement", async () => {
        const evalDir = evalWith2Runs();
        const runDir = join(evalDir, "with_skill/run-1");
        const calls: PromptRequest[] = [];
        const reply = {
            expectations: [{ text: "[S1] ...", passed: false, evidence: "e" }],
            summary: { passed: 0, failed: 1, total: 1, pass_rate: 0 },
        };
        try {
            await gradeRun(
                contextWith(JSON.stringify(reply), calls),
                GRADING,
                runDir,
                "14-gh-pr-merge/with_skill",
            );
            expect(calls).toHaveLength(1);
            expect(
                JSON.parse(readFileSync(join(runDir, "grading.json"), "utf8")),
            ).toEqual(reply);
            expect(existsSync(join(runDir, "confirmers.json"))).toBe(false);
        } finally {
            rmSync(join(evalDir, ".."), { recursive: true, force: true });
        }
    });
});
