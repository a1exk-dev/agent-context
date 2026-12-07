// The shared output and load loops of the runners. A runner selects its
// harness, checks the login, and starts each run through the adapter of
// that harness. The test set keeps only its tests and its setup.

import { mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import type { Adapter, RunRequest, Session } from "./adapter.ts";
import { claude } from "./claude.ts";
import { codex } from "./codex.ts";
import { detectPlatform, type Env, type Platform } from "./detect.ts";
import {
    integerOption,
    jobsOption,
    loadVerdict,
    readOptions,
    runPool,
    usageError,
    writeJson,
    writeTiming,
} from "./lib.ts";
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

// Finds the adapter of `platform` and the requested model and effort, and
// checks the login before the first run. A problem stops the runner or the
// matrix script with its message.
export async function startHarness(
    usage: string,
    platform: Platform,
    flags: ValueFlags,
): Promise<Pick<RunContext, "adapter" | "values">> {
    const adapter = ADAPTERS[platform];
    if (!adapter) usageError(usage, `no adapter for ${platform} exists yet`);
    let requested: Values;
    try {
        requested = requestedValues(platform, flags, process.env, adapter);
    } catch (error) {
        usageError(usage, (error as Error).message);
    }
    try {
        await adapter.checkLogin(process.env);
    } catch (error) {
        console.error((error as Error).message);
        process.exit(1);
    }
    return { adapter, values: requested };
}

// Selects the harness from `--platform` or the marker, then starts it with
// `startHarness`.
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
    return {
        ...(await startHarness(usage, platform, values)),
        timeoutSeconds: integerOption(usage, "timeout", values.timeout),
    };
}

export type OutputRequest = Pick<
    RunRequest,
    | "prompt"
    | "work"
    | "skill"
    | "force"
    | "env"
    | "noSubagents"
    | "answers"
    | "hostError"
>;

