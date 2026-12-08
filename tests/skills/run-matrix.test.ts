import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { afterEach, describe, expect, it } from "vitest";
import {
    type MatrixSummary,
    matrixSteps,
    matrixSummary,
    renderSummary,
} from "./run-matrix.ts";

const SETS = [
    { name: "semver", dir: "/r/tests/skills/engineering/semver" },
    { name: "wtf", dir: "/r/tests/skills/writing/wtf" },
];
const VALUES = { model: "m-1", effort: "medium" };

describe("matrixSteps", () => {
    it("runs each output runner with only with_skill, then each load test with --runs 1 on Claude Code", () => {
        expect(matrixSteps(SETS, "claude", VALUES, "/out")).toEqual([
            {
                testSet: "semver",
                kind: "output",
                args: [
                    "/r/tests/skills/engineering/semver/run-evals.ts",
                    "--out",
                    "/out/semver/output",
                    "--configs",
                    "with_skill",
                    "--platform",
                    "claude",
                    "--model",
                    "m-1",
                    "--effort",
                    "medium",
                ],
                log: "/out/semver/output.log",
            },
            {
                testSet: "wtf",
                kind: "output",
                args: [
                    "/r/tests/skills/writing/wtf/run-evals.ts",
                    "--out",
                    "/out/wtf/output",
                    "--configs",
                    "with_skill",
                    "--platform",
                    "claude",
                    "--model",
                    "m-1",
                    "--effort",
                    "medium",
                ],
                log: "/out/wtf/output.log",
            },
            {
                testSet: "semver",
                kind: "load",
                args: [
                    "/r/tests/skills/engineering/semver/run-load-test.ts",
                    "--out",
                    "/out/semver/load.json",
                    "--runs",
                    "1",
                    "--platform",
                    "claude",
                    "--model",
                    "m-1",
                    "--effort",
                    "medium",
                ],
                log: "/out/semver/load.log",
            },
            {
                testSet: "wtf",
                kind: "load",
                args: [
                    "/r/tests/skills/writing/wtf/run-load-test.ts",
                    "--out",
                    "/out/wtf/load.json",
                    "--runs",
                    "1",
                    "--platform",
                    "claude",
                    "--model",
                    "m-1",
                    "--effort",
                    "medium",
                ],
                log: "/out/wtf/load.log",
            },
        ]);
    });

    it.each(["codex", "opencode"] as const)(
        "keeps --runs 3 for the load tests on %s",
        (platform) => {
            const runs = matrixSteps(SETS, platform, VALUES, "/out")
                .filter((step) => step.kind === "load")
                .map((step) => step.args[step.args.indexOf("--runs") + 1]);
            expect(runs).toEqual(["3", "3"]);
        },
    );
});

