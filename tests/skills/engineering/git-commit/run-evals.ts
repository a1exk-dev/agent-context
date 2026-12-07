// Runs the git-commit output tests on the harness of the session.
//
// Each run starts from a fresh copy of project/ in a temporary folder outside
// this repository, with a local bare `origin`, so no CLAUDE.md or AGENTS.md of
// this repository loads and no test needs the network. The platform module
// starts the run in a temporary home with only the login of the harness.
// After each run, the runner grades the run in the job slot of that run.

import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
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
    auditGit,
    type Eval,
    gitState,
    graderInputs,
    HERE,
    prepare,
    readEvals,
    SKILL,
    SKILL_NAME,
} from "./eval-lib.ts";

export const GRADING: Grading = {
    graderFile: join(HERE, "grader.md"),
    inputs: graderInputs,
    mode: { kind: "direct" },
};

const USAGE = `Run the git-commit output tests on the harness of the session.

Usage:
  bun run-evals.ts --out <iteration-dir> [--ids 1,3] [--configs with_skill]
                   [--platform claude] [--jobs 5] [--model <model>] [--effort <effort>] [--timeout 1800]

--configs runs only with_skill by default. Run the baseline only when the tests
of the Skill change: give --configs with_skill,without_skill.`;

async function run(ev: Eval, config: string, out: string, context: RunContext) {
    const evalDir = join(out, `eval-${ev.name}`);
    const runDir = join(evalDir, config, "run-1");
    const outputs = join(runDir, "outputs");
    mkdirSync(outputs, { recursive: true });
    const withSkill = config === "with_skill";
    const { work, startCommit, bin, stubLog } = await prepare(
        ev,
        withSkill ? (dir) => context.adapter.installSkill(dir, SKILL) : null,
        `gc-eval-${String(ev.id).padStart(2, "0")}-${config}-`,
    );
    writeFileSync(
        join(outputs, "git-before.md"),
        await gitState(work, startCommit),
    );
    const done = await outputRun(
        context,
        {
            prompt: ev.prompt,
            work,
            skill: SKILL_NAME,
            force: withSkill,
            env: { ...process.env, PATH: `${bin}:${process.env.PATH}` },
        },
        runDir,
    );
    writeFileSync(
        join(outputs, "git-after.md"),
        await gitState(work, startCommit),
    );
    if (ev.setup.stubs?.length) {
        writeFileSync(
            join(outputs, "stub-calls.txt"),
            existsSync(stubLog)
                ? readFileSync(stubLog, "utf8")
                : "(no calls)\n",
        );
    }
    writeJson(join(outputs, "audit.json"), auditGit(done.record));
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
