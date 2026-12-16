// The parts that the `cases` and `load` subcommands share: the checks
// before the first run, the project copy, one run with its `run.json`, and
// the pool of parallel runs.

import { cpSync, mkdirSync, rmSync, writeFileSync } from "node:fs";
import { basename, join } from "node:path";
import { EngineError } from "./errors.ts";
import type { Env, Platform, RunRecord } from "./platform.ts";
import { gitState, onPath } from "./process.ts";

// The options of a subcommand that each run uses.
export type RunOptions = {
    platform: Platform;
    parallel: number;
    timeoutSeconds: number;
    model: string | undefined;
    effort: string | undefined;
    env: Env;
};

// One run: the prompt, the answers, the start project, and the edited
// Skill folder. `dir` gets `copy/`, `output/`, and `run.json`.
export type RunInput = {
    dir: string;
    project: string;
    skill: string;
    prompt: string;
    answers: string[];
    stopAtLoad: boolean;
};

// Throws an EngineError when the harness cannot run below one of the
// folders `dirs`, is not on the PATH, or cannot log in. Makes no model call.
export function checkHarness(
    platform: Platform,
    env: Env,
    dirs: string[],
): void {
    for (const dir of dirs) platform.checkFolder?.(dir);
    if (!onPath(platform.cli, env)) {
        throw new EngineError({
            cause: "no-cli",
            message: `The PATH has no ${platform.cli}.`,
            fix: `Run the tests in a session that has ${platform.cli} on its PATH, or finish the edit with the reader test only.`,
        });
    }
    platform.checkLogin(env);
}

// Copies the start project to `<dir>/copy/` and puts the edited Skill into
// the Skill path of the platform in the copy.
function makeCopy(input: RunInput, platform: Platform): string {
    const copy = join(input.dir, "copy");
    rmSync(copy, { recursive: true, force: true });
    cpSync(input.project, copy, { recursive: true });
    cpSync(input.skill, join(copy, platform.skills, basename(input.skill)), {
        recursive: true,
    });
    return copy;
}

// Runs one prompt, writes `<dir>/run.json`, and gives the record. Throws
// the EngineError of the run.
export async function runOne(
    input: RunInput,
    options: RunOptions,
    signal: AbortSignal,
): Promise<RunRecord> {
    mkdirSync(input.dir, { recursive: true });
    const project = makeCopy(input, options.platform);
    const output = join(input.dir, "output");
    rmSync(output, { recursive: true, force: true });
    mkdirSync(output);
    const parsed = await options.platform.run({
        prompt: input.prompt,
        answers: input.answers,
        skill: basename(input.skill),
        stopAtLoad: input.stopAtLoad,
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
        join(input.dir, "run.json"),
        `${JSON.stringify(record, null, 2)}\n`,
    );
    return record;
}

// Gives the result of `work` for each item, in the order of `items`, with
// at most `parallel` items at a time. With `firstAlone`, the first item runs
// before the other items start. The first error stops the other items and
// is thrown.
export async function pool<T, R>(
    items: T[],
    parallel: number,
    work: (item: T, signal: AbortSignal) => Promise<R>,
    firstAlone = false,
): Promise<R[]> {
    const stop = new AbortController();
    const results: R[] = [];
    let failure: unknown;
    let next = 0;
    async function worker(end = items.length) {
        while (failure === undefined && next < end) {
            const index = next++;
            try {
                results[index] = await work(items[index] as T, stop.signal);
            } catch (error) {
                failure ??= error;
                stop.abort();
            }
        }
    }
    if (firstAlone) await worker(1);
    const workers = Math.min(parallel, items.length - next);
    await Promise.all(Array.from({ length: workers }, () => worker()));
    if (failure !== undefined) throw failure;
    return results;
}
