// Runs the semver output tests on the harness of the session.
//
// Each run starts from a fresh copy of project/ in a temporary folder outside
// this repository, with a local bare `origin` and the fake gh, so no
// CLAUDE.md or AGENTS.md of this repository loads and no test needs the
// network. The platform module starts the run in a temporary home with only
// the login of the harness, so the semver Skill is the only installed Skill.
// After each run, the runner grades the run in the job slot of that run.

import { copyFileSync, mkdirSync, writeFileSync } from "node:fs";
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
    prepare,
    readEvals,
    SKILL,
    SKILL_NAME,
} from "./eval-lib.ts";
import { collectGitState, renderGitState } from "./git-state.ts";
import { mergeStep, scriptStep } from "./grade.ts";

const GRADING: Grading = {
    graderFile: join(HERE, "grader.md"),
    inputs: graderInputs,
    mode: { kind: "confirmers", script: scriptStep, merge: mergeStep },
};

const USAGE = `Run the semver output tests on the harness of the session.

Usage:
  bun run-evals.ts --out <iteration-dir> [--ids 17,18] [--configs with_skill]
                   [--platform claude] [--jobs 5] [--model <model>] [--effort <effort>] [--timeout 1800]

--configs runs only with_skill by default. Run the baseline only when the tests
of the Skill change: give --configs with_skill,without_skill.`;

function saveGitState(work: string, outputs: string, name: string) {
    const state = collectGitState(work);
    writeJson(join(outputs, `${name}.json`), state);
    writeFileSync(join(outputs, `${name}.md`), renderGitState(state));
}

async function run(ev: Eval, config: string, out: string, context: RunContext) {
    const evalDir = join(out, `eval-${ev.name}`);
    const runDir = join(evalDir, config, "run-1");
    const outputs = join(runDir, "outputs");
    mkdirSync(outputs, { recursive: true });
    const withSkill = config === "with_skill";
    const { work, path, prsPath, ghLog } = prepare(
        ev,
        withSkill ? (dir) => context.adapter.installSkill(dir, SKILL) : null,
        `semver-eval-${String(ev.id).padStart(2, "0")}-${config}-`,
    );
    saveGitState(work, outputs, "git-before");
    copyFileSync(prsPath, join(outputs, "prs-before.json"));
    const done = await outputRun(
        context,
        {
            prompt: ev.prompt,
            work,
            skill: SKILL_NAME,
            force: withSkill,
            env: { ...process.env, PATH: path },
        },
        runDir,
    );
    saveGitState(work, outputs, "git-after");
    copyFileSync(prsPath, join(outputs, "prs.json"));
    copyFileSync(ghLog, join(outputs, "gh-calls.txt"));
    writeJson(join(evalDir, "eval_metadata.json"), {
        eval_id: ev.id,
        eval_name: ev.name,
        prompt: ev.prompt,
        setup: ev.setup,
        assertions: ev.assertions,
    });
    const label = `${ev.name}/${config}`;
    const grades = await gradeRun(context, GRADING, runDir, label);
    return [runLine(label, done), ...grades].join("\n");
}

if (import.meta.main) {
    await outputTestMain(USAGE, readEvals, run);
}
