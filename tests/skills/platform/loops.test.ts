import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, describe, expect, it } from "vitest";
import type { Adapter } from "./adapter.ts";
import {
    ADAPTERS,
    loadResults,
    loadRun,
    loadStop,
    outputRun,
    outputRuns,
    type RunContext,
    readEvalsIn,
    summarize,
} from "./loops.ts";
import type { RunRecord, ToolKind } from "./run-record.ts";

type Test = { id: number; name: string; assertions: string[] };

describe("ADAPTERS", () => {
    it("has the adapters of the 3 harnesses", () => {
        expect(
            Object.entries(ADAPTERS).map(([key, adapter]) => [
                key,
                adapter.platform,
            ]),
        ).toEqual([
            ["claude", "claude"],
            ["codex", "codex"],
            ["opencode", "opencode"],
        ]);
    });
});

describe("outputRuns", () => {
    it("runs only with_skill when the Operator gives no --configs", () => {
        expect(outputRuns([1, 2], undefined)).toEqual([
            { ev: 1, config: "with_skill" },
            { ev: 2, config: "with_skill" },
        ]);
    });

    it("runs the baseline with --configs with_skill,without_skill", () => {
        expect(outputRuns([1], "with_skill,without_skill")).toEqual([
            { ev: 1, config: "with_skill" },
            { ev: 1, config: "without_skill" },
        ]);
    });
});

describe("readEvalsIn", () => {
    let dir = "";
    afterEach(() => rmSync(dir, { recursive: true, force: true }));

    function write(): void {
        dir = mkdtempSync(join(tmpdir(), "evals-"));
        writeFileSync(
            join(dir, "evals.json"),
            JSON.stringify({
                common_assertions: ["[C1] common"],
                evals: [
                    { id: 1, name: "a", assertions: ["[1.1] own"] },
                    { id: 2, name: "b", assertions: [] },
                    { id: 3, name: "c", assertions: ["[3.1] own"] },
                ],
            }),
        );
    }

    it("puts the common statements before the statements of each test", () => {
        write();
        expect(readEvalsIn(dir, "1")).toEqual([
            { id: 1, name: "a", assertions: ["[C1] common", "[1.1] own"] },
        ]);
    });

    it("reads the tests of the given ids, or all tests with no ids", () => {
        write();
        expect(readEvalsIn<Test>(dir, "1,3").map((ev) => ev.name)).toEqual([
            "a",
            "c",
        ]);
        expect(readEvalsIn<Test>(dir, "").map((ev) => ev.name)).toEqual([
            "a",
            "b",
            "c",
        ]);
    });
});

describe("loadResults", () => {
    it("gives the verdict and the first 4 tools of each request", () => {
        const requests = [
            { query: "commit this", should_trigger: true, steps: ["true"] },
            { query: "what time is it", should_trigger: false },
        ];
        const calls = ["a", "b", "c", "d", "e"];
        const outcomes = [
            { hit: true, calls, costUsd: 0.04 },
            { hit: false, calls: ["a"], costUsd: 0.05 },
            { hit: true, calls: ["a"], costUsd: null },
            { hit: false, calls: [], costUsd: 0.06 },
        ];
        expect(loadResults(requests, outcomes, 2)).toEqual({
            summary: { correct: 1, total: 2 },
            results: [
                {
                    query: "commit this",
                    should_trigger: true,
                    load_rate: 0.5,
                    correct: true,
                    first_tools: [["a", "b", "c", "d"], ["a"]],
                    cost_usd: [0.04, 0.05],
                },
                {
                    query: "what time is it",
                    should_trigger: false,
                    load_rate: 0.5,
                    correct: false,
                    first_tools: [["a"], []],
                    cost_usd: [null, 0.06],
                },
            ],
        });
    });

    it("uses the verdict of the test set when it gives one", () => {
        const requests = [{ query: "/wtf", should_trigger: true }];
        const outcomes = [
            { hit: true, calls: [], costUsd: null },
            { hit: false, calls: [], costUsd: null },
        ];
        const each = (hits: boolean[], shouldTrigger: boolean) => ({
            load_rate: hits.filter(Boolean).length / hits.length,
            correct: hits.every((hit) => hit === shouldTrigger),
        });
        expect(loadResults(requests, outcomes, 2).summary.correct).toBe(1);
        expect(loadResults(requests, outcomes, 2, each).summary.correct).toBe(
            0,
        );
    });
});

