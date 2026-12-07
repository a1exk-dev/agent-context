import { mkdtempSync, readFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { loadVerdict, writeTiming } from "./lib.ts";

describe("loadVerdict", () => {
    it("is correct when a should-load request loads in half or more runs", () => {
        expect(loadVerdict([true, false], true)).toEqual({
            load_rate: 0.5,
            correct: true,
        });
    });

    it("is wrong when a should-load request loads in fewer than half", () => {
        expect(loadVerdict([true, false, false], true)).toEqual({
            load_rate: 1 / 3,
            correct: false,
        });
    });

    it("is correct when a should-not-load request loads in fewer than half", () => {
        expect(loadVerdict([false, false, true], false)).toEqual({
            load_rate: 1 / 3,
            correct: true,
        });
    });

    it("is wrong when a should-not-load request loads in half or more", () => {
        expect(loadVerdict([true, false], false)).toEqual({
            load_rate: 0.5,
            correct: false,
        });
    });
});

describe("writeTiming", () => {
    it("writes the duration fields, then the extra fields, to timing.json", () => {
        const runDir = mkdtempSync(join(tmpdir(), "timing-"));
        writeTiming(runDir, 1234, 12.3456, { work_dir: "/work" });
        expect(
            JSON.parse(readFileSync(join(runDir, "timing.json"), "utf8")),
        ).toEqual({
            total_tokens: 1234,
            duration_ms: 12345,
            total_duration_seconds: 12.3,
            work_dir: "/work",
        });
    });
});
