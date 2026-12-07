// The model and the effort of the runs of a runner. The runner has no default
// model and no default effort. `--model` and `--effort` always win. Else the
// runner reads the main session, but only when the runs use the harness of
// the main session.

import type { Adapter } from "./adapter.ts";
import { type Env, markerPlatform, type Platform } from "./detect.ts";
import type { RunRecord } from "./run-record.ts";

// The requested values of each run, in the form of the harness of the runs.
export type Values = { model: string; effort: string };

export type ValueFlags = { model?: string; effort?: string };

// The requested values from the flags and the main session. A value that the
// runner does not have stops the runner with a message that names the
// missing flag.
export function requestedValues(
    platform: Platform,
    flags: ValueFlags,
    env: Env,
    adapter: Pick<Adapter, "readSession">,
): Values {
    const main = markerPlatform(env);
    const same = main === platform;
    const session =
        same && (flags.model === undefined || flags.effort === undefined)
            ? adapter.readSession(env)
            : { model: null, effort: null };
    const model = flags.model ?? session.model;
    const effort = flags.effort ?? session.effort;
    if (model !== null && effort !== null) return { model, effort };
    const missing = [
        ...(model === null ? ["model"] : []),
        ...(effort === null ? ["effort"] : []),
    ];
    const reason = same
        ? `The runner cannot read the ${missing.join(" and ")} of the main session.`
        : `The runner reads the main session only when the runs use the harness of the main session. The runs use ${platform}, but ${main === null ? "the runner found no harness marker or more than one" : `the main session uses ${main}`}.`;
    throw new Error(
        `${reason} Give ${missing.map((name) => `--${name}`).join(" and ")}.`,
    );
}

// The actual values of a run and of each of its subagents, for the result
// files.
export function actualValues(record: RunRecord) {
    return {
        model: record.model,
        effort: record.effort,
        subagents: record.subagents.map((subagent) => ({
            description: subagent.description,
            model: subagent.model,
            effort: subagent.effort,
        })),
    };
}

// The actual values of a run: a run record, or `actual` of timing.json.
export type ActualValues = ReturnType<typeof actualValues>;

// One warning line for each actual value of the run or of a subagent that
// differs from its requested value. The runner does not compare an unknown
// value, or the requested effort `default`, which has no value to compare.
export function valueWarnings(
    label: string,
    requested: Values,
    record: ActualValues,
): string[] {
    const runs = [
        { who: label, model: record.model, effort: record.effort },
        ...record.subagents.map((subagent) => ({
            who: `${label}, subagent "${subagent.description}"`,
            model: subagent.model,
            effort: subagent.effort,
        })),
    ];
    return runs.flatMap(({ who, model, effort }) => {
        const lines: string[] = [];
        if (model !== null && model !== requested.model) {
            lines.push(
                `WARNING ${who}: the model is ${model}, not the requested ${requested.model}`,
            );
        }
        const known = effort !== "unknown" && requested.effort !== "default";
        if (known && effort !== requested.effort) {
            lines.push(
                `WARNING ${who}: the effort is ${effort}, not the requested ${requested.effort}`,
            );
        }
        return lines;
    });
}