describe("matrixSummary", () => {
    let out = "";
    afterEach(() => rmSync(out, { recursive: true, force: true }));

    // Writes a result file of the matrix in `out`, as the runners save it.
    function save(path: string, value: unknown): void {
        const file = join(out, path);
        mkdirSync(dirname(file), { recursive: true });
        writeFileSync(
            file,
            typeof value === "string" ? value : JSON.stringify(value),
        );
    }

    const REQUESTED = { model: "m-1", effort: "medium" };
    const ACTUAL = { model: "m-1", effort: "unknown", subagents: [] };

    function timing(cost: number | null, actual = ACTUAL) {
        return { requested: REQUESTED, actual, cost_usd: cost };
    }

    function call(cost: number | null) {
        return { model: "m-1", costUsd: cost };
    }

    function summary() {
        return matrixSummary(
            out,
            ["semver", "wtf"],
            { platform: "claude", values: REQUESTED },
            [],
        );
    }

    it("adds the cost of each part from the result files of the runners", () => {
        out = mkdtempSync(join(tmpdir(), "matrix-"));
        const a = "semver/output/eval-01-a/with_skill/run-1";
        const b = "semver/output/eval-02-b/with_skill/run-1";
        save(`${a}/timing.json`, timing(0.25));
        save(`${a}/grading.json`, { expectations: [] });
        save(`${a}/grading/grader/run-record.json`, call(0.08));
        save(`${a}/grading/grader-retry/run-record.json`, call(0.09));
        save(`${a}/grading/confirmer-V6-1/run-record.json`, call(0.07));
        save(`${a}/grading/confirmer-V6-2/run-record.json`, call(0.01));
        save(`${b}/timing.json`, timing(0.5));
        save(`${b}/grading.json`, { expectations: [] });
        save(`${b}/grading/grader/run-record.json`, call(0.1));
        save("semver/load.json", {
            warnings: [],
            results: [
                { query: "q1", correct: true, cost_usd: [0.03] },
                { query: "q2", correct: true, cost_usd: [0.02] },
            ],
        });
        // wtf: a run with 2 copy turns, and a load test with configurations.
        const w = "wtf/output/eval-07-c/with_skill/run-1";
        save(`${w}/copy-1/timing.json`, timing(0.125));
        save(`${w}/copy-2/timing.json`, timing(0.125));
        save(`${w}/timing.json`, timing(0.25));
        save(`${w}/grading.json`, { expectations: [] });
        save(`${w}/grading/grader/run-record.json`, call(0.5));
        save("wtf/load.json", {
            warnings: [],
            configs: {
                description: {
                    results: [{ query: "q", correct: true, cost_usd: [0.25] }],
                },
                pointer: {
                    results: [{ query: "q", correct: true, cost_usd: [0.5] }],
                },
            },
        });

        const result = summary();

        const [semver, wtf] = result.testSets;
        expect(semver?.cost.output).toBeCloseTo(0.75);
        expect(semver?.cost.graders).toBeCloseTo(0.27);
        expect(semver?.cost.confirmers).toBeCloseTo(0.08);
        expect(semver?.cost.load).toBeCloseTo(0.05);
        expect(wtf?.cost).toEqual({
            output: 0.5,
            graders: 0.5,
            confirmers: 0,
            load: 0.75,
        });
        expect(result.cost.output).toBeCloseTo(1.25);
        expect(result.cost.graders).toBeCloseTo(0.77);
        expect(result.cost.confirmers).toBeCloseTo(0.08);
        expect(result.cost.load).toBeCloseTo(0.8);
        expect(result.cost.total).toBeCloseTo(2.9);
    });

    it("gives null for a part with a run that has no cost", () => {
        out = mkdtempSync(join(tmpdir(), "matrix-"));
        const a = "semver/output/eval-01-a/with_skill/run-1";
        save(`${a}/timing.json`, timing(null));
        save(`${a}/grading.json`, { expectations: [] });
        save(`${a}/grading/grader/run-record.json`, call(null));
        save(`${a}/grading/confirmer-V6-1/run-record.json`, call(null));
        save("semver/load.json", {
            warnings: [],
            results: [{ query: "q1", correct: true, cost_usd: [null] }],
        });
        // The load test of wtf wrote no result file.
        const w = "wtf/output/eval-07-c/with_skill/run-1";
        save(`${w}/timing.json`, timing(0.25));
        save(`${w}/grading.json`, { expectations: [] });

        const result = summary();

        expect(result.testSets[0]?.cost).toEqual({
            output: null,
            graders: null,
            confirmers: null,
            load: null,
        });
        expect(result.testSets[1]?.cost).toEqual({
            output: 0.25,
            graders: 0,
            confirmers: 0,
            load: null,
        });
        expect(result.cost).toEqual({
            output: null,
            graders: null,
            confirmers: null,
            load: null,
            total: null,
        });
    });

    it("lists failed statements, runs not graded, LIMIT_HIT runs, wrong load requests, warnings, and failed runners", () => {
        out = mkdtempSync(join(tmpdir(), "matrix-"));
        const runs = "semver/output/eval-01-a";
        save(`${runs}/with_skill/run-1/timing.json`, timing(0.1));
        save(`${runs}/with_skill/run-1/grading.json`, {
            expectations: [
                { id: "V1", text: "t1", passed: true, evidence: "ok" },
                { id: "V6", text: "t6", passed: false, evidence: "no tag" },
                { text: "plain", passed: false, evidence: "wrong date" },
                { id: "19.5", text: "t", passed: null, evidence: "n/a" },
                { id: "A", text: "t", passed: false, grader: "advisory" },
            ],
        });
        save(
            `${runs}/with_skill/run-1/model-warnings.txt`,
            "WARNING eval-01-a/with_skill, grader: the model is m-2, not m-1 of the graded run\n",
        );
        save(
            "semver/output/eval-02-b/with_skill/run-1/timing.json",
            timing(0.1, { model: "m-2", effort: "unknown", subagents: [] }),
        );
        save(
            "semver/output/eval-02-b/with_skill/run-1/NOT_GRADED",
            "The script step gave the status COPY_CHANGED.\n",
        );
        save(
            "semver/output/eval-03-c/with_skill/run-1/timing.json",
            timing(0.1),
        );
        save("semver/output/eval-03-c/with_skill/run-1/LIMIT_HIT", "limit\n");
        save("semver/load.json", {
            warnings: [
                "WARNING Commit this: the model is m-2, not the requested m-1",
            ],
            results: [
                {
                    query: "q1",
                    should_trigger: true,
                    load_rate: 1,
                    correct: true,
                    cost_usd: [0.1],
                },
                {
                    query: "q2",
                    should_trigger: true,
                    load_rate: 0,
                    correct: false,
                    cost_usd: [0.1],
                },
            ],
        });
        // wtf: a copy turn hit the limit, and the load test has configurations.
        const w = "wtf/output/eval-07-c/with_skill/run-1";
        save(`${w}/copy-1/timing.json`, timing(0.1));
        save(`${w}/copy-1/LIMIT_HIT`, "limit\n");
        save(`${w}/timing.json`, timing(0.1));
        save("wtf/output/eval-08-d/with_skill/run-1/timing.json", timing(0.1));

        const result = matrixSummary(
            out,
            ["semver", "wtf"],
            { platform: "claude", values: REQUESTED },
            [{ testSet: "wtf", kind: "load", exitCode: 1 }],
        );

        const [semver, wtf] = result.testSets;
        expect(semver?.failed).toEqual([
            {
                run: "eval-01-a/with_skill/run-1",
                statement: "V6",
                evidence: "no tag",
            },
            {
                run: "eval-01-a/with_skill/run-1",
                statement: "plain",
                evidence: "wrong date",
            },
        ]);
        expect(semver?.notGraded).toEqual([
            {
                run: "eval-02-b/with_skill/run-1",
                reason: "The script step gave the status COPY_CHANGED.",
            },
        ]);
        expect(semver?.limitHit).toEqual(["eval-03-c/with_skill/run-1"]);
        expect(semver?.wrongLoad).toEqual([
            {
                id: 2,
                config: null,
                query: "q2",
                should_trigger: true,
                load_rate: 0,
            },
        ]);
        expect(semver?.warnings).toEqual([
            "WARNING eval-01-a/with_skill, grader: the model is m-2, not m-1 of the graded run",
            "WARNING eval-02-b/with_skill/run-1: the model is m-2, not the requested m-1",
            "WARNING Commit this: the model is m-2, not the requested m-1",
        ]);
        expect(semver?.errors).toEqual([]);
        expect(wtf?.limitHit).toEqual(["eval-07-c/with_skill/run-1"]);
        expect(wtf?.notGraded).toEqual([
            {
                run: "eval-08-d/with_skill/run-1",
                reason: "The run has no grading.json.",
            },
        ]);
        expect(wtf?.errors).toEqual([
            "The load runner exited with code 1. See load.log.",
        ]);
    });
});

