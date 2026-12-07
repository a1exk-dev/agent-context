// Runs the full matrix: the output tests and the load test of each test set,
// one runner after the other, then writes one summary with the cost of each
// part. See "The full matrix script" in Spec #343.

import {
    closeSync,
    existsSync,
    mkdirSync,
    openSync,
    readdirSync,
    readFileSync,
    writeFileSync,
} from "node:fs";
import { dirname, join, resolve } from "node:path";
import { markerPlatform, type Platform } from "./platform/detect.ts";
import { readOptions, usageError, writeJson } from "./platform/lib.ts";
import { ADAPTERS } from "./platform/loops.ts";
import {
    type ActualValues,
    requestedValues,
    type Values,
    valueWarnings,
} from "./platform/values.ts";

// A test set: its name and the absolute path of its folder.
export type TestSet = { name: string; dir: string };

// One runner of the matrix: the arguments after `bun`, and the log file of
// its output.
export type MatrixStep = {
    testSet: string;
    kind: "output" | "load";
    args: string[];
    log: string;
};

// The runners of the matrix: first each output runner with only
// `with_skill`, then each load-test runner. The load tests run each request
// 1 time only on Claude Code, because only Claude Code has a measurement for
// 1 run (#339). Each runner gets the harness, the model, and the effort of
// the matrix.
export function matrixSteps(
    testSets: TestSet[],
    platform: Platform,
    values: Values,
    out: string,
): MatrixStep[] {
    const common = [
        "--platform",
        platform,
        "--model",
        values.model,
        "--effort",
        values.effort,
    ];
    const runs = platform === "claude" ? "1" : "3";
    const output = testSets.map(({ name, dir }) => ({
        testSet: name,
        kind: "output" as const,
        args: [
            join(dir, "run-evals.ts"),
            "--out",
            join(out, name, "output"),
            "--configs",
            "with_skill",
            ...common,
        ],
        log: join(out, name, "output.log"),
    }));
    const load = testSets.map(({ name, dir }) => ({
        testSet: name,
        kind: "load" as const,
        args: [
            join(dir, "run-load-test.ts"),
            "--out",
            join(out, name, "load.json"),
            "--runs",
            runs,
            ...common,
        ],
        log: join(out, name, "load.log"),
    }));
    return [...output, ...load];
}

// The cost of each part in US dollars. A part with a run that has no cost
// is null. A part with no run costs 0.
export type Cost = {
    output: number | null;
    graders: number | null;
    confirmers: number | null;
    load: number | null;
};

// A runner that exited with an error.
export type StepFailure = {
    testSet: string;
    kind: MatrixStep["kind"];
    exitCode: number;
};

// The sum of the costs, or null when one cost is null.
function sum(costs: (number | null)[]): number | null {
    let total = 0;
    for (const cost of costs) {
        if (cost === null) return null;
        total += cost;
    }
    return total;
}

function readJson<T>(path: string): T {
    return JSON.parse(readFileSync(path, "utf8")) as T;
}

// The subfolders of `dir`, sorted, or none when `dir` does not exist.
function folders(dir: string): string[] {
    if (!existsSync(dir)) return [];
    return readdirSync(dir, { withFileTypes: true })
        .filter((entry) => entry.isDirectory())
        .map((entry) => entry.name)
        .sort();
}

// Each run folder `eval-<name>/<configuration>/run-<n>` of an output runner.
function runFolders(outputDir: string): string[] {
    return folders(outputDir).flatMap((test) =>
        folders(join(outputDir, test)).flatMap((config) =>
            folders(join(outputDir, test, config)).map((run) =>
                join(test, config, run),
            ),
        ),
    );
}

// The cost of each call of `grading/` whose folder name starts with `prefix`.
function callCosts(runDir: string, prefix: string): (number | null)[] {
    const grading = join(runDir, "grading");
    return folders(grading)
        .filter((name) => name.startsWith(prefix))
        .map(
            (name) =>
                readJson<{ costUsd: number | null }>(
                    join(grading, name, "run-record.json"),
                ).costUsd,
        );
}

