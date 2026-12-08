// Runs the agent-instructions output tests on the harness of the session.
//
// Each run starts from a fresh copy of project/ in a temporary folder outside
// this repository, so no CLAUDE.md or AGENTS.md of this repository loads. The
// platform module starts the run in a temporary home with only the login of
// the harness. A run with the Skill forces the Skill and gets OUTPUT_TEST
// after the request. After each run, the runner grades the run in the job
// slot of that run.

import { readFileSync, writeFileSync } from "node:fs";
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
    collectChanges,
    collectRounds,
    collectTmp,
    type Eval,
    graderInputs,
    HERE,
    OUTPUT_TEST,
    prepare,
    readEvals,
    SKILL,
    SKILL_NAME,
    writeMetadata,
} from "./eval-lib.ts";
import { mergeStep, scriptStep } from "./grade.ts";

export const GRADING: Grading = {
    graderFile: join(HERE, "grader.md"),
    inputs: graderInputs,
    mode: { kind: "confirmers", script: scriptStep, merge: mergeStep },
};

const USAGE = `Run the agent-instructions output tests on the harness of the session.

Usage:
  bun run-evals.ts --out <iteration-dir> [--ids 1,3] [--configs with_skill]
                   [--platform claude] [--jobs 5] [--model <model>] [--effort <effort>] [--timeout 1800]

--configs runs only with_skill by default. Run the baseline only when the tests
of the Skill change: give --configs with_skill,without_skill.`;

async function run(ev: Eval, config: string, out: string, context: RunContext) {
    const evalDir = join(out, `eval-${ev.name}`);
    const runDir = join(evalDir, config, "run-1");
    const withSkill = config === "with_skill";
    const { work, startCommit, tmp } = await prepare(
        ev,
        withSkill ? (dir) => context.adapter.installSkill(dir, SKILL) : null,
        `ai-eval-${String(ev.id).padStart(2, "0")}-${config}-`,
    );
    const done = await outputRun(
        context,
        {
            prompt: withSkill ? `${ev.prompt}\n\n${OUTPUT_TEST}` : ev.prompt,
            work,
            skill: SKILL_NAME,
            force: withSkill,
            env: { ...process.env, TMPDIR: tmp },
            noSubagents: ev.no_subagents ?? false,
        },
        runDir,
    );
    const outputs = join(runDir, "outputs");
    await collectChanges(work, startCommit, outputs);
    collectTmp(tmp, outputs);
    const rounds = collectRounds(done.record, tmp, outputs);
    // grade.ts reads the saved files of the run by the TMPDIR of the run and
    // by the round folders outside it.
    const timing = join(runDir, "timing.json");
    writeJson(timing, {
        ...JSON.parse(readFileSync(timing, "utf8")),
        tmp_dir: tmp,
        round_dirs: rounds,
    });
    if (done.record.outcome === "error" || done.record.outcome === "timeout")
        writeFileSync(
            join(runDir, "INCOMPLETE"),
            `The run ended with the outcome ${done.record.outcome}. Run it again.\n`,
        );
    writeMetadata(evalDir, ev);
    const label = `${ev.name}/${config}`;
    const grades = await gradeRun(context, GRADING, runDir, label);
    return [runLine(label, done), ...grades].join("\n");
}

if (import.meta.main) {
    await outputTestMain(USAGE, readEvals, run);
}
