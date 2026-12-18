import { describe, expect, it } from "vitest";
import { nextVersion } from "../../scripts/release-version.ts";

describe("nextVersion", () => {
    const versions = [
        {
            name: "release, no tag",
            headRef: "release/0.1.0",
            tags: [],
            expected: "0.1.0",
        },
        {
            name: "release above the latest tag",
            headRef: "release/1.10.0",
            tags: ["v1.9.0", "v1.2.0"],
            expected: "1.10.0",
        },
        {
            name: "hotfix after a release tag",
            headRef: "hotfix/x",
            tags: ["v1.1.0", "v1.2.0"],
            expected: "1.2.1",
        },
        {
            name: "hotfix after a hotfix tag",
            headRef: "hotfix/y",
            tags: ["v1.2.0", "v1.2.1"],
            expected: "1.2.2",
        },
    ] as const;

    it.for(versions)("$name", ({ headRef, tags, expected }) => {
        expect(nextVersion(headRef, [...tags])).toBe(expected);
    });

    const failures = [
        {
            name: "release equal to the latest tag",
            headRef: "release/1.2.0",
            tags: ["v1.1.0", "v1.2.0"],
            message: "release/1.2.0 must be above the latest tag v1.2.0",
        },
        {
            name: "release below the latest tag",
            headRef: "release/1.9.0",
            tags: ["v1.10.0", "v1.2.0"],
            message: "release/1.9.0 must be above the latest tag v1.10.0",
        },
        {
            name: "hotfix, no tag",
            headRef: "hotfix/x",
            tags: [],
            message: "No v<semver> tag on main; merge a release/X.Y.Z first",
        },
        {
            name: "feature branch",
            headRef: "feature/x",
            tags: ["v1.2.0"],
            message: "feature/x is not a release/X.Y.Z or hotfix/<name> branch",
        },
        {
            name: "release without a full X.Y.Z",
            headRef: "release/1.2",
            tags: ["v1.2.0"],
            message:
                "release/1.2 is not a release/X.Y.Z or hotfix/<name> branch",
        },
        {
            name: "develop",
            headRef: "develop",
            tags: ["v1.2.0"],
            message: "develop is not a release/X.Y.Z or hotfix/<name> branch",
        },
    ] as const;

    it.for(failures)("fails: $name", ({ headRef, tags, message }) => {
        expect(() => nextVersion(headRef, [...tags])).toThrow(message);
    });
});