type Timing = {
    requested: Values;
    actual: ActualValues;
    cost_usd: number | null;
};

type LoadResult = {
    query: string;
    should_trigger: boolean;
    load_rate: number;
    correct: boolean;
    cost_usd: (number | null)[];
};

type LoadFile = {
    warnings: string[];
    results?: LoadResult[];
    configs?: Record<string, { results: LoadResult[] }>;
};

// A failed statement of a graded run, after the Confirmers.
export type FailedStatement = {
    run: string;
    statement: string;
    evidence: string;
};
// A run that the runner did not grade, with the reason.
export type NotGraded = { run: string; reason: string };
// A load-test request with a wrong load decision. `id` is its position in
// `load-requests.json`, for `--ids`.
export type WrongLoad = {
    id: number;
    config: string | null;
    query: string;
    should_trigger: boolean;
    load_rate: number;
};

export type TestSetSummary = {
    name: string;
    cost: Cost;
    failed: FailedStatement[];
    notGraded: NotGraded[];
    limitHit: string[];
    wrongLoad: WrongLoad[];
    warnings: string[];
    errors: string[];
};

export type MatrixSummary = {
    platform: Platform;
    requested: Values;
    cost: Cost & { total: number | null };
    testSets: TestSetSummary[];
};

type Expectation = {
    id?: string;
    text: string;
    passed: boolean | null;
    evidence?: string;
    grader?: string;
};

// The summary of one test set from the result files of its 2 runners.
function testSetSummary(
    out: string,
    name: string,
    failures: StepFailure[],
): TestSetSummary {
    const outputDir = join(out, name, "output");
    const summary: TestSetSummary = {
        name,
        cost: { output: 0, graders: 0, confirmers: 0, load: null },
        failed: [],
        notGraded: [],
        limitHit: [],
        wrongLoad: [],
        warnings: [],
        errors: failures
            .filter((failure) => failure.testSet === name)
            .map(
                (failure) =>
                    `The ${failure.kind} runner exited with code ${failure.exitCode}. See ${failure.kind}.log.`,
            ),
    };
    const outputCosts: (number | null)[] = [];
    const graderCosts: (number | null)[] = [];
    const confirmerCosts: (number | null)[] = [];
    for (const run of runFolders(outputDir)) {
        const runDir = join(outputDir, run);
        // A run of several turns keeps each earlier turn in a subfolder with
        // its own timing.json, for example `copy-1/` of wtf.
        const turns = [
            ...folders(runDir)
                .filter((sub) => existsSync(join(runDir, sub, "timing.json")))
                .map((sub) => join(run, sub)),
            run,
        ];
        for (const turn of turns) {
            const file = join(outputDir, turn, "timing.json");
            if (!existsSync(file)) continue;
            const timing = readJson<Timing>(file);
            outputCosts.push(timing.cost_usd);
            summary.warnings.push(
                ...valueWarnings(turn, timing.requested, timing.actual),
            );
        }
        graderCosts.push(...callCosts(runDir, "grader"));
        confirmerCosts.push(...callCosts(runDir, "confirmer-"));
        const warnings = join(runDir, "model-warnings.txt");
        if (existsSync(warnings)) {
            summary.warnings.push(
                ...readFileSync(warnings, "utf8").split("\n").filter(Boolean),
            );
        }
        const reason = (file: string) =>
            readFileSync(join(runDir, file), "utf8").trim();
        if (
            turns.some((turn) => existsSync(join(outputDir, turn, "LIMIT_HIT")))
        ) {
            summary.limitHit.push(run);
        } else if (existsSync(join(runDir, "NOT_GRADED"))) {
            summary.notGraded.push({ run, reason: reason("NOT_GRADED") });
        } else if (existsSync(join(runDir, "INCOMPLETE"))) {
            summary.notGraded.push({ run, reason: reason("INCOMPLETE") });
        } else if (!existsSync(join(runDir, "grading.json"))) {
            summary.notGraded.push({
                run,
                reason: "The run has no grading.json.",
            });
        } else {
            const { expectations } = readJson<{ expectations: Expectation[] }>(
                join(runDir, "grading.json"),
            );
            // An advisory statement never fails a run.
            for (const item of expectations) {
                if (item.passed !== false || item.grader === "advisory")
                    continue;
                summary.failed.push({
                    run,
                    statement: item.id ?? item.text,
                    evidence: item.evidence ?? "",
                });
            }
        }
    }
    const loadFile = join(out, name, "load.json");
    const loadCosts: (number | null)[] = [];
    if (existsSync(loadFile)) {
        const load = readJson<LoadFile>(loadFile);
        const groups: [string | null, LoadResult[]][] = load.configs
            ? Object.entries(load.configs).map(([config, { results }]) => [
                  config,
                  results,
              ])
            : [[null, load.results ?? []]];
        for (const [config, results] of groups) {
            for (const [i, result] of results.entries()) {
                loadCosts.push(...result.cost_usd);
                if (result.correct) continue;
                summary.wrongLoad.push({
                    id: i + 1,
                    config,
                    query: result.query,
                    should_trigger: result.should_trigger,
                    load_rate: result.load_rate,
                });
            }
        }
        summary.warnings.push(...load.warnings);
    }
    summary.cost = {
        output: sum(outputCosts),
        graders: sum(graderCosts),
        confirmers: sum(confirmerCosts),
        load: existsSync(loadFile) ? sum(loadCosts) : null,
    };
    return summary;
}

