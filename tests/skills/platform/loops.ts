// The shared output and load loops of the runners. A runner selects its
// harness, checks the login, and starts each run through the adapter of
// that harness. The test set keeps only its tests and its setup.

import { mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import {
    integerOption,
    jobsOption,
    loadVerdict,
    readOptions,
    runPool,
    usageError,
    writeJson,
    writeTiming,
} from "../writing/agent-instructions/eval-lib.ts";
import type { Adapter, RunRequest } from "./adapter.ts";
import { claude } from "./claude.ts";
import { codex } from "./codex.ts";
import { detectPlatform, type Env, type Platform } from "./detect.ts";
import { opencode } from "./opencode.ts";
import {
    type RunRecord,
    renderTranscript,
    type ToolStep,
    toolSteps,
} from "./run-record.ts";
import {
    actualValues,
    requestedValues,
    type ValueFlags,
    type Values,
    valueWarnings,
} from "./values.ts";

// The adapters of the 3 harnesses.
export const ADAPTERS: Partial<Record<Platform, Adapter>> = {
    claude,
    codex,
    opencode,
};

// Reads the tests of `<dir>/evals.json` with the given ids, or all tests with
// no ids. Each test gets the common statements first.
export function readEvalsIn<E extends { id: number; assertions: unknown[] }>(
    dir: string,
    ids: string,
): E[] {
    const wanted = ids.split(",").filter(Boolean).map(Number);
    const file = JSON.parse(readFileSync(join(dir, "evals.json"), "utf8")) as {
        common_assertions: E["assertions"];
        evals: E[];
    };
    return file.evals
        .filter((ev) => wanted.length === 0 || wanted.includes(ev.id))
        .map((ev) => ({
            ...ev,
            assertions: [...file.common_assertions, ...ev.assertions],
        }));
}

// What a runner gives each run of a test set.
export type RunContext = {
    adapter: Adapter;
    // The requested model and effort of each run.
    values: Values;
    timeoutSeconds: number;
};

// Selects the harness and its adapter, finds the requested model and effort,
// and checks the login before the first run. A problem stops the runner with
// its message.
async function startContext(
    usage: string,
    values: ValueFlags & { platform?: string; timeout: string },
): Promise<RunContext> {
    let platform: Platform;
    try {
        platform = detectPlatform(values.platform, process.env);
    } catch (error) {
        usageError(usage, (error as Error).message);
    }
    const adapter = ADAPTERS[platform];
    if (!adapter) usageError(usage, `no adapter for ${platform} exists yet`);
    let requested: Values;
    try {
        requested = requestedValues(platform, values, process.env, adapter);
    } catch (error) {
        usageError(usage, (error as Error).message);
    }
    try {
        await adapter.checkLogin(process.env);
    } catch (error) {
        console.error((error as Error).message);
        process.exit(1);
    }
    return {
        adapter,
        values: requested,
        timeoutSeconds: integerOption(usage, "timeout", values.timeout),
    };
}

export type OutputRequest = Pick<
    RunRequest,
    "prompt" | "work" | "skill" | "force" | "env"
>;

// Runs one output test in `runDir`. It keeps the raw files in `raw/`, and
// writes `run-record.json`, `transcript.md`, `outputs/report.md`, and
// `timing.json`. `timing.json` keeps the requested and the actual model and
// effort. A run that hit the usage limit also gets `LIMIT_HIT`.
export async function outputRun(
    context: RunContext,
    request: OutputRequest,
    runDir: string,
): Promise<{ record: RunRecord; seconds: number; requested: Values }> {
    mkdirSync(join(runDir, "outputs"), { recursive: true });
    const start = performance.now();
    const record = await context.adapter.run({
        ...request,
        ...context.values,
        timeoutSeconds: context.timeoutSeconds,
        rawDir: join(runDir, "raw"),
    });
    const seconds = (performance.now() - start) / 1000;
    writeJson(join(runDir, "run-record.json"), record);
    writeFileSync(join(runDir, "transcript.md"), renderTranscript(record));
    writeFileSync(join(runDir, "outputs", "report.md"), record.lastMessage);
    const { input, output, cacheRead, cacheWrite } = record.tokens;
    writeTiming(runDir, input + output + cacheRead + cacheWrite, seconds, {
        platform: record.platform,
        requested: context.values,
        actual: actualValues(record),
        outcome: record.outcome,
        work_dir: request.work,
    });
    if (record.outcome === "limit") {
        writeFileSync(
            join(runDir, "LIMIT_HIT"),
            "The run hit the usage limit. Do not grade it.\n",
        );
    }
    return { record, seconds, requested: context.values };
}

// The lines that the runner prints for an output run: one line for the run,
// and one warning line for each value that differs from its requested value.
export function runLine(
    label: string,
    run: { record: RunRecord; seconds: number; requested: Values },
): string {
    const line = `${label}: ${run.seconds.toFixed(0)}s, outcome=${run.record.outcome}${run.record.outcome === "limit" ? ", LIMIT HIT" : ""}`;
    return [line, ...valueWarnings(label, run.requested, run.record)].join(
        "\n",
    );
}

// The command line of an output-test runner: reads the flags and runs each
// selected test in each configuration.
export async function outputTestMain<E>(
    usage: string,
    readEvals: (ids: string) => E[],
    run: (
        ev: E,
        config: string,
        out: string,
        context: RunContext,
    ) => Promise<string>,
): Promise<void> {
    const values = readOptions(usage, {
        out: { type: "string" },
        ids: { type: "string", default: "" },
        configs: { type: "string", default: "with_skill,without_skill" },
        jobs: { type: "string", default: "5" },
        platform: { type: "string" },
        model: { type: "string" },
        effort: { type: "string" },
        timeout: { type: "string", default: "1800" },
    });
    const jobs = jobsOption(usage, values.jobs);
    const context = await startContext(usage, values);
    const configs = values.configs.split(",");
    const runs = readEvals(values.ids).flatMap((ev) =>
        configs.map((config) => ({ ev, config })),
    );
    await runPool(runs, jobs, async ({ ev, config }) => {
        console.log(await run(ev, config, values.out, context));
    });
}

export type LoadRequest = { query: string; should_trigger: boolean };
export type LoadRun = { hit: boolean; calls: string[] };
// A load run of an adapter also keeps the actual values and the warning
// lines of its differences.
export type AdapterLoadRun = LoadRun & {
    actual: ReturnType<typeof actualValues>;
    warnings: string[];
};

export const MAX_LOAD_CALLS = 8;

// A load run stops at the first `skill-load` step or after 8 tool calls of
// the main agent. It also stops at the end of its turn.
export function loadStop(record: RunRecord): boolean {
    const calls = toolSteps(record.steps);
    return (
        calls.some((step) => step.kind === "skill-load") ||
        calls.length >= MAX_LOAD_CALLS
    );
}

// The raw tool name, and for a shell command its first words.
export function summarize(step: ToolStep): string {
    const command = String(step.input.command ?? "");
    return command ? `${step.rawName}: ${command.slice(0, 60)}` : step.rawName;
}

// Runs one load-test request in the test project `work` with the Skill
// installed and not forced, then deletes the temporary folder of `work`.
// `decide` reads the record and tells if the run loaded the Skill.
export async function loadRun(
    context: RunContext,
    request: { prompt: string; work: string; skill: string; env: Env },
    decide: (record: RunRecord) => boolean,
): Promise<AdapterLoadRun> {
    let record: RunRecord;
    try {
        record = await context.adapter.run({
            ...request,
            force: false,
            ...context.values,
            timeoutSeconds: context.timeoutSeconds,
            rawDir: null,
            stop: loadStop,
        });
    } finally {
        rmSync(dirname(request.work), { recursive: true, force: true });
    }
    if (record.outcome === "limit") {
        throw new Error(`usage limit hit for: ${request.prompt}`);
    }
    if (record.outcome !== "completed") {
        throw new Error(
            `incomplete load-test run (${record.outcome}): ${request.prompt}`,
        );
    }
    return {
        hit: decide(record),
        calls: toolSteps(record.steps).map(summarize),
        actual: actualValues(record),
        warnings: valueWarnings(
            request.prompt.slice(0, 60),
            context.values,
            record,
        ),
    };
}

// The verdict of each request from its `runs` outcomes, in request order.
export function loadResults(
    requests: LoadRequest[],
    outcomes: LoadRun[],
    runs: number,
) {
    const results = requests.map((request, i) => {
        const own = outcomes.slice(i * runs, (i + 1) * runs);
        return {
            query: request.query,
            should_trigger: request.should_trigger,
            ...loadVerdict(
                own.map((outcome) => outcome.hit),
                request.should_trigger,
            ),
            first_tools: own.map((outcome) => outcome.calls.slice(0, 4)),
        };
    });
    const summary = {
        correct: results.filter((result) => result.correct).length,
        total: results.length,
    };
    return { summary, results };
}

// The command line of a load-test runner: reads the flags, runs each request
// of `<dir>/load-requests.json` `--runs` times, and writes the result file.
export async function loadTestMain<R extends LoadRequest>(
    usage: string,
    dir: string,
    runOnce: (request: R, context: RunContext) => Promise<AdapterLoadRun>,
): Promise<void> {
    const values = readOptions(usage, {
        out: { type: "string" },
        ids: { type: "string", default: "" },
        runs: { type: "string", default: "3" },
        jobs: { type: "string", default: "5" },
        platform: { type: "string" },
        model: { type: "string" },
        effort: { type: "string" },
        timeout: { type: "string", default: "300" },
    });
    const jobs = jobsOption(usage, values.jobs);
    const runs = integerOption(usage, "runs", values.runs);
    const context = await startContext(usage, values);
    // Make the folder of --out first, so that a missing folder does not lose
    // the results of all runs at the end.
    mkdirSync(dirname(values.out), { recursive: true });
    // --ids selects requests by their position in load-requests.json, from 1.
    const wanted = values.ids.split(",").filter(Boolean).map(Number);
    const requests = (
        JSON.parse(readFileSync(join(dir, "load-requests.json"), "utf8")) as R[]
    ).filter((_, i) => wanted.length === 0 || wanted.includes(i + 1));
    const outcomes = await runPool(
        requests.flatMap((request) => Array(runs).fill(request) as R[]),
        jobs,
        (request) => runOnce(request, context),
    );
    const { summary, results } = loadResults(requests, outcomes, runs);
    const warnings = outcomes.flatMap((outcome) => outcome.warnings);
    writeJson(values.out, {
        platform: context.adapter.platform,
        requested: context.values,
        summary,
        warnings,
        results: results.map((result, i) => ({
            ...result,
            actual: outcomes
                .slice(i * runs, (i + 1) * runs)
                .map((outcome) => outcome.actual),
        })),
    });
    console.log(`${summary.correct}/${summary.total} correct`);
    for (const warning of warnings) console.log(warning);
    for (const result of results) {
        const mark = result.correct ? "ok  " : "FAIL";
        console.log(
            `${mark} rate=${result.load_rate.toFixed(2)} expect=${result.should_trigger}: ${result.query.slice(0, 80)}`,
        );
    }
}
