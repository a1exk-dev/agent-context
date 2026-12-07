import { describe, expect, it } from "vitest";
import type { RunRecord, Step } from "../../platform/run-record.ts";
import { OUTPUT_TEST } from "./eval-lib.ts";
import { loadDecision } from "./run-load-test.ts";

// The text after the request of each output-test run (#211): no review
// rounds, and the reader test with its vote, which review.md skips for a list
// file (#284). The adapter forces the Skill, so the text does not name it.
const EVAL_TEXT =
    'This run is an output test of the skill, so do not do the review rounds of the self-check. Do not start a loading, ASD-STE100, or ISO 24495-1 reviewer or a confirmer for a reviewer, and do not do their review checks yourself. In place of the review rounds, make the round folder with `mktemp -d` and do the check in "After the last review round" of `references/review.md` on your changes. Then do the reader test with its vote, as `references/review.md` tells you. `references/review.md` skips the reader test for a list file. After each reader-test round, do the check in "After the last review round" on your corrections in place of a new review round.';

describe("OUTPUT_TEST", () => {
    it("tells an output-test run to skip the review rounds and do the reader test as review.md tells", () => {
        expect(OUTPUT_TEST).toBe(EVAL_TEXT);
    });
});

describe("loadDecision", () => {
    const call = (kind: "read" | "skill-load"): Step => ({
        kind,
        id: "",
        rawName: "",
        input: {},
        output: "",
        error: false,
    });
    const record = (steps: Step[]) => ({ steps }) as RunRecord;

    it("counts a skill-load step in the first 8 tool calls", () => {
        const steps = [...Array(7).fill(call("read")), call("skill-load")];
        expect(loadDecision(record(steps))).toBe(true);
    });

    it("does not count a skill-load step after 8 tool calls", () => {
        const steps = [...Array(8).fill(call("read")), call("skill-load")];
        expect(loadDecision(record(steps))).toBe(false);
    });
});