// The summary of the matrix in `out`: for each test set its costs, failed
// statements, runs that are "not graded", runs with LIMIT_HIT, wrong load
// requests, warnings, and runners that failed. The cost of each part adds
// `cost_usd` of each timing.json, `costUsd` of each grader and Confirmer
// call in `grading/`, and `cost_usd` of each load-test run.
export function matrixSummary(
    out: string,
    names: string[],
    head: { platform: Platform; values: Values },
    failures: StepFailure[],
): MatrixSummary {
    const testSets = names.map((name) => testSetSummary(out, name, failures));
    const part = (key: keyof Cost) =>
        sum(testSets.map((testSet) => testSet.cost[key]));
    const cost = {
        output: part("output"),
        graders: part("graders"),
        confirmers: part("confirmers"),
        load: part("load"),
    };
    return {
        platform: head.platform,
        requested: head.values,
        cost: { ...cost, total: sum(Object.values(cost)) },
        testSets,
    };
}

const HERE = import.meta.dirname;

const USAGE = `Run the full matrix of the test sets in tests/skills/ and write one summary.

Usage:
  bun tests/skills/run-matrix.ts --out <matrix-dir>

The script finds the harness, the model, and the effort as each runner does.
It runs each output runner with --configs with_skill, then each load-test
runner with --runs 1 on Claude Code, or --runs 3 on Codex and OpenCode 2, one
runner after the other. It writes matrix-summary.json and matrix-summary.md
in <matrix-dir>.`;

// Each folder `<category>/<name>/` of tests/skills/ with an output runner.
function testSets(): TestSet[] {
    return folders(HERE).flatMap((category) =>
        folders(join(HERE, category))
            .filter((name) =>
                existsSync(join(HERE, category, name, "run-evals.ts")),
            )
            .map((name) => ({ name, dir: join(HERE, category, name) })),
    );
}

