// Runs the wtf load test on the harness of the session.
//
// Each request of load-requests.json runs `--runs` times. Each run works in
// a fresh empty project outside this repository, with wtf in the Skill
// folder of the harness. A plain request does not force the Skill. The
// request with `call` is the call of the Operator: the adapter forces the
// Skill in the call form of its harness, for example `/wtf` on Claude Code.
// load-decision.ts decides from the run record of each run if the run loaded
// wtf. A request is correct only when each of its runs agrees with
// `should_trigger`, so one wrong load of wtf fails the request.

import { mkdirSync, mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import {
    type LoadRequest,
    loadRun,
    loadTestMain,
} from "../../platform/loops.ts";
import { HERE, SKILL, SKILL_NAME } from "./eval-lib.ts";
import { wtfLoad } from "./load-decision.ts";

const USAGE = `Run the wtf load test on the harness of the session.

Usage:
  bun run-load-test.ts --out <result.json> [--ids 1,11] [--runs 3] [--jobs 5]
                       [--platform claude] [--model <model>] [--effort <effort>] [--timeout 300]`;

// `call`: the request is the call of the Operator with no arguments.
export type WtfLoadRequest = LoadRequest & { call?: boolean };

// A request is correct only when each of its runs agrees with
// `should_trigger`.
export function eachRun(hits: boolean[], shouldTrigger: boolean) {
    return {
        load_rate: hits.filter(Boolean).length / hits.length,
        correct: hits.every((hit) => hit === shouldTrigger),
    };
}

if (import.meta.main) {
    await loadTestMain<WtfLoadRequest>(
        USAGE,
        HERE,
        async (request, context) => {
            const work = join(
                mkdtempSync(join(tmpdir(), "wtf-load-")),
                "project",
            );
            mkdirSync(work);
            context.adapter.installSkill(work, SKILL);
            return loadRun(
                context,
                {
                    prompt: request.query,
                    work,
                    skill: SKILL_NAME,
                    env: process.env,
                    force: request.call === true,
                },
                wtfLoad,
            );
        },
        { verdict: eachRun },
    );
}
