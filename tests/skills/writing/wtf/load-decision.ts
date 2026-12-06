// The load decision of the wtf load test. A run loads wtf when its run
// record has a `skill-load` step that the harness did not refuse, or a tool
// call that names the SKILL.md of wtf, for example a shell command. The
// forced call of the Operator gives a `skill-load` step. A harness refuses a
// Skill call of a Manual-only Skill, so a refused call is no load. The steps
// of a subagent also count.

import type { RunRecord } from "../../platform/run-record.ts";
import { toolSteps } from "../../platform/run-record.ts";

export const SKILL_NAME = "wtf";
const SKILL_FILE = `${SKILL_NAME}/SKILL.md`;

export function wtfLoad(record: RunRecord): boolean {
    const steps = toolSteps([
        ...record.steps,
        ...record.subagents.flatMap((subagent) => subagent.steps),
    ]);
    return steps.some((step) =>
        step.kind === "skill-load"
            ? !step.error
            : JSON.stringify(step.input).includes(SKILL_FILE),
    );
}
