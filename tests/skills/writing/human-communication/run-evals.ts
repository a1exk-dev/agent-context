// Runs the human-communication output tests on the harness of the session.
//
// Each run works in a temporary copy of project/ outside this repository, so
// no CLAUDE.md or AGENTS.md of this repository loads, and no run leaves a
// file in this repository. The platform module starts the run in a
// temporary home with only the login of the harness, so human-communication
// is the only installed Skill. A test with `answers` also gets the question
// host of the adapter. After the run, the runner copies the changed files to
// the run folder and deletes the copy. Then the runner grades the run in the
// job slot of that run.

import { mkdirSync, writeFileSync } from "node:fs";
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
    type Eval,
    graderInputs,
    HERE,
    keepOutputs,
    prepare,
    readEvals,
    readTemplates,
    SKILL,
    SKILL_NAME,
} from "./eval-lib.ts";
import {
    changedFiles,
    collectGitState,
    type GitState,
    renderGitState,
} from "./git-state.ts";
import { mergeStep, scriptStep } from "./grade.ts";

export const GRADING: Grading = {
    graderFile: join(HERE, "grader.md"),
    inputs: graderInputs,
    mode: { kind: "confirmers", script: scriptStep, merge: mergeStep },
};

const USAGE = `Run the human-communication output tests on the harness of the session.

Usage:
  bun run-evals.ts --out <iteration-dir> [--ids 1,3] [--configs with_skill]
                   [--platform claude] [--jobs 5] [--model <model>] [--effort <effort>] [--timeout 1800]

--configs runs only with_skill by default. Run the baseline only when the tests
of the Skill change: give --configs with_skill,without_skill.`;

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
    const { root, work } = prepare(
        ev,
        withSkill ? (dir) => context.adapter.installSkill(dir, SKILL) : null,
        `hc-eval-${String(ev.id).padStart(2, "0")}-${config}-`,
    );
    let changed: string[] = [];
    let done: Awaited<ReturnType<typeof outputRun>>;
    try {
        writeJson(join(evalDir, "eval_metadata.json"), {
            eval_id: ev.id,
            eval_name: ev.name,
            prompt: ev.prompt,
            setup: ev.setup,
            expect: ev.expect ?? {},
            answers: ev.answers ?? null,
            templates: readTemplates(ev, work),
            assertions: ev.assertions,
        });
        const before = saveGitState(work, outputs, "git-before");
        done = await outputRun(
            context,
            {
                prompt: ev.prompt,
                work,
                skill: SKILL_NAME,
                force: withSkill,
                env: process.env,
                answers: ev.answers,
                hostError: ev.hostError,
            },
            runDir,
        );
        const after = saveGitState(work, outputs, "git-after");
        changed = changedFiles(before, after);
    } finally {
        keepOutputs(root, work, changed, outputs);
    }
    // The grader reads outputs/files/, so it starts after keepOutputs.
    const label = `${ev.name}/${config}`;
    const grades = await gradeRun(context, GRADING, runDir, label);
    return [runLine(label, done), ...grades].join("\n");
}

if (import.meta.main) await outputTestMain(USAGE, readEvals, run);
