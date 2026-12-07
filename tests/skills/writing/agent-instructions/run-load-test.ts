// Runs the agent-instructions load test on the harness of the session.
//
// Each request runs in a fresh copy of project/ with no Git repository, with
// the Skill in the Skill folder of the harness, and the prompt does not force
// the Skill. A run
// counts as a load when its run record has a `skill-load` step in its first 8
// tool calls. A request is correct when the load rate is on the right side
// of 0.5.

import { cpSync, mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import {
    type LoadRequest,
    loadRun,
    loadTestMain,
    MAX_LOAD_CALLS,
} from "../../platform/loops.ts";
import { type RunRecord, toolSteps } from "../../platform/run-record.ts";
import { HERE, SKILL, SKILL_NAME } from "./eval-lib.ts";

const USAGE = `Run the agent-instructions load test on the harness of the session.

Usage:
  bun run-load-test.ts --out <result.json> [--ids 1,11] [--runs 3] [--jobs 5]
                       [--platform claude] [--model <model>] [--effort <effort>] [--timeout 300]`;

// The run loaded the Skill in its first 8 tool calls.
export const loadDecision = (record: RunRecord) =>
    toolSteps(record.steps)
        .slice(0, MAX_LOAD_CALLS)
        .some((step) => step.kind === "skill-load");

if (import.meta.main) {
    await loadTestMain<LoadRequest>(USAGE, HERE, async (request, context) => {
        const work = join(mkdtempSync(join(tmpdir(), "ai-load-")), "project");
        cpSync(join(HERE, "project"), work, { recursive: true });
        context.adapter.installSkill(work, SKILL);
        return loadRun(
            context,
            {
                prompt: request.query,
                work,
                skill: SKILL_NAME,
                env: process.env,
            },
            loadDecision,
        );
    });
}
