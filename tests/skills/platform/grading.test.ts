import {
    existsSync,
    mkdirSync,
    mkdtempSync,
    readFileSync,
    rmSync,
    writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import type { Adapter, PromptRequest } from "./adapter.ts";
import { type Grading, gradeRun } from "./grading.ts";
import type { RunContext } from "./loops.ts";
import type { RunRecord } from "./run-record.ts";

const GRADER_MD = `# Grader

Grade the llm statements.

## Confirmer prompt

You examine one statement. Answer "yes" when an item does not obey it.
`;

const PARAGRAPH =
    "This grader runs headless with no tools. The prompt below holds each input file. Do not read or write a file. Reply with only the JSON object of `llm-grading.json`, with no other text.";

const record = (
    reply: string,
    model: string | null = "claude-opus-5-5",
): RunRecord => ({
    platform: "claude",
    model,
    effort: "unknown",
    steps: [],
    subagents: [],
    lastMessage: reply,
    tokens: { input: 0, output: 0, cacheRead: 0, cacheWrite: 0 },
    costUsd: 0.1,
    outcome: "completed",
});

const yes = (id: string) => ({
    id,
    checklist: [{ item: `${id} part`, answer: "yes", quote: "fine" }],
});
const no = (id: string) => ({
    id,
    checklist: [
        { item: `${id} part 1`, answer: "yes", quote: "fine" },
        {
            item: `${id} part 2`,
            answer: "no",
            quote: "the bad quote",
            reason: "SECRET REASON",
        },
    ],
});

let root = "";
let runDir = "";
let calls: PromptRequest[] = [];
let merged = 0;

// A fake adapter that answers each one-prompt call with the next reply.
function contextWith(replies: (string | RunRecord)[]): RunContext {
    const adapter = {
        platform: "claude",
        async onePrompt(request: PromptRequest) {
            calls.push(request);
            const next = replies.shift() ?? "";
            return typeof next === "string" ? record(next) : next;
        },
    } as unknown as Adapter;
    return {
        adapter,
        values: { model: "opus", effort: "high" },
        timeoutSeconds: 60,
    };
}

function grading(mode: "confirmers" | "direct" = "confirmers"): Grading {
    return {
        graderFile: join(root, "grader.md"),
        inputs: (dir) => [
            join(dir, "../../eval_metadata.json"),
            join(dir, "transcript.md"),
            ...(mode === "direct" ? [] : [join(dir, "script-grading.json")]),
        ],
        mode:
            mode === "direct"
                ? { kind: "direct" }
                : {
                      kind: "confirmers",
                      script: (dir) =>
                          writeFileSync(
                              join(dir, "script-grading.json"),
                              JSON.stringify({
                                  status: "graded",
                                  script: [],
                                  llm: [
                                      { id: "V5", text: "Statement five." },
                                      { id: "V6", text: "Statement six." },
                                  ],
                              }),
                          ),
                      merge: () => {
                          merged++;
                      },
                  },
    };
}

const read = (name: string) => readFileSync(join(runDir, name), "utf8");

beforeEach(() => {
    root = mkdtempSync(join(tmpdir(), "grading-"));
    runDir = join(root, "eval-a", "with_skill", "run-1");
    mkdirSync(runDir, { recursive: true });
    writeFileSync(join(root, "grader.md"), GRADER_MD);
    writeFileSync(join(root, "eval-a", "eval_metadata.json"), "{}");
    writeFileSync(join(runDir, "transcript.md"), "TEXT:\nDone.\n");
    writeFileSync(
        join(runDir, "run-record.json"),
        JSON.stringify(record("Done.", "claude-opus-5-5")),
    );
    calls = [];
    merged = 0;
});
afterEach(() => rmSync(root, { recursive: true, force: true }));

describe("gradeRun", () => {
    it("builds the prompt of the grader from grader.md, the paragraph, and each input file", async () => {
        await gradeRun(
            contextWith([JSON.stringify({ expectations: [] })]),
            grading("direct"),
            runDir,
            "a/with_skill",
        );
        expect(calls[0]?.prompt).toBe(
            `${GRADER_MD}\n\n${PARAGRAPH.replace("llm-grading.json", "grading.json")}\n\n# File: ../../eval_metadata.json\n\n{}\n\n# File: transcript.md\n\nTEXT:\nDone.\n`,
        );
    });

    it("runs the script step before it reads the input files", async () => {
        await gradeRun(
            contextWith([JSON.stringify({ statements: [yes("V5")] })]),
            grading(),
            runDir,
            "a/with_skill",
        );
        expect(calls[0]?.prompt).toContain(
            `${GRADER_MD}\n\n${PARAGRAPH}\n\n# File: ../../eval_metadata.json`,
        );
        expect(calls[0]?.prompt).toContain(
            '# File: script-grading.json\n\n{"status":"graded"',
        );
    });

    it("writes NOT_GRADED and starts no grader when the script step refuses the run", async () => {
        const refused: Grading = {
            ...grading(),
            mode: {
                kind: "confirmers",
                script: (dir) =>
                    writeFileSync(
                        join(dir, "script-grading.json"),
                        JSON.stringify({ status: "COPY_CHANGED" }),
                    ),
                merge: () => {
                    merged++;
                },
            },
        };
        const lines = await gradeRun(
            contextWith([]),
            refused,
            runDir,
            "a/with_skill",
        );
        const reason = "The script step gave the status COPY_CHANGED.";
        expect(calls).toHaveLength(0);
        expect(merged).toBe(0);
        expect(read("NOT_GRADED")).toBe(`${reason}\n`);
        expect(lines).toEqual([`a/with_skill: NOT GRADED: ${reason}`]);
    });

    it("starts the grader with the model of run-record.json and the requested effort", async () => {
        await gradeRun(
            contextWith([JSON.stringify({ statements: [] })]),
            grading(),
            runDir,
            "a/with_skill",
        );
        expect(calls[0]).toMatchObject({
            model: "claude-opus-5-5",
            effort: "high",
        });
    });

    it("writes llm-grading.json from a valid reply and then merges", async () => {
        const reply = { statements: [yes("V5"), yes("V6")] };
        const lines = await gradeRun(
            contextWith([JSON.stringify(reply)]),
            grading(),
            runDir,
            "a/with_skill",
        );
        expect(JSON.parse(read("llm-grading.json"))).toEqual(reply);
        expect(merged).toBe(1);
        expect(lines).toEqual(["a/with_skill: graded"]);
    });

    it("keeps the prompt, the stream folder, and the run record of the grader", async () => {
        await gradeRun(
            contextWith([JSON.stringify({ statements: [] })]),
            grading(),
            runDir,
            "a/with_skill",
        );
        const folder = join(runDir, "grading", "grader");
        expect(calls[0]?.rawDir).toBe(join(folder, "raw"));
        expect(readFileSync(join(folder, "prompt.md"), "utf8")).toBe(
            calls[0]?.prompt,
        );
        expect(
            JSON.parse(readFileSync(join(folder, "run-record.json"), "utf8"))
                .costUsd,
        ).toBe(0.1);
    });

    it("starts the grader 1 more time after a reply that is not valid JSON", async () => {
        const reply = { statements: [yes("V5")] };
        await gradeRun(
            contextWith(["I graded it.", JSON.stringify(reply)]),
            grading(),
            runDir,
            "a/with_skill",
        );
        expect(calls).toHaveLength(2);
        expect(JSON.parse(read("llm-grading.json"))).toEqual(reply);
        expect(existsSync(join(runDir, "grading", "grader-retry"))).toBe(true);
    });

    it("accepts a reply in one JSON code fence", async () => {
        const reply = { statements: [yes("V5")] };
        await gradeRun(
            contextWith([`\`\`\`json\n${JSON.stringify(reply)}\n\`\`\``]),
            grading(),
            runDir,
            "a/with_skill",
        );
        expect(calls).toHaveLength(1);
        expect(JSON.parse(read("llm-grading.json"))).toEqual(reply);
    });

    it("marks the run not graded after a second bad reply", async () => {
        const lines = await gradeRun(
            contextWith(["no JSON", "{bad"]),
            grading(),
            runDir,
            "a/with_skill",
        );
        expect(calls).toHaveLength(2);
        expect(read("NOT_GRADED")).toContain("not valid JSON");
        expect(existsSync(join(runDir, "llm-grading.json"))).toBe(false);
        expect(merged).toBe(0);
        expect(lines[0]).toMatch(/^a\/with_skill: NOT GRADED: /);
    });

    it("starts no Confirmer for a statement with grader advisory", async () => {
        const advisory: Grading = {
            ...grading(),
            mode: {
                kind: "confirmers",
                script: (dir) =>
                    writeFileSync(
                        join(dir, "script-grading.json"),
                        JSON.stringify({
                            status: "graded",
                            script: [],
                            llm: [
                                {
                                    id: "A1",
                                    text: "Advice.",
                                    grader: "advisory",
                                },
                            ],
                        }),
                    ),
                merge: () => {
                    merged++;
                },
            },
        };
        await gradeRun(
            contextWith([JSON.stringify({ statements: [no("A1")] })]),
            advisory,
            runDir,
            "a/with_skill",
        );
        expect(calls).toHaveLength(1);
        expect(JSON.parse(read("confirmers.json"))).toEqual({});
        expect(merged).toBe(1);
    });

    it("starts 2 Confirmers for each statement with a no, and none for a yes", async () => {
        const reply = { statements: [yes("V5"), no("V6")] };
        await gradeRun(
            contextWith([
                JSON.stringify(reply),
                JSON.stringify({ agrees: true, reason: "It is bad." }),
                JSON.stringify({ agrees: false, reason: "It is fine." }),
            ]),
            grading(),
            runDir,
            "a/with_skill",
        );
        expect(calls).toHaveLength(3);
        expect(JSON.parse(read("confirmers.json"))).toEqual({
            V6: [
                { agrees: true, reason: "It is bad." },
                { agrees: false, reason: "It is fine." },
            ],
        });
        expect(
            existsSync(
                join(runDir, "grading", "confirmer-V6-2", "run-record.json"),
            ),
        ).toBe(true);
        expect(merged).toBe(1);
    });

    it("gives a Confirmer the Confirmer prompt, the statement, the quote, and the files, but not the reason", async () => {
        await gradeRun(
            contextWith([
                JSON.stringify({ statements: [no("V6")] }),
                JSON.stringify({ agrees: true, reason: "r" }),
                JSON.stringify({ agrees: true, reason: "r" }),
            ]),
            grading(),
            runDir,
            "a/with_skill",
        );
        const prompt = calls[1]?.prompt ?? "";
        expect(
            prompt.startsWith(
                "## Confirmer prompt\n\nYou examine one statement.",
            ),
        ).toBe(true);
        expect(prompt).toContain("Statement V6: Statement six.");
        expect(prompt).toContain('- V6 part 2: "the bad quote"');
        expect(prompt).not.toContain("V6 part 1");
        expect(prompt).toContain("# File: transcript.md\n\nTEXT:\nDone.\n");
        expect(prompt).not.toContain("SECRET REASON");
        expect(prompt).not.toContain("# Grader");
    });

    it("tells a Confirmer that agrees true means that the run does not obey the statement", async () => {
        await gradeRun(
            contextWith([
                JSON.stringify({ statements: [no("V6")] }),
                JSON.stringify({ agrees: true, reason: "r" }),
                JSON.stringify({ agrees: true, reason: "r" }),
            ]),
            grading(),
            runDir,
            "a/with_skill",
        );
        const prompt = calls[1]?.prompt ?? "";
        expect(prompt).toContain(
            'Reply with only this JSON object, with no other text: {"agrees": <true when the run does not obey the statement for 1 or more of these items, else false>, "reason": "<one sentence for each item>"}. Write true when you agree with the "no" of the grader. Write false only when the run obeys the statement for each of these items.',
        );
        expect(prompt).not.toContain('true when you answer "yes"');
    });

    it("writes 1 warning line when the model of the grader differs from run-record.json", async () => {
        const lines = await gradeRun(
            contextWith([
                record(JSON.stringify({ statements: [] }), "claude-other-1"),
            ]),
            grading(),
            runDir,
            "a/with_skill",
        );
        const warning =
            "WARNING a/with_skill, grader: the model is claude-other-1, not claude-opus-5-5 of the graded run";
        expect(read("model-warnings.txt")).toBe(`${warning}\n`);
        expect(lines).toContain(warning);
        expect(merged).toBe(1);
    });

    it("starts no grader for a run with LIMIT_HIT or INCOMPLETE", async () => {
        for (const file of ["LIMIT_HIT", "INCOMPLETE"]) {
            writeFileSync(join(runDir, file), "");
            await gradeRun(contextWith([]), grading(), runDir, "a/with_skill");
            rmSync(join(runDir, file));
        }
        expect(calls).toHaveLength(0);
        expect(existsSync(join(runDir, "script-grading.json"))).toBe(false);
    });

    it("writes grading.json from the reply in the direct mode, with no Confirmer", async () => {
        const reply = {
            expectations: [{ text: "S1", passed: false, evidence: "e" }],
        };
        await gradeRun(
            contextWith([JSON.stringify(reply)]),
            grading("direct"),
            runDir,
            "a/with_skill",
        );
        expect(calls).toHaveLength(1);
        expect(JSON.parse(read("grading.json"))).toEqual(reply);
        expect(existsSync(join(runDir, "confirmers.json"))).toBe(false);
    });

    it("retries a direct reply with no expectations list, then marks the run not graded", async () => {
        const lines = await gradeRun(
            contextWith([
                JSON.stringify({ statements: [] }),
                JSON.stringify({ expectations: "none" }),
            ]),
            grading("direct"),
            runDir,
            "a/with_skill",
        );
        expect(calls).toHaveLength(2);
        expect(read("NOT_GRADED")).toContain("not valid JSON");
        expect(existsSync(join(runDir, "grading.json"))).toBe(false);
        expect(lines[0]).toMatch(/^a\/with_skill: NOT GRADED: /);
    });
});
