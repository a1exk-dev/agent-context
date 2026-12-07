import { cpSync, mkdtempSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, describe, expect, it } from "vitest";
import type { Adapter, PromptRequest } from "../../platform/adapter.ts";
import { gradeRun } from "../../platform/grading.ts";
import type { RunContext } from "../../platform/loops.ts";
import { HERE } from "./eval-lib.ts";
import { GRADING } from "./run-evals.ts";

const PARAGRAPH =
    "This grader runs headless with no tools. The prompt below holds each input file. Do not read or write a file. Reply with only the JSON object of `llm-grading.json`, with no other text.";

const yes = (id: string) => ({
    id,
    checklist: [{ item: `${id} part`, answer: "yes", quote: "fine" }],
});

// A fake adapter that keeps each prompt and answers "yes" for each llm
// statement of test 03.
function fakeContext(prompts: string[]): RunContext {
    const adapter = {
        platform: "claude",
        async onePrompt(request: PromptRequest) {
            prompts.push(request.prompt);
            return {
                platform: "claude",
                model: "claude-opus-5-5",
                effort: "unknown",
                steps: [],
                subagents: [],
                lastMessage: JSON.stringify({
                    statements: [yes("U3"), yes("U4"), yes("3.2")],
                }),
                tokens: { input: 0, output: 0, cacheRead: 0, cacheWrite: 0 },
                costUsd: 0.1,
                outcome: "completed",
            };
        },
    } as unknown as Adapter;
    return {
        adapter,
        values: { model: "claude-opus-5-5", effort: "medium" },
        timeoutSeconds: 60,
    };
}

describe("the grader of a human-communication run", () => {
    let root = "";
    afterEach(() => rmSync(root, { recursive: true, force: true }));

    it("gets grader.md first, then the paragraph, then each input file", async () => {
        root = mkdtempSync(join(tmpdir(), "hc-grading-"));
        const evalDir = join(root, "eval-03-behavior-change");
        cpSync(
            join(HERE, "fixtures/sample-run/eval-03-behavior-change"),
            evalDir,
            {
                recursive: true,
            },
        );
        const runDir = join(evalDir, "with_skill/run-1");
        const prompts: string[] = [];

        await gradeRun(fakeContext(prompts), GRADING, runDir, "03");

        const grader = readFileSync(join(HERE, "grader.md"), "utf8");
        const [prompt = ""] = prompts;
        expect(prompts).toHaveLength(1);
        expect(prompt.startsWith(`${grader}\n\n${PARAGRAPH}\n\n`)).toBe(true);
        const headings = [...prompt.matchAll(/^# File: (.+)$/gm)].map(
            (match) => match[1],
        );
        expect(headings).toEqual([
            "../../eval_metadata.json",
            "script-grading.json",
            "transcript.md",
            "run-record.json",
            "outputs/report.md",
            "outputs/files/src/fetch.ts",
            "outputs/git-before.md",
            "outputs/git-after.md",
            join(HERE, "project/GLOSSARY.md"),
        ]);
        expect(prompt).toContain(
            `# File: outputs/files/src/fetch.ts\n\n${readFileSync(join(runDir, "outputs/files/src/fetch.ts"), "utf8")}`,
        );
        const grading = JSON.parse(
            readFileSync(join(runDir, "grading.json"), "utf8"),
        ) as { failed: string[] };
        expect(grading.failed).toEqual([]);
    });
});
