// The grading step of the output loop. After an output run, the runner
// grades the run in the job slot of that run: one headless grader with no
// tools, and 2 Confirmers for each `llm` statement with a "no". A statement
// with `grader` "advisory" gets no Confirmer, because the pass count leaves
// it out. A test set gives only its `Grading`: its grader.md, its input
// files, and its mode.

import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join, relative } from "node:path";
import { writeJson } from "./lib.ts";
import type { RunContext } from "./loops.ts";
import type { RunRecord } from "./run-record.ts";

// How a test set uses the reply of its grader.
// - `confirmers`: `script` writes script-grading.json with the `llm` list
//   before the grader. The reply is llm-grading.json. Each `llm` statement
//   with a "no" gets 2 Confirmers, and the replies give confirmers.json.
//   Then `merge` writes grading.json. `merge` throws when it cannot merge.
// - `direct`: the reply is grading.json, with an `expectations` list. No
//   script step, no Confirmer, and no merge.
export type GradingMode =
    | {
          kind: "confirmers";
          script: (runDir: string) => void;
          merge: (runDir: string) => void;
      }
    | { kind: "direct" };

export type Grading = {
    // The path of grader.md. Its section "## Confirmer prompt" is the start
    // of the prompt of each Confirmer.
    graderFile: string;
    // The paths of the input files of the grader of the run in `runDir`, in
    // the sequence of the prompt. These are the files of the "Inputs"
    // section of grader.md.
    inputs: (runDir: string) => string[];
    mode: GradingMode;
};

const paragraph = (file: string) =>
    `This grader runs headless with no tools. The prompt below holds each input file. Do not read or write a file. Reply with only the JSON object of \`${file}\`, with no other text.`;

const CONFIRMER_PARAGRAPH =
    'This Confirmer runs headless with no tools. The prompt below holds the statement, each item with a "no" and its quote, and each input file. Do not read or write a file. Reply with only this JSON object, with no other text: {"agrees": <true when you answer "yes" for 1 or more items, else false>, "reason": "<one sentence for each item>"}';

type Statement = { id: string; text: string; grader?: string };
type ChecklistItem = { item: string; answer: string; quote: string };
type LlmGrading = { statements: { id: string; checklist: ChecklistItem[] }[] };
type Vote = { agrees: boolean; reason: string };

class NotGraded extends Error {}

// The heading of an input file: its path from the run folder for a file of
// the eval folder, else its absolute path.
function heading(runDir: string, path: string): string {
    const evalDir = dirname(dirname(runDir));
    return relative(evalDir, path).startsWith("..")
        ? path
        : relative(runDir, path);
}

function filesText(runDir: string, paths: string[]): string {
    return paths
        .map(
            (path) =>
                `# File: ${heading(runDir, path)}\n\n${readFileSync(path, "utf8")}`,
        )
        .join("\n\n");
}

// The section "## Confirmer prompt" of grader.md, up to the next section.
function confirmerPrompt(graderText: string): string {
    const start = graderText.indexOf("## Confirmer prompt");
    if (start < 0) throw new Error('grader.md has no "## Confirmer prompt"');
    const next = graderText.indexOf("\n## ", start + 1);
    return graderText.slice(start, next < 0 ? undefined : next).trimEnd();
}

// The JSON object of a reply, or null. A reply in one code fence counts.
function parseReply(reply: string): Record<string, unknown> | null {
    const fenced = /^\s*```(?:json)?\s*\n([\s\S]*?)\n\s*```\s*$/.exec(reply);
    try {
        const value: unknown = JSON.parse(fenced?.[1] ?? reply);
        return typeof value === "object" &&
            value !== null &&
            !Array.isArray(value)
            ? (value as Record<string, unknown>)
            : null;
    } catch {
        return null;
    }
}