// Runs one output test in `runDir`. It keeps the raw files in `raw/`, and
// writes `run-record.json`, `transcript.md`, `outputs/report.md`, and
// `timing.json`. `timing.json` keeps the requested and the actual model and
// effort, and the cost of the run in `cost_usd`, or null with no cost. A run that hit the usage limit also gets `LIMIT_HIT`. With a
// `session`, the run is the next turn of that session.
export async function outputRun(
    context: RunContext,
    request: OutputRequest,
    runDir: string,
    session?: Session,
): Promise<{ record: RunRecord; seconds: number; requested: Values }> {
    mkdirSync(join(runDir, "outputs"), { recursive: true });
    const start = performance.now();
    const runner = session ?? context.adapter;
    const record = await runner.run({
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
        cost_usd: record.costUsd,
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

// Each pair of a test and a configuration that the runner runs. Without
// `--configs`, the runner runs only `with_skill`, so that a matrix does not
// pay for a baseline by mistake.
export function outputRuns<E>(
    evals: E[],
    configs: string | undefined,
): { ev: E; config: string }[] {
    const names = (configs ?? "with_skill").split(",");
    return evals.flatMap((ev) => names.map((config) => ({ ev, config })));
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
        configs: { type: "string" },
        jobs: { type: "string", default: "5" },
        platform: { type: "string" },
        model: { type: "string" },
        effort: { type: "string" },
        timeout: { type: "string", default: "1800" },
    });
    const jobs = jobsOption(usage, values.jobs);
    const context = await startContext(usage, values);
    const runs = outputRuns(readEvals(values.ids), values.configs);
    await runPool(runs, jobs, async ({ ev, config }) => {
        console.log(await run(ev, config, values.out, context));
    });
}

export type LoadRequest = { query: string; should_trigger: boolean };
// `costUsd` is the cost of the run, or null when the harness gives no cost.
export type LoadRun = { hit: boolean; calls: string[]; costUsd: number | null };
// A load run of an adapter also keeps the actual values and the warning
// lines of its differences.
export type AdapterLoadRun = LoadRun & {
    actual: ReturnType<typeof actualValues>;
    warnings: string[];
};

export const MAX_LOAD_CALLS = 8;

// A load run stops at the first `skill-load` step that has its result, or
// after 8 tool calls of the main agent. It also stops at the end of its turn.
// The result shows if the harness refused the load, for example a Skill call
// of a Manual-only Skill.
export function loadStop(record: RunRecord): boolean {
    const calls = toolSteps(record.steps);
    return (
        calls.some(
            (step) => step.kind === "skill-load" && step.output !== null,
        ) || calls.length >= MAX_LOAD_CALLS
    );
}

// The raw tool name, and for a shell command its first words.
export function summarize(step: ToolStep): string {
    const command = String(step.input.command ?? "");
    return command ? `${step.rawName}: ${command.slice(0, 60)}` : step.rawName;
}

// Runs one load-test request in the test project `work` with the Skill
// installed, then deletes the temporary folder of `work`. The prompt does not
// force the Skill, except with `force`, for example for the call of a
// Manual-only Skill. `decide` reads the record and tells if the run loaded
// the Skill.
export async function loadRun(
    context: RunContext,
    request: {
        prompt: string;
        work: string;
        skill: string;
        env: Env;
        force?: boolean;
    },
    decide: (record: RunRecord) => boolean,
): Promise<AdapterLoadRun> {
    let record: RunRecord;
    try {
        record = await context.adapter.run({
            ...request,
            force: request.force ?? false,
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
        costUsd: record.costUsd,
        actual: actualValues(record),
        warnings: valueWarnings(
            request.prompt.slice(0, 60),
            context.values,
            record,
        ),
    };
}

// The verdict of a request from the load decision of each of its runs.
export type LoadVerdict = (
    hits: boolean[],
    shouldTrigger: boolean,
) => { load_rate: number; correct: boolean };

// The verdict of each request from its `runs` outcomes, in request order.
// With no `verdict`, a request is correct when its load rate is on the
// correct side of 0.5. `cost_usd` gives the cost of each run of the request.
export function loadResults(
    requests: LoadRequest[],
    outcomes: LoadRun[],
    runs: number,
    verdict: LoadVerdict = loadVerdict,
) {
    const results = requests.map((request, i) => {
        const own = outcomes.slice(i * runs, (i + 1) * runs);
        return {
            query: request.query,
            should_trigger: request.should_trigger,
            ...verdict(
                own.map((outcome) => outcome.hit),
                request.should_trigger,
            ),
            first_tools: own.map((outcome) => outcome.calls.slice(0, 4)),
            cost_usd: own.map((outcome) => outcome.costUsd),
        };
    });
    const summary = {
        correct: results.filter((result) => result.correct).length,
        total: results.length,
    };
    return { summary, results };
}

// The options of a load-test runner. `configs` are the configurations of
// the test set, for example with and without a pointer text. Each request
// runs `--runs` times in each selected configuration. `verdict` decides each
// request from its runs.
export type LoadTestOptions = { configs?: string[]; verdict?: LoadVerdict };

function printResults(
    summary: { correct: number; total: number },
    results: ReturnType<typeof loadResults>["results"],
    label = "",
): void {
    console.log(`${label}${summary.correct}/${summary.total} correct`);
    for (const result of results) {
        const mark = result.correct ? "ok  " : "FAIL";
        console.log(
            `${mark} rate=${result.load_rate.toFixed(2)} expect=${result.should_trigger}: ${result.query.slice(0, 80)}`,
        );
    }
}

// The command line of a load-test runner: reads the flags, runs each request
// of `<dir>/load-requests.json` `--runs` times in each configuration, and
// writes the result file. A test set with configurations gets one result
// for each configuration in `configs` of the result file.
export async function loadTestMain<R extends LoadRequest>(
    usage: string,
    dir: string,
    runOnce: (
        request: R,
        context: RunContext,
        config: string,
    ) => Promise<AdapterLoadRun>,
    options: LoadTestOptions = {},
): Promise<void> {
    const values = readOptions(usage, {
        out: { type: "string" },
        ids: { type: "string", default: "" },
        configs: { type: "string", default: (options.configs ?? []).join(",") },
        runs: { type: "string", default: "3" },
        jobs: { type: "string", default: "5" },
        platform: { type: "string" },
        model: { type: "string" },
        effort: { type: "string" },
        timeout: { type: "string", default: "300" },
    });
    const jobs = jobsOption(usage, values.jobs);
    const runs = integerOption(usage, "runs", values.runs);
    const configs = options.configs ? values.configs.split(",") : [""];
    for (const config of configs) {
        if (options.configs && !options.configs.includes(config)) {
            usageError(
                usage,
                `unknown configuration ${config}, use ${options.configs.join(", ")}`,
            );
        }
    }
    const context = await startContext(usage, values);
    // Make the folder of --out first, so that a missing folder does not lose
    // the results of all runs at the end.
    mkdirSync(dirname(values.out), { recursive: true });
    // --ids selects requests by their position in load-requests.json, from 1.
    const wanted = values.ids.split(",").filter(Boolean).map(Number);
    const requests = (
        JSON.parse(readFileSync(join(dir, "load-requests.json"), "utf8")) as R[]
    ).filter((_, i) => wanted.length === 0 || wanted.includes(i + 1));
    const items = configs.flatMap((config) =>
        requests.flatMap((request) =>
            Array.from({ length: runs }, () => ({ config, request })),
        ),
    );
    const outcomes = await runPool(items, jobs, ({ request, config }) =>
        runOnce(request, context, config),
    );
    const per = requests.length * runs;
    const report = configs.map((config, i) => {
        const own = outcomes.slice(i * per, (i + 1) * per);
        const { summary, results } = loadResults(
            requests,
            own,
            runs,
            options.verdict,
        );
        return {
            config,
            summary,
            results: results.map((result, j) => ({
                ...result,
                actual: own
                    .slice(j * runs, (j + 1) * runs)
                    .map((outcome) => outcome.actual),
            })),
        };
    });
    const warnings = outcomes.flatMap((outcome) => outcome.warnings);
    const head = {
        platform: context.adapter.platform,
        requested: context.values,
        warnings,
    };
    const [single] = report;
    writeJson(
        values.out,
        options.configs
            ? {
                  ...head,
                  configs: Object.fromEntries(
                      report.map(({ config, ...rest }) => [config, rest]),
                  ),
              }
            : { ...head, summary: single?.summary, results: single?.results },
    );
    for (const warning of warnings) console.log(warning);
    for (const { config, summary, results } of report) {
        printResults(summary, results, config ? `${config}: ` : "");
    }
}
