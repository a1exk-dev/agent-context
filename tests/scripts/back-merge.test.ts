import { describe, expect, it } from "vitest";
import {
    conflictError,
    mergeDecision,
    prAction,
} from "../../scripts/back-merge.ts";

describe("prAction", () => {
    const actions = [
        {
            name: "no open back-merge PR",
            openPrs: [],
            expected: { kind: "create" },
        },
        {
            name: "one open back-merge PR",
            openPrs: [12],
            expected: { kind: "update", number: 12 },
        },
    ] as const;

    it.for(actions)("$name", ({ openPrs, expected }) => {
        expect(prAction([...openPrs])).toEqual(expected);
    });
});

describe("mergeDecision", () => {
    const decisions = [
        {
            name: "mergeability unknown",
            mergeable: "UNKNOWN",
            ownerMerged: true,
            expected: "wait",
        },
        {
            name: "conflict, owner merged",
            mergeable: "CONFLICTING",
            ownerMerged: true,
            expected: "conflict",
        },
        {
            name: "conflict, other actor merged",
            mergeable: "CONFLICTING",
            ownerMerged: false,
            expected: "conflict",
        },
        {
            name: "mergeable, owner merged",
            mergeable: "MERGEABLE",
            ownerMerged: true,
            expected: "auto-merge",
        },
        {
            name: "mergeable, other actor merged",
            mergeable: "MERGEABLE",
            ownerMerged: false,
            expected: "leave",
        },
    ] as const;

    it.for(decisions)("$name", ({ mergeable, ownerMerged, expected }) => {
        expect(mergeDecision(mergeable, ownerMerged)).toBe(expected);
    });
});

describe("conflictError", () => {
    it("names the PR and the fix branch in a workflow error annotation", () => {
        const error = conflictError("1.2.1", 12);
        expect(error).toMatch(/^::error::The back-merge PR #12 /);
        expect(error).toContain("make bugfix/back-merge-v1.2.1 from");
        expect(error).toContain("Close the automatic PR #12.");
    });
});