describe("loadStop", () => {
    const record = (kinds: ToolKind[]): RunRecord => ({
        platform: "claude",
        model: null,
        effort: "unknown",
        steps: [
            { kind: "text", text: "Let me look." },
            ...kinds.map((kind, i) => ({
                kind,
                id: `call-${i}`,
                rawName: "x",
                input: {},
                output: null,
                error: false,
            })),
        ],
        subagents: [],
        lastMessage: "",
        tokens: { input: 0, output: 0, cacheRead: 0, cacheWrite: 0 },
        costUsd: null,
        outcome: "error",
    });

    it("stops at the first skill-load step that has its result", () => {
        expect(loadStop(record(["shell", "read"]))).toBe(false);
        const load = record(["shell", "skill-load"]);
        expect(loadStop(load)).toBe(false);
        const [, , step] = load.steps;
        if (step && step.kind !== "text") step.output = "Launching skill";
        expect(loadStop(load)).toBe(true);
    });

    it("stops at a refused skill-load step, so that the decision sees the error", () => {
        const load = record(["skill-load"]);
        const [, step] = load.steps;
        if (step && step.kind !== "text") {
            step.output = "Skill wtf cannot be used";
            step.error = true;
        }
        expect(loadStop(load)).toBe(true);
    });

    it("stops after 8 tool calls of the main agent", () => {
        expect(loadStop(record(Array(7).fill("shell")))).toBe(false);
        expect(loadStop(record(Array(8).fill("shell")))).toBe(true);
    });
});

describe("summarize", () => {
    it("gives the raw name, and for a shell command its first 60 characters", () => {
        const step = {
            kind: "shell" as const,
            id: "1",
            rawName: "Bash",
            input: { command: "x".repeat(70) },
            output: null,
            error: false,
        };
        expect(summarize(step)).toBe(`Bash: ${"x".repeat(60)}`);
        expect(summarize({ ...step, input: {} })).toBe("Bash");
    });
});

describe("the cost of each run", () => {
    let dir = "";
    afterEach(() => rmSync(dir, { recursive: true, force: true }));

    const record = (costUsd: number | null): RunRecord => ({
        platform: "claude",
        model: "claude-opus-5-5",
        effort: "unknown",
        steps: [],
        subagents: [],
        lastMessage: "Done.",
        tokens: { input: 1, output: 2, cacheRead: 3, cacheWrite: 4 },
        costUsd,
        outcome: "completed",
    });
    // The adapter is the boundary to the harness: this one gives a fixed
    // record and starts no harness.
    const context = (costUsd: number | null): RunContext => ({
        adapter: {
            platform: "claude",
            run: async () => record(costUsd),
        } as unknown as Adapter,
        values: { model: "claude-opus-5-5", effort: "medium" },
        timeoutSeconds: 60,
    });
    const request = {
        prompt: "commit this",
        work: "/work",
        skill: "git-commit",
        force: false,
        env: {},
    };

    it("writes the cost of an output run to timing.json, or null with no cost", async () => {
        dir = mkdtempSync(join(tmpdir(), "cost-"));
        const timing = async (costUsd: number | null) => {
            const runDir = join(dir, String(costUsd));
            await outputRun(context(costUsd), request, runDir);
            return JSON.parse(
                readFileSync(join(runDir, "timing.json"), "utf8"),
            );
        };
        expect((await timing(0.21)).cost_usd).toBe(0.21);
        expect((await timing(null)).cost_usd).toBeNull();
    });

    it("gives the cost of a load-test run", async () => {
        dir = mkdtempSync(join(tmpdir(), "cost-"));
        const work = join(dir, "project");
        const run = await loadRun(
            context(0.07),
            { ...request, work },
            () => true,
        );
        expect(run.costUsd).toBe(0.07);
    });
});
