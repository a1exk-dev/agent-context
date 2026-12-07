// The load decision of the human-communication load test. A run counts as a
// load when its run record has a load of the Skill before its first text,
// its first question, and its first document write, and within its first 8
// tool calls. Only the main agent counts.

import { MAX_LOAD_CALLS } from "../../platform/loops.ts";
import { type RunRecord, toolSteps } from "../../platform/run-record.ts";
import { isSkillLoad, steps } from "./assertions.ts";

export function loadDecision(record: RunRecord): boolean {
    const list = steps(record);
    const load = list.findIndex((step) => step.load);
    const seen = list.findIndex((step) => step.seen !== null);
    if (load === -1 || (seen !== -1 && seen < load)) return false;
    return toolSteps(record.steps).findIndex(isSkillLoad) < MAX_LOAD_CALLS;
}