// Grades the run in `runDir` and gives the lines for the Operator. A run
// with LIMIT_HIT or INCOMPLETE gets no grader. A run that the runner cannot
// grade gets a NOT_GRADED file with the reason. Each warning line about the
// model of a grader or a Confirmer goes to model-warnings.txt.
export async function gradeRun(
    context: RunContext,
    grading: Grading,
    runDir: string,
    label: string,
): Promise<string[]> {
    if (["LIMIT_HIT", "INCOMPLETE"].some((f) => existsSync(join(runDir, f))))
        return [];
    const { adapter } = context;
    if (!adapter.onePrompt)
        return [
            `${label}: no headless grader on ${adapter.platform} yet. Grade the run as grader.md tells.`,
        ];
    const graded = JSON.parse(
        readFileSync(join(runDir, "run-record.json"), "utf8"),
    ) as RunRecord;
    const model = graded.model ?? context.values.model;
    const effort =
        graded.effort === "unknown" ? context.values.effort : graded.effort;
    const onePrompt = adapter.onePrompt.bind(adapter);
    const warnings: string[] = [];

    // One call with 1 retry. Gives the first reply that `valid` accepts.
    async function ask(
        name: string,
        prompt: string,
        valid: (value: Record<string, unknown>) => boolean,
    ): Promise<Record<string, unknown>> {
        for (const folder of [name, `${name}-retry`]) {
            const dir = join(runDir, "grading", folder);
            mkdirSync(dir, { recursive: true });
            writeFileSync(join(dir, "prompt.md"), prompt);
            const record = await onePrompt({
                prompt,
                env: process.env,
                model,
                effort,
                timeoutSeconds: context.timeoutSeconds,
                rawDir: join(dir, "raw"),
            });
            writeJson(join(dir, "run-record.json"), record);
            const known = record.model !== null && graded.model !== null;
            if (known && record.model !== graded.model)
                warnings.push(
                    `WARNING ${label}, ${name}: the model is ${record.model}, not ${graded.model} of the graded run`,
                );
            const value = parseReply(record.lastMessage);
            if (value && valid(value)) return value;
        }
        throw new NotGraded(
            `The ${name} gave 2 replies that are not valid JSON of the expected form.`,
        );
    }

    let line = `${label}: graded`;
    try {
        const mode = grading.mode;
        // The script step writes script-grading.json, an input file. A
        // status other than "graded" refuses the run, for example
        // COPY_CHANGED of wtf.
        if (mode.kind === "confirmers") {
            mode.script(runDir);
            const { status } = JSON.parse(
                readFileSync(join(runDir, "script-grading.json"), "utf8"),
            ) as { status: string };
            if (status !== "graded")
                throw new NotGraded(
                    `The script step gave the status ${status}.`,
                );
        }
        const graderText = readFileSync(grading.graderFile, "utf8");
        const files = filesText(runDir, grading.inputs(runDir));
        if (mode.kind === "direct") {
            const reply = await ask(
                "grader",
                `${graderText}\n\n${paragraph("grading.json")}\n\n${files}`,
                (value) => Array.isArray(value.expectations),
            );
            writeJson(join(runDir, "grading.json"), reply);
        } else {
            await gradeWithConfirmers(mode, graderText, files);
        }
    } catch (error) {
        if (!(error instanceof NotGraded)) throw error;
        writeFileSync(join(runDir, "NOT_GRADED"), `${error.message}\n`);
        line = `${label}: NOT GRADED: ${error.message}`;
    }
    if (warnings.length > 0)
        writeFileSync(
            join(runDir, "model-warnings.txt"),
            `${warnings.join("\n")}\n`,
        );
    return [line, ...warnings];

    async function gradeWithConfirmers(
        mode: Extract<GradingMode, { kind: "confirmers" }>,
        graderText: string,
        files: string,
    ): Promise<void> {
        const { llm } = JSON.parse(
            readFileSync(join(runDir, "script-grading.json"), "utf8"),
        ) as { llm: Statement[] };
        const reply = (await ask(
            "grader",
            `${graderText}\n\n${paragraph("llm-grading.json")}\n\n${files}`,
            (value) =>
                Array.isArray(value.statements) &&
                value.statements.every((item: { checklist?: unknown }) =>
                    Array.isArray(item?.checklist),
                ),
        )) as LlmGrading;
        writeJson(join(runDir, "llm-grading.json"), reply);
        const start = confirmerPrompt(graderText);
        const confirmers: Record<string, Vote[]> = {};
        for (const statement of llm) {
            if (statement.grader === "advisory") continue;
            const checklist =
                reply.statements.find((item) => item.id === statement.id)
                    ?.checklist ?? [];
            const noItems = checklist.filter((item) => item.answer !== "yes");
            if (noItems.length === 0) continue;
            const items = noItems
                .map((item) => `- ${item.item}: "${item.quote}"`)
                .join("\n");
            const prompt = `${start}\n\n${CONFIRMER_PARAGRAPH}\n\nStatement ${statement.id}: ${statement.text}\n\nItems with "no", each with the quote of the grader:\n${items}\n\n${files}`;
            const votes: Vote[] = [];
            // The 2 Confirmers run one after the other in the job slot.
            for (const n of [1, 2]) {
                const vote = await ask(
                    `confirmer-${statement.id}-${n}`,
                    prompt,
                    (value) => typeof value.agrees === "boolean",
                );
                votes.push({
                    agrees: vote.agrees as boolean,
                    reason: String(vote.reason ?? ""),
                });
            }
            confirmers[statement.id] = votes;
        }
        writeJson(join(runDir, "confirmers.json"), confirmers);
        try {
            mode.merge(runDir);
        } catch (error) {
            throw new NotGraded(
                `The merge step failed: ${(error as Error).message}`,
            );
        }
    }
}
