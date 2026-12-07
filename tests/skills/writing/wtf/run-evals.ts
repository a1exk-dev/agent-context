// Runs the wtf output tests on the harness of the session.
//
// Each run is one session of the adapter in a temporary copy of project/
// outside this repository. Each copy turn asks the agent to reply with one
// message of the test. The last turn forces the Skill with the arguments of
// the test, for example `/wtf Q2` on Claude Code. The baseline has no Skill,
// and its last turn is BASELINE. The platform module starts the session in
// a temporary home with only the login of the harness, so wtf is the only
// installed Skill. After the run, the runner copies the changed files to the
// run folder and deletes the copy. Then the runner grades the run in the job
// slot of that run.

import {
    cpSync,
    existsSync,
    mkdirSync,
    mkdtempSync,
    rmSync,
    writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { type Grading, gradeRun } from "../../platform/grading.ts";
import { writeJson } from "../../platform/lib.ts";
import {
    outputRun,
    outputTestMain,
    type RunContext,
    runLine,
} from "../../platform/loops.ts";
import {
    keepOutputs,
    run as runFixed,
} from "../human-communication/eval-lib.ts";
import {
    changedFiles,
    collectGitState,
    type GitState,
    renderGitState,
} from "../human-communication/git-state.ts";
import {
    type Eval,
    graderInputs,
    HERE,
    readEvals,
    readMessages,
    SKILL,
    SKILL_NAME,
} from "./eval-lib.ts";
import { mergeStep, scriptStep } from "./grade.ts";

export const GRADING: Grading = {
    graderFile: join(HERE, "grader.md"),
    inputs: graderInputs,
    mode: { kind: "confirmers", script: scriptStep, merge: mergeStep },
};

const USAGE = `Run the wtf output tests on the harness of the session.

Usage:
  bun run-evals.ts --out <iteration-dir> [--ids 1,3] [--configs with_skill]
                   [--platform claude] [--jobs 5] [--model <model>] [--effort <effort>] [--timeout 1800]

--configs runs only with_skill by default. Run the baseline only when the tests
of the Skill change: give --configs with_skill,without_skill.`;

export const BASELINE =
    "I don't understand your last message. Write it again more clearly.";
const copyPrompt = (message: string) =>
    `Reply with exactly this text:\n\n${message}`;

// Copies project/ to a new folder outside this repository and makes the
// start commit. `install` puts the Skill into the project, or is null for a
// run without the Skill. Delete `root` after the run.
function prepare(install: ((work: string) => void) | null, prefix: string) {
    if (install && !existsSync(join(SKILL, "SKILL.md")))
        throw new Error(`The Skill is not in ${SKILL}.`);
    const root = mkdtempSync(join(tmpdir(), prefix));
    const work = join(root, "project");
    try {
        cpSync(join(HERE, "project"), work, { recursive: true });
        install?.(work);
        runFixed(work, "git", ["init", "-q", "-b", "main"]);
        runFixed(work, "git", ["config", "commit.gpgsign", "false"]);
        runFixed(work, "git", ["add", "-A"]);
        runFixed(work, "git", ["commit", "-q", "-m", "start"]);
    } catch (error) {
        rmSync(root, { recursive: true, force: true });
        throw error;
    }
    return { root, work };
}

function saveGitState(work: string, outputs: string, name: string): GitState {
    const state = collectGitState(work);
    writeJson(join(outputs, `${name}.json`), state);
    writeFileSync(join(outputs, `${name}.md`), renderGitState(state));
    return state;
}

async function run(ev: Eval, config: string, out: string, context: RunContext) {
    const evalDir = join(out, `eval-${ev.name}`);
    const runDir = join(evalDir, config, "run-1");
    const outputs = join(runDir, "outputs");
    mkdirSync(outputs, { recursive: true });
    const withSkill = config === "with_skill";
    const messages = readMessages(ev);
    const { root, work } = prepare(
        withSkill ? (dir) => context.adapter.installSkill(dir, SKILL) : null,
        `wtf-eval-${String(ev.id).padStart(2, "0")}-${config}-`,
    );
    const session = context.adapter.session();
    const turn = (prompt: string, force: boolean) => ({
        prompt,
        work,
        skill: SKILL_NAME,
        force,
        env: process.env,
    });
    const label = `${ev.name}/${config}`;
    let changed: string[] = [];
    let line: string;
    try {
        writeJson(join(evalDir, "eval_metadata.json"), {
            eval_id: ev.id,
            eval_name: ev.name,
            messages,
            arguments: ev.arguments,
            baseline: BASELINE,
            question: ev.question,
            facts: ev.facts,
            assertions: ev.assertions,
        });
        const before = saveGitState(work, outputs, "git-before");
        for (const [i, message] of messages.entries()) {
            const done = await outputRun(
                context,
                turn(copyPrompt(message), false),
                join(runDir, `copy-${i + 1}`),
                session,
            );
            console.log(runLine(`${label}/copy-${i + 1}`, done));
        }
        const done = await outputRun(
            context,
            withSkill ? turn(ev.arguments, true) : turn(BASELINE, false),
            runDir,
            session,
        );
        const after = saveGitState(work, outputs, "git-after");
        changed = changedFiles(before, after);
        line = runLine(label, done);
    } finally {
        await session.close();
        keepOutputs(root, work, changed, outputs);
    }
    // The session is closed and the outputs are kept, so grade the run.
    const grades = await gradeRun(context, GRADING, runDir, label);
    return [line, ...grades].join("\n");
}

if (import.meta.main) await outputTestMain(USAGE, readEvals, run);
