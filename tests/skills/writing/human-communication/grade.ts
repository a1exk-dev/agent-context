// Grade script of the human-communication output tests. It grades one saved
// run folder in 2 steps. The runner calls the 2 steps around the headless
// grader, and the command line runs them again for a saved run folder.
//
// 1. `script`: stops on LIMIT_HIT, grades the script statements with the
//    checks of assertions.ts and the run record, lists each question tool
//    check of a Codex run as not applicable, and writes script-grading.json
//    with the list of the llm statements for the grader.
// 2. `merge`: reads llm-grading.json of the grader and confirmers.json of
//    the Confirmers, and writes grading.json.

import { existsSync, readdirSync, readFileSync } from "node:fs";
import { join, relative, resolve } from "node:path";
import { writeJson } from "../../platform/lib.ts";
import type { RunRecord } from "../../platform/run-record.ts";
import { checks, type Run, type Verdict } from "./assertions.ts";
import type { Expect, Statement } from "./eval-lib.ts";
import { questionCalls } from "./human-text.ts";

const USAGE = `Grade one run of the human-communication output tests.

Usage:
  bun grade.ts script <run-dir>   grade the script statements, write script-grading.json
  bun grade.ts merge <run-dir>    merge llm-grading.json and confirmers.json into grading.json

<run-dir> is <iteration>/eval-<name>/<configuration>/run-1.
Exit code: 0 when the step wrote its file, 1 when the run has LIMIT_HIT and
needs a new run, 2 when the step could not run.`;

export class GradeError extends Error {}

type NotApplicable = { id: string; text: string; reason: string };

type ScriptGrading =
    | { status: "LIMIT_HIT" }
    | {
          status: "graded";
          script: ({ id: string; text: string } & Verdict)[];
          llm: { id: string; text: string; grader: string; list: null }[];
          not_applicable?: NotApplicable[];
      };

// The checks that need a question tool call. `codex exec` has no question
// tool, so these checks are not applicable to a run on Codex.
const QUESTION_TOOL_CHECKS = new Set([
    "questionCalls",
    "questionMatches",
    "toolLimits",
]);

type ChecklistItem = { item: string; answer: "yes" | "no"; quote: string };
type LlmGrading = { statements: { id: string; checklist: ChecklistItem[] }[] };
type Confirmers = Record<string, { agrees: boolean; reason?: string }[]>;

function readJson<T>(path: string): T {
    try {
        return JSON.parse(readFileSync(path, "utf8")) as T;
    } catch (error) {
        throw new GradeError(`Cannot read ${path}: ${error}`);
    }
}

// The text of each file in outputs/files/, by its path in the project.
function readFiles(folder: string): Record<string, string> {
    if (!existsSync(folder)) return {};
    return Object.fromEntries(
        readdirSync(folder, { recursive: true, withFileTypes: true })
            .filter((entry) => entry.isFile())
            .map((entry) => {
                const path = join(entry.parentPath, entry.name);
                return [relative(folder, path), readFileSync(path, "utf8")];
            }),
    );
}

function readRun(
    runDir: string,
    expect: Expect,
    templates: Record<string, string>,
): Run {
    const outputs = join(runDir, "outputs");
    const record = readJson<RunRecord>(join(runDir, "run-record.json"));
    return {
        record,
        questions: questionCalls(record),
        files: readFiles(join(outputs, "files")),
        before: readJson(join(outputs, "git-before.json")),
        after: readJson(join(outputs, "git-after.json")),
        expect,
        templates,
    };
}

