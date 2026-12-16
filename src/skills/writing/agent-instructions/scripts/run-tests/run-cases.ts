// The `cases` subcommand: the checks before the first run, then one run of
// each case, at most `parallel` runs at a time.

import { join } from "node:path";
import { readCases } from "./cases.ts";
import type { RunRecord } from "./platform.ts";
import { checkHarness, pool, type RunOptions, runOne } from "./runs.ts";

export type Summary = {
    cases: { name: string; status: RunRecord["status"]; record: string }[];
};

// Runs each case and gives the summary. Throws an EngineError when the
// engine cannot run. An EngineError of one run stops the other runs.
export async function runCases(
    folder: string,
    options: RunOptions,
): Promise<Summary> {
    const cases = readCases(folder);
    checkHarness(
        options.platform,
        options.env,
        cases.map((item) => item.dir),
    );
    const records = await pool(
        cases,
        options.parallel,
        (item, signal) =>
            runOne(
                {
                    dir: item.dir,
                    project: join(item.dir, "project"),
                    skill: item.skill,
                    prompt: item.prompt,
                    answers: item.answers,
                    stopAtLoad: false,
                },
                options,
                signal,
            ),
        options.platform.firstRunAlone,
    );
    return {
        cases: cases.map((item, index) => ({
            name: item.name,
            status: (records[index] as RunRecord).status,
            record: join(item.dir, "run.json"),
        })),
    };
}
