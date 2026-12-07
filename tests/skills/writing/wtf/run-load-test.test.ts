import { spawnSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { HERE } from "./eval-lib.ts";
import { eachRun, type WtfLoadRequest } from "./run-load-test.ts";

describe("the load requests", () => {
    it("hold 10 or more plain requests and the call of the Operator", () => {
        const requests = JSON.parse(
            readFileSync(join(HERE, "load-requests.json"), "utf8"),
        ) as WtfLoadRequest[];
        const loads = requests.filter((r) => r.should_trigger);
        expect(loads).toEqual([
            { query: "", call: true, should_trigger: true },
        ]);
        expect(requests.length - loads.length).toBeGreaterThanOrEqual(10);
    });
});

describe("eachRun", () => {
    it("is correct only when no run of a plain request loads wtf", () => {
        expect(eachRun([false, false, false], false).correct).toBe(true);
        expect(eachRun([false, true, false], false).correct).toBe(false);
    });

    it("is correct only when each run of the call loads wtf", () => {
        expect(eachRun([true, true, true], true).correct).toBe(true);
        expect(eachRun([true, false, true], true).correct).toBe(false);
    });
});

describe("the runner", () => {
    const run = (...args: string[]) =>
        spawnSync(
            "bun",
            [join(import.meta.dirname, "run-load-test.ts"), ...args],
            { encoding: "utf8" },
        );

    it("refuses more than 5 runs at the same time", () => {
        const result = run("--out", "unused.json", "--jobs", "6");
        expect(result.status).toBe(2);
        expect(result.stderr).toContain("--jobs must be 1 to 5");
    });

    it("refuses an unknown platform", () => {
        const result = run("--out", "unused.json", "--platform", "cursor");
        expect(result.status).toBe(2);
        expect(result.stderr).toContain("claude, codex, or opencode");
    });
});
