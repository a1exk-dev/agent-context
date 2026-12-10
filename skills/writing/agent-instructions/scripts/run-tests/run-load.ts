// The `load` subcommand: the checks before the first run, then one run of
// each request of `load.json`, at most `parallel` runs at a time. A run
// stops at the first load of the Skill.

import { dirname, join } from "node:path";
import { readLoad } from "./cases.ts";
import type { RunRecord } from "./platform.ts";
import { checkHarness, pool, type RunOptions, runOne } from "./runs.ts";

export type LoadSummary = {
    requests: {
        request: string;
        mustLoad: boolean;
        loaded: boolean;
        status: RunRecord["status"];
        record: string;
    }[];
};

// Runs each request in `<folder of load.json>/load/<number>/` and gives the
// summary. Throws an EngineError when the engine cannot run. An
// EngineError of one run stops the other runs.
export async function runLoad(
    file: string,
    options: RunOptions,
): Promise<LoadSummary> {
    const load = readLoad(file);
    checkHarness(options.platform, options.env, [dirname(file)]);
    const requests = [
        ...load.mustLoad.map((request) => ({ request, mustLoad: true })),
        ...load.mustNotLoad.map((request) => ({ request, mustLoad: false })),
    ].map((item, index) => ({
        ...item,
        dir: join(dirname(file), "load", String(index + 1)),
    }));
    const records = await pool(
        requests,
        options.parallel,
        (item, signal) =>
            runOne(
                {
                    dir: item.dir,
                    project: load.project,
                    skill: load.skill,
                    prompt: item.request,
                    answers: [],
                    stopAtLoad: true,
                },
                options,
                signal,
            ),
        options.platform.firstRunAlone,
    );
    return {
        requests: requests.map((item, index) => {
            const record = records[index] as RunRecord;
            return {
                request: item.request,
                mustLoad: item.mustLoad,
                loaded: record.loaded,
                status: record.status,
                record: join(item.dir, "run.json"),
            };
        }),
    };
}