export function scriptStep(runDir: string): number {
    if (existsSync(join(runDir, "LIMIT_HIT"))) {
        writeJson(join(runDir, "script-grading.json"), { status: "LIMIT_HIT" });
        console.error(
            `${runDir} has LIMIT_HIT. Do not grade it. Run it again.`,
        );
        return 1;
    }
    const { assertions, expect, templates } = readJson<{
        assertions: Statement[];
        expect?: Expect;
        templates?: Record<string, string>;
    }>(join(runDir, "../../eval_metadata.json"));
    const run = readRun(runDir, expect ?? {}, templates ?? {});
    const script: ({ id: string; text: string } & Verdict)[] = [];
    const llm: { id: string; text: string; grader: string; list: null }[] = [];
    const notApplicable: NotApplicable[] = [];
    for (const { id, text, grader, check, args } of assertions) {
        if (
            run.record.platform === "codex" &&
            QUESTION_TOOL_CHECKS.has(check ?? "")
        ) {
            notApplicable.push({
                id,
                text,
                reason: "codex exec has no question tool.",
            });
            continue;
        }
        if (grader === "llm") {
            llm.push({ id, text, grader, list: null });
            continue;
        }
        const fn = checks[check ?? ""];
        if (!fn)
            throw new GradeError(`No script check "${check}" for [${id}].`);
        script.push({ id, text, ...fn(run, args ?? {}) });
    }
    const grading: ScriptGrading = {
        status: "graded",
        script,
        llm,
        ...(notApplicable.length ? { not_applicable: notApplicable } : {}),
    };
    writeJson(join(runDir, "script-grading.json"), grading);
    return 0;
}

// The grader passes a statement when it answers yes for each checklist
// item. A failed statement fails only when at least 1 of its 2 confirmers
// agrees.
function llmVerdict(
    id: string,
    llm: LlmGrading,
    confirmers: Confirmers,
): Verdict {
    const answer = llm.statements.find((item) => item.id === id);
    if (!answer || answer.checklist.length === 0)
        throw new GradeError(`llm-grading.json has no checklist for [${id}].`);
    const no = answer.checklist.filter((item) => item.answer !== "yes");
    const total = answer.checklist.length;
    if (no.length === 0)
        return { passed: true, evidence: `yes: ${total} of ${total} items` };
    const votes = confirmers[id] ?? [];
    if (votes.length < 2)
        throw new GradeError(
            `confirmers.json has ${votes.length} answers for the failed statement [${id}]. Start 2 confirmers.`,
        );
    const agree = votes.filter((vote) => vote.agrees).length;
    const evidence = no
        .map((item) => `no: ${item.item} "${item.quote}"`)
        .join("\n");
    return {
        passed: agree === 0,
        evidence: `${evidence}\n${agree} of ${votes.length} confirmers agree.`,
    };
}

export function mergeStep(runDir: string): void {
    const grading = readJson<ScriptGrading>(
        join(runDir, "script-grading.json"),
    );
    if (grading.status !== "graded")
        throw new GradeError(`The run has ${grading.status}. Run it again.`);
    const llm =
        grading.llm.length === 0
            ? { statements: [] }
            : readJson<LlmGrading>(join(runDir, "llm-grading.json"));
    const confirmersPath = join(runDir, "confirmers.json");
    const confirmers: Confirmers = existsSync(confirmersPath)
        ? readJson<Confirmers>(confirmersPath)
        : {};
    const expectations = [
        ...grading.script.map((item) => ({ ...item, grader: "script" })),
        ...grading.llm.map(({ id, text, grader }) => ({
            id,
            text,
            grader,
            ...llmVerdict(id, llm, confirmers),
        })),
    ];
    const passed = expectations.filter((item) => item.passed);
    const failed = expectations.filter((item) => !item.passed);
    writeJson(join(runDir, "grading.json"), {
        expectations,
        passed: passed.map((item) => item.id),
        failed: failed.map((item) => item.id),
        ...(grading.not_applicable
            ? { not_applicable: grading.not_applicable }
            : {}),
        summary: {
            passed: passed.length,
            failed: failed.length,
            total: expectations.length,
            pass_rate: expectations.length
                ? passed.length / expectations.length
                : 0,
        },
    });
}

function main(argv: string[]): number {
    const [step = "", runDir, ...rest] = argv;
    if (step === "--help" || step === "-h") {
        console.log(USAGE);
        return 0;
    }
    try {
        if (!runDir || rest.length > 0 || !["script", "merge"].includes(step))
            throw new GradeError("Give the step and one run folder.");
        if (step === "script") return scriptStep(resolve(runDir));
        mergeStep(resolve(runDir));
        return 0;
    } catch (error) {
        if (!(error instanceof GradeError)) throw error;
        console.error(`${USAGE}\nerror: ${error.message}`);
        return 2;
    }
}

if (import.meta.main) process.exitCode = main(process.argv.slice(2));