describe("renderSummary", () => {
    const empty = {
        failed: [],
        notGraded: [],
        limitHit: [],
        wrongLoad: [],
        warnings: [],
        errors: [],
    };
    const summary: MatrixSummary = {
        platform: "claude",
        requested: { model: "m-1", effort: "medium" },
        cost: {
            output: 1.5,
            graders: 0.25,
            confirmers: 0,
            load: null,
            total: null,
        },
        testSets: [
            {
                name: "semver",
                cost: { output: 1.5, graders: 0.25, confirmers: 0, load: null },
                ...empty,
            },
            {
                name: "wtf",
                cost: { output: 0, graders: 0, confirmers: 0, load: 0.5 },
                failed: [
                    {
                        run: "eval-01-a/with_skill/run-1",
                        statement: "W1",
                        evidence: "no quote",
                    },
                ],
                notGraded: [
                    {
                        run: "eval-02-b/with_skill/run-1",
                        reason: "The script step gave the status COPY_CHANGED.",
                    },
                ],
                limitHit: ["eval-03-c/with_skill/run-1"],
                wrongLoad: [
                    {
                        id: 4,
                        config: "pointer",
                        query: "fix it",
                        should_trigger: true,
                        load_rate: 0,
                    },
                ],
                warnings: [
                    "WARNING x: the model is m-2, not the requested m-1",
                ],
                errors: ["The load runner exited with code 1. See load.log."],
            },
        ],
    };

    it("gives the cost of each part, with null for a part with no cost", () => {
        const text = renderSummary(summary);
        expect(text).toContain("Harness claude, model m-1, effort medium.");
        expect(text).toContain("| Output runs | 1.50 |");
        expect(text).toContain("| Graders | 0.25 |");
        expect(text).toContain("| Confirmers | 0.00 |");
        expect(text).toContain("| Load-test runs | null |");
        expect(text).toContain("| Total | null |");
    });

    it("lists each finding of a test set, and says when a test set has none", () => {
        const text = renderSummary(summary);
        expect(text).toContain(
            "## semver\n\nCost: output runs 1.50, graders 0.25, Confirmers 0.00, load-test runs null.\n\nNo finding.",
        );
        expect(text).toContain("- eval-01-a/with_skill/run-1: W1: no quote");
        expect(text).toContain(
            "- eval-02-b/with_skill/run-1: The script step gave the status COPY_CHANGED.",
        );
        expect(text).toContain("- eval-03-c/with_skill/run-1\n");
        expect(text).toContain(
            "- `--configs pointer --runs 3 --ids 4`: expected a load, load rate 0.00: fix it",
        );
        expect(text).toContain(
            "- WARNING x: the model is m-2, not the requested m-1",
        );
        expect(text).toContain(
            "- The load runner exited with code 1. See load.log.",
        );
    });
});
