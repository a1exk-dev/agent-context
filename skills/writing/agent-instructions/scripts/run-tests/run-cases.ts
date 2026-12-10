// The `cases` subcommand: the checks before the first run, then one run of
// each case, at most `parallel` runs at a time.

import { cpSync, mkdirSync, rmSync, writeFileSync } from "node:fs";
import { basename, join } from "node:path";
import { type Case, readCases } from "./cases.ts";
import { EngineError } from "./errors.ts";
import type { Env, Platform, RunRecord } from "./platform.ts";
import { gitState, onPath } from "./process.ts";

export type CasesOptions = {
    folder: string;
    platform: Platform;
    parallel: number;
    timeoutSeconds: number;
    model: string | undefined;
    effort: string | undefined;
    env: Env;
};

export type Summary = {
    cases: { name: string; status: RunRecord["status"]; record: string }[];
};

// Copies `project/` of the case to `<case>/copy/` and puts the edited Skill
// into the Skill path of the platform in the copy.
function makeCopy(item: Case, platform: Platform): string {
    const copy = join(item.dir, "copy");
    rmSync(copy, { recursive: true, force: true });
    cpSync(join(item.dir, "project"), copy, { recursive: true });
    cpSync(item.skill, join(copy, platform.skills, basename(item.skill)), {
        recursive: true,
    });
    return copy;
}

async function runCase(
    item: Case,
    options: CasesOptions,
    signal: AbortSignal,
): Promise<RunRecord> {
    const project = makeCopy(item, options.platform);
    const output = join(item.dir, "output");
    rmSync(output, { recursive: true, force: true });
    mkdirSync(output);
    const parsed = await options.platform.run({
        case: item,
        project,
        output,
        model: options.model,
        effort: options.effort,
        timeoutSeconds: options.timeoutSeconds,
        env: options.env,
        signal,
    });
    if ("error" in parsed) throw new EngineError(parsed.error);
    const record: RunRecord = { ...parsed, git: gitState(project), project };
    writeFileSync(
        join(item.dir, "run.json"),
        `${JSON.stringify(record, null, 2)}\n`,
    );
    return record;
}

// Runs each case and gives the summary. Throws an EngineError when the
// engine cannot run. An EngineError of one run stops the other runs.
export async function runCases(options: CasesOptions): Promise<Summary> {
    const cases = readCases(options.folder);
    const { cli } = options.platform;
    if (!onPath(cli, options.env)) {
        throw new EngineError({
            cause: "no-cli",
            message: `The PATH has no ${cli}.`,
            fix: `Run the cases in a session that has ${cli} on its PATH, or finish the edit with the reader test only.`,
        });
    }
    options.platform.checkLogin(options.env);

    const stop = new AbortController();
    let failure: unknown;
    const summary: Summary = { cases: [] };
    let next = 0;
    async function worker() {
        while (failure === undefined && next < cases.length) {
            const item = cases[next++] as Case;
            try {
                const record = await runCase(item, options, stop.signal);
                summary.cases.push({
                    name: item.name,
                    status: record.status,
                    record: join(item.dir, "run.json"),
                });
            } catch (error) {
                failure ??= error;
                stop.abort();
            }
        }
    }
    const workers = Math.min(options.parallel, cases.length);
    await Promise.all(Array.from({ length: workers }, worker));
    if (failure !== undefined) throw failure;
    summary.cases.sort((a, b) => a.name.localeCompare(b.name));
    return summary;
}