async function main(): Promise<void> {
    const { out } = readOptions(USAGE, { out: { type: "string" } });
    const outDir = resolve(out);
    let platform: Platform;
    let values: Values;
    try {
        // The script takes no --platform: it runs on the harness of the main
        // session only.
        const found = markerPlatform(process.env);
        if (found === null) {
            throw new Error(
                "Found no harness marker or more than one. Start the script from the main session of one harness.",
            );
        }
        platform = found;
        const adapter = ADAPTERS[platform];
        if (!adapter) throw new Error(`no adapter for ${platform} exists yet`);
        values = requestedValues(platform, {}, process.env, adapter);
        await adapter.checkLogin(process.env);
    } catch (error) {
        usageError(USAGE, (error as Error).message);
    }
    const sets = testSets();
    const failures: StepFailure[] = [];
    for (const step of matrixSteps(sets, platform, values, outDir)) {
        mkdirSync(dirname(step.log), { recursive: true });
        const log = openSync(step.log, "w");
        const start = performance.now();
        console.log(`${step.testSet} ${step.kind}: started`);
        const proc = Bun.spawn([process.execPath, ...step.args], {
            stdin: "ignore",
            stdout: log,
            stderr: log,
        });
        const exitCode = await proc.exited;
        closeSync(log);
        const minutes = ((performance.now() - start) / 60000).toFixed(0);
        console.log(
            `${step.testSet} ${step.kind}: exit ${exitCode} after ${minutes} min`,
        );
        if (exitCode !== 0) {
            failures.push({ testSet: step.testSet, kind: step.kind, exitCode });
        }
    }
    const summary = matrixSummary(
        outDir,
        sets.map((set) => set.name),
        { platform, values },
        failures,
    );
    writeJson(join(outDir, "matrix-summary.json"), summary);
    writeFileSync(join(outDir, "matrix-summary.md"), renderSummary(summary));
    console.log(`Summary: ${join(outDir, "matrix-summary.md")}`);
}

function usd(cost: number | null): string {
    return cost === null ? "null" : cost.toFixed(2);
}

// The Markdown form of the summary, for the main session.
export function renderSummary(summary: MatrixSummary): string {
    const { cost } = summary;
    const lines = [
        "# Matrix summary",
        "",
        `Harness ${summary.platform}, model ${summary.requested.model}, effort ${summary.requested.effort}.`,
        "",
        "## Cost",
        "",
        "The cost in US dollars. A part is null when the harness gave no cost for 1 or more of its runs, or when a load test wrote no result file.",
        "",
        "| Part | Cost |",
        "|---|---|",
        `| Output runs | ${usd(cost.output)} |`,
        `| Graders | ${usd(cost.graders)} |`,
        `| Confirmers | ${usd(cost.confirmers)} |`,
        `| Load-test runs | ${usd(cost.load)} |`,
        `| Total | ${usd(cost.total)} |`,
    ];
    for (const set of summary.testSets) {
        const c = set.cost;
        lines.push(
            "",
            `## ${set.name}`,
            "",
            `Cost: output runs ${usd(c.output)}, graders ${usd(c.graders)}, Confirmers ${usd(c.confirmers)}, load-test runs ${usd(c.load)}.`,
        );
        const sections: [string, string[]][] = [
            [
                "Failed statements after the Confirmers",
                set.failed.map(
                    (item) =>
                        `${item.run}: ${item.statement}: ${item.evidence}`,
                ),
            ],
            [
                "Not graded",
                set.notGraded.map((item) => `${item.run}: ${item.reason}`),
            ],
            ["LIMIT_HIT", set.limitHit],
            [
                "Wrong load requests. Run each again with the flags",
                set.wrongLoad.map((item) => {
                    const config = item.config
                        ? `--configs ${item.config} `
                        : "";
                    const expected = item.should_trigger
                        ? "expected a load"
                        : "expected no load";
                    return `\`${config}--runs 3 --ids ${item.id}\`: ${expected}, load rate ${item.load_rate.toFixed(2)}: ${item.query}`;
                }),
            ],
            ["Warnings", set.warnings],
            ["Runner errors", set.errors],
        ];
        const found = sections.filter(([, items]) => items.length > 0);
        if (found.length === 0) lines.push("", "No finding.");
        for (const [title, items] of found) {
            lines.push(
                "",
                `${title}:`,
                "",
                ...items.map((item) => `- ${item}`),
            );
        }
    }
    return `${lines.join("\n")}\n`;
}

if (import.meta.main) await main();
