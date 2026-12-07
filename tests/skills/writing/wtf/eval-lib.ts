// The tests of evals.json for the wtf output tests, and their messages.

import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { readEvalsIn } from "../../platform/loops.ts";
import type { Statement } from "../human-communication/eval-lib.ts";

export const HERE = dirname(fileURLToPath(import.meta.url));
export const SKILL = join(HERE, "../../../../skills/writing/wtf");
export const SKILL_NAME = "wtf";

// `messages` are the paths of the messages that the copy turns put in the
// session, in sequence. `arguments` is the text after the call of the Skill
// in the last turn of a run with the Skill, for example `Q2` in `/wtf Q2`.
// `question` is the question that the message asks the Operator, or null.
// The grader reads `question` and `facts` from eval_metadata.json.
export type Eval = {
    id: number;
    name: string;
    messages: string[];
    arguments: string;
    question: string | null;
    facts: string[];
    assertions: Statement[];
};

// Reads the tests with the given ids, or all tests with no ids. Each test
// gets the common statements first.
export const readEvals = (ids: string): Eval[] => readEvalsIn<Eval>(HERE, ids);

// The text of each message of the test, in sequence.
export const readMessages = (ev: Eval): string[] =>
    ev.messages.map((path) => readFileSync(join(HERE, path), "utf8"));

// The input files of the grader of the run in `runDir`: the files of the
// "Inputs" section of grader.md, in the same sequence. The run has one copy
// turn for each message of eval_metadata.json.
export function graderInputs(runDir: string): string[] {
    const metadata = join(runDir, "../../eval_metadata.json");
    const { messages } = JSON.parse(readFileSync(metadata, "utf8")) as {
        messages: string[];
    };
    return [
        "../../eval_metadata.json",
        "script-grading.json",
        "transcript.md",
        "outputs/report.md",
        ...messages.map((_, i) => `copy-${i + 1}/transcript.md`),
    ].map((path) => join(runDir, path));
}
