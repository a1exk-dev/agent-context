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
import { gradeRun } from "../../platform/grading.ts";
import { checks } from "./assertions.ts";
import { graderInputs, HERE, readEvals, readMessages } from "./eval-lib.ts";
import { GRADING } from "./run-evals.ts";

describe("evals.json", () => {
    const evals = readEvals("");

    it("holds the 8 tests of the spec with the arguments of their calls", () => {
        expect(evals.map((ev) => [ev.id, ev.arguments])).toEqual([
            [1, ""],
            [2, ""],
            [3, ""],
            [4, ""],
            [5, "Q2"],
            [6, ""],
            [7, "the first message, about the 0.4.0 release"],
            [8, "only shorter"],
        ]);
    });

    it("gives each test a message and a fact list", () => {
        for (const ev of evals) {
            expect(readMessages(ev).every((text) => text.trim())).toBe(true);
            expect(ev.facts.length).toBeGreaterThan(0);
        }
    });

    it("gives test 7 two messages in the session", () => {
        expect(readEvals("7")[0]?.messages).toHaveLength(2);
    });

    it("gives test 8 only the single-method statement of the spec", () => {
        const own = readEvals("8")[0]?.assertions.filter(
            (s) => !s.id.startsWith("W"),
        );
        expect(own?.map((s) => [s.id, s.grader])).toEqual([["8.1", "llm"]]);
    });

    it("names only script checks that exist", () => {
        for (const ev of evals)
            for (const statement of ev.assertions)
                if (statement.grader === "script")
                    expect(checks).toHaveProperty(statement.check ?? "");
    });

    it("gives each test the 3 script and 6 llm statements of the spec", () => {
        for (const ev of evals) {
            const common = ev.assertions.filter((s) => s.id.startsWith("W"));
            expect(common.map((s) => s.grader)).toEqual([
                ...Array(3).fill("script"),
                ...Array(6).fill("llm"),
            ]);
        }
    });
});

describe("grader.md", () => {
    it("holds the text of each llm statement", () => {
        const grader = readFileSync(join(HERE, "grader.md"), "utf8");
        for (const statement of readEvals("").flatMap((ev) => ev.assertions))
            if (statement.grader === "llm")
                expect(grader).toContain(statement.text);
    });
});

// A saved run of test 7, which has 2 messages and so 2 copy turns.
const SAMPLE = join(HERE, "fixtures/sample-run");
const SAMPLE_RUN = join(SAMPLE, "eval-07-earlier-message/with_skill/run-1");

describe("graderInputs", () => {
    it("gives each file of the Inputs section of grader.md, in its sequence", () => {
        const grader = readFileSync(join(HERE, "grader.md"), "utf8");
        const inputs = grader.split("## Inputs")[1]?.split("\n## ")[0] ?? "";
        const named = [...inputs.matchAll(/`([^`\s]+\.(?:md|json))`/g)]
            .map((match) => match[1] ?? "")
            .flatMap((path) =>
                path.includes("<n>")
                    ? ["1", "2"].map((n) => path.replace("<n>", n))
                    : [path],
            );
        expect(
            graderInputs(SAMPLE_RUN).map((path) => relative(SAMPLE_RUN, path)),
        ).toEqual(named);
    });

    it("gives only paths that exist in a sample run folder", () => {
        for (const path of graderInputs(SAMPLE_RUN))
            expect(existsSync(path), path).toBe(true);
    });
});

describe("the grader prompt", () => {
    it("holds grader.md first, then the paragraph, then each input file", async () => {
        const root = mkdtempSync(join(tmpdir(), "wtf-grading-"));
        try {
            cpSync(SAMPLE, root, { recursive: true });
            const runDir = join(
                root,
                "eval-07-earlier-message/with_skill/run-1",
            );
            // gradeRun reads the model and the effort of the graded run.
            writeFileSync(
                join(runDir, "run-record.json"),
                JSON.stringify({ model: null, effort: "unknown" }),
            );
            const prompts: string[] = [];
            const adapter = {
                platform: "claude",
                async onePrompt(request: PromptRequest) {
                    prompts.push(request.prompt);
                    return {
                        model: null,
                        lastMessage: '{"statements": []}',
                        costUsd: null,
                    };
                },
            } as unknown as Adapter;
            // The saved script-grading.json stays, and nothing merges.
            const grading = {
                ...GRADING,
                mode: {
                    kind: "confirmers" as const,
                    script: () => {},
                    merge: () => {},
                },
            };
            await gradeRun(
                {
                    adapter,
                    values: { model: "opus", effort: "medium" },
                    timeoutSeconds: 60,
                },
                grading,
                runDir,
                "07",
            );
            const file = (path: string) =>
                `# File: ${path}\n\n${readFileSync(join(runDir, path), "utf8")}`;
            expect(prompts).toEqual([
                [
                    readFileSync(join(HERE, "grader.md"), "utf8"),
                    "This grader runs headless with no tools. The prompt below holds each input file. Do not read or write a file. Reply with only the JSON object of `llm-grading.json`, with no other text.",
                    file("../../eval_metadata.json"),
                    file("script-grading.json"),
                    file("transcript.md"),
                    file("outputs/report.md"),
                    file("copy-1/transcript.md"),
                    file("copy-2/transcript.md"),
                ].join("\n\n"),
            ]);
        } finally {
            rmSync(root, { recursive: true, force: true });
        }
    });
});
