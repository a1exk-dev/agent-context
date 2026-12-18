import { describe, expect, it } from "vitest";
import { isAllowedSource } from "../../scripts/check-source-branch.ts";

const repo = "a1exk-dev/agent-context";

describe("isAllowedSource", () => {
    const sources = [
        {
            name: "release/X.Y.Z from this repo",
            headRef: "release/1.2.0",
            headRepo: repo,
            expected: true,
        },
        {
            name: "hotfix/<name> from this repo",
            headRef: "hotfix/x",
            headRepo: repo,
            expected: true,
        },
        {
            name: "release without a full X.Y.Z",
            headRef: "release/1.2",
            headRepo: repo,
            expected: false,
        },
        {
            name: "feature branch",
            headRef: "feature/x",
            headRepo: repo,
            expected: false,
        },
        {
            name: "release from a fork",
            headRef: "release/1.2.0",
            headRepo: "someone/agent-context",
            expected: false,
        },
    ] as const;

    it.for(sources)("$name", ({ headRef, headRepo, expected }) => {
        expect(isAllowedSource(headRef, headRepo, repo)).toBe(expected);
    });
});
