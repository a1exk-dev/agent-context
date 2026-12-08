import {
    cpSync,
    mkdtempSync,
    readFileSync,
    rmSync,
    writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, describe, expect, it } from "vitest";
import type { Adapter, PromptRequest } from "../../platform/adapter.ts";
import { gradeRun } from "../../platform/grading.ts";
import { HERE } from "./eval-lib.ts";
import { GRADING } from "./run-evals.ts";

const PARAGRAPH =
    "This grader runs headless with no tools. The prompt below holds each input file. Do not read or write a file. Reply with only the JSON object of `llm-grading.json`, with no other text.";

let root = "";
afterEach(() => rmSync(root, { recursive: true, force: true }));

describe("the grader of a run", () => {
    it("gets grader.md first, then the paragraph, then each input file", async () => {
        root = mkdtempSync(join(tmpdir(), "ai-grading-"));
        const evalDir = join(root, "eval-05-edit-memory-md");
        cpSync(
            join(HERE, "fixtures/sample-run/eval-05-edit-memory-md"),
            evalDir,
            { recursive: true },
        );
        const runDir = join(evalDir, "with_skill", "run-1");
        writeFileSync(
            join(runDir, "run-record.json"),
            JSON.stringify({ model: "claude-opus-5-5", effort: "unknown" }),
        );
        const prompts: string[] = [];
        const adapter = {
            platform: "claude",
            async onePrompt(request: PromptRequest) {
                prompts.push(request.prompt);
                return {
                    model: "claude-opus-5-5",
                    lastMessage: '{"statements": []}',
                };
            },
        } as unknown as Adapter;
        // The sample run keeps script-grading.json, so the script step and
        // the merge step do nothing here.
        await gradeRun(
            {
                adapter,
                values: { model: "claude-opus-5-5", effort: "medium" },
                timeoutSeconds: 60,
            },
            {
                ...GRADING,
                mode: { kind: "confirmers", script: () => {}, merge: () => {} },
            },
            runDir,
            "05-edit-memory-md/with_skill",
        );
        const file = (heading: string, path: string) =>
            `# File: ${heading}\n\n${readFileSync(path, "utf8")}`;
        const glossary = join(HERE, "project/CONTEXT.md");
        expect(prompts[0]).toBe(
            [
                readFileSync(join(HERE, "grader.md"), "utf8"),
                PARAGRAPH,
                file(
                    "../../eval_metadata.json",
                    join(evalDir, "eval_metadata.json"),
                ),
                ...[
                    "script-grading.json",
                    "transcript.md",
                    "run-record.json",
                    "outputs/changes.diff",
                    "outputs/files/MEMORY.md",
                    "outputs/report.md",
                ].map((rel) => file(rel, join(runDir, rel))),
                file(glossary, glossary),
            ].join("\n\n"),
        );
    });
});
