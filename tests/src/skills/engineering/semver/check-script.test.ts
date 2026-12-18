import { spawnSync } from "node:child_process";
import {
    chmodSync,
    mkdtempSync,
    readdirSync,
    readFileSync,
    rmSync,
    writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { describe, expect, it, onTestFinished } from "vitest";

const root = join(import.meta.dirname, "../../../../..");
const skillFolder = join(root, "src/skills/engineering/semver");
const script = join(skillFolder, "scripts/check.sh");

// The check container has no Git. A fake `git` first on PATH answers the 3
// Git commands of the script: `check-ref-format --branch` accepts each name
// without `..`, `tag --list` prints FAKE_TAGS, and `merge-base --is-ancestor`
// gives exit code 0 for each "<commit> <branch>" line of FAKE_ANCESTORS, and
// 128 for the commit `missing`.
const FAKE_GIT = `#!/bin/sh
case "$1" in
check-ref-format)
    case "$3" in *..*) echo "fatal: '$3' is not a valid branch name" >&2; exit 128 ;; esac
    printf '%s\\n' "$3" ;;
tag) printf '%s' "$FAKE_TAGS" ;;
merge-base)
    [ "$2" = --is-ancestor ] || exit 99
    [ "$3" = missing ] && { echo "fatal: Not a valid object name missing" >&2; exit 128; }
    printf '%s\n' "$FAKE_ANCESTORS" | grep -qxF "$3 $4" ;;
*) exit 99 ;;
esac
`;

function run(args: readonly string[], tags = "", ancestors = "") {
    const fakeBin = mkdtempSync(join(tmpdir(), "semver-check-"));
    onTestFinished(() => rmSync(fakeBin, { recursive: true, force: true }));
    writeFileSync(join(fakeBin, "git"), FAKE_GIT);
    chmodSync(join(fakeBin, "git"), 0o755);
    const result = spawnSync("sh", [script, ...args], {
        encoding: "utf8",
        env: {
            ...process.env,
            PATH: `${fakeBin}:${process.env.PATH}`,
            FAKE_TAGS: tags,
            FAKE_ANCESTORS: ancestors,
        },
    });
    return {
        code: result.status,
        stdout: result.stdout,
        stderr: result.stderr,
    };
}

describe("check.sh version", () => {
    it.for([
        "1.2.3",
        "1.2.3-rc.1+build.5",
        "0.0.0",
        "1.0.0-alpha-1.0.x7",
        "1.0.0+20130313144700",
    ])("accepts %j", (version) => {
        const result = run(["version", version]);
        expect(result.code).toBe(0);
        expect(result.stdout).toMatch(/^valid: /);
    });

    const rejected = [
        { name: "leading zero", version: "01.2.3", reason: /leading zero/ },
        { name: "no patch", version: "1.2", reason: /X\.Y\.Z/ },
        { name: "v prefix", version: "v1.2.3", reason: /no `v`/ },
        {
            name: "leading zero in the pre-release",
            version: "1.2.3-rc.01",
            reason: /pre-release.*leading zero/,
        },
        {
            name: "empty pre-release part",
            version: "1.2.3-rc..1",
            reason: /pre-release.*empty/,
        },
        {
            name: "_ in the build metadata",
            version: "1.2.3+build_5",
            reason: /build metadata/,
        },
        { name: "x as the patch", version: "1.2.x", reason: /X\.Y\.Z/ },
        { name: "empty version", version: "", reason: /X\.Y\.Z/ },
    ] as const;

    it.for(rejected)("rejects: $name", ({ version, reason }) => {
        const result = run(["version", version]);
        expect(result.code).toBe(1);
        expect(result.stdout).toMatch(/^invalid: /);
        expect(result.stdout).toMatch(reason);
    });
});

describe("check.sh branch", () => {
    it.for([
        "release/1.3.0",
        "hotfix/login",
        "feature/x",
        "bugfix/login-crash",
    ])("accepts %j", (name) => {
        const result = run(["branch", name]);
        expect(result.code).toBe(0);
        expect(result.stdout).toMatch(/^valid: /);
    });

    const rejected = [
        {
            name: "release with no patch",
            branch: "release/1.3",
            reason: /X\.Y\.Z/,
        },
        {
            name: "release with a pre-release",
            branch: "release/1.3.0-rc.1",
            reason: /X\.Y\.Z/,
        },
        {
            name: "hotfix with a version",
            branch: "hotfix/1.2.1",
            reason: /no version/,
        },
        {
            name: "no name after the prefix",
            branch: "feature/",
            reason: /no name after/,
        },
        {
            name: "unknown prefix",
            branch: "support/x",
            reason: /feature\/, bugfix\/, release\/, or hotfix\//,
        },
        {
            name: "no prefix",
            branch: "main",
            reason: /feature\/, bugfix\/, release\/, or hotfix\//,
        },
        {
            name: "invalid Git name",
            branch: "feature/a..b",
            reason: /git check-ref-format/,
        },
    ] as const;

    it.for(rejected)("rejects: $name", ({ branch, reason }) => {
        const result = run(["branch", branch]);
        expect(result.code).toBe(1);
        expect(result.stdout).toMatch(/^invalid: /);
        expect(result.stdout).toMatch(reason);
    });
});

describe("check.sh release", () => {
    const tags = "v1.0.0\nv1.10.0\nv1.9.0\nv2.0.0-rc.1\nother\n";

    const accepted = [
        {
            name: "version above the last release tag",
            version: "1.11.0",
            prefix: "v",
            tags,
            stdout: /^valid: .*1\.10\.0/,
        },
        {
            name: "Tag prefix none",
            version: "1.3.0",
            prefix: "none",
            tags: "1.2.0\nv2.0.0\n",
            stdout: /^valid: .*1\.2\.0/,
        },
        {
            name: "no release tag",
            version: "0.1.0",
            prefix: "v",
            tags: "other\n",
            stdout: /^valid: .*no release tag/,
        },
    ] as const;

    it.for(accepted)("accepts: $name", ({ version, prefix, tags, stdout }) => {
        const result = run(["release", version, prefix], tags);
        expect(result.code).toBe(0);
        expect(result.stdout).toMatch(stdout);
    });

    const rejected = [
        {
            name: "below the last release",
            version: "1.9.5",
            tags,
            reason: /not above the last release 1\.10\.0/,
        },
        {
            name: "equal to the last release",
            version: "1.10.0",
            tags,
            reason: /not above the last release 1\.10\.0/,
        },
        { name: "no patch", version: "1.3", tags, reason: /X\.Y\.Z/ },
        {
            name: "pre-release",
            version: "1.11.0-rc.1",
            tags,
            reason: /X\.Y\.Z/,
        },
        { name: "v prefix", version: "v1.11.0", tags, reason: /no `v`/ },
        {
            name: "below a single release tag",
            version: "1.1.0",
            tags: "v1.2.0\n",
            reason: /not above the last release 1\.2\.0/,
        },
    ] as const;

    it.for(rejected)("rejects: $name", ({ version, tags, reason }) => {
        const result = run(["release", version, "v"], tags);
        expect(result.code).toBe(1);
        expect(result.stdout).toMatch(/^invalid: /);
        expect(result.stdout).toMatch(reason);
    });
});

describe("check.sh ancestor", () => {
    const verdicts = [
        {
            name: "branch contains the commit",
            branch: "origin/develop",
            code: 0,
            stdout: /^valid: origin\/develop contains v1\.2\.0/,
        },
        {
            name: "branch does not contain the commit",
            branch: "HEAD",
            code: 1,
            stdout: /^invalid: HEAD does not contain v1\.2\.0/,
        },
    ] as const;

    it.for(verdicts)("$name", ({ branch, code, stdout }) => {
        const result = run(
            ["ancestor", "v1.2.0", branch],
            "",
            "v1.2.0 origin/develop",
        );
        expect(result.code).toBe(code);
        expect(result.stdout).toMatch(stdout);
    });

    it("exits 2 when Git cannot find the commit", () => {
        const result = run(["ancestor", "missing", "HEAD"]);
        expect(result.code).toBe(2);
        expect(result.stdout).toBe("");
        expect(result.stderr).toMatch(/merge-base/);
    });
});

describe("check.sh usage", () => {
    it.each([
        [[]],
        [["size", "1.2.3"]],
        [["version"]],
        [["release", "1.2.3"]],
        [["release", "1.2.3", "x"]],
        [["ancestor", "abc"]],
    ])("exits 2 for %j", (args) => {
        const result = run(args);
        expect(result.code).toBe(2);
        expect(result.stdout).toBe("");
        expect(result.stderr).toMatch(/usage/);
    });
});

describe("the semver Skill works alone", () => {
    // The Skill folders of this repo, and the Skills that a project can
    // install next to this Skill.
    const otherSkills = [
        "common-changelog",
        ...readdirSync(join(root, "src/skills"), { withFileTypes: true })
            .filter((entry) => entry.isDirectory())
            .flatMap((category) =>
                readdirSync(join(root, "src/skills", category.name)),
            ),
    ].filter((name) => name !== "semver");

    const instructions = readdirSync(skillFolder, { recursive: true })
        .map(String)
        .filter((path) => path.endsWith(".md"));

    it("finds SKILL.md and other Skills to look for", () => {
        expect(instructions).toContain("SKILL.md");
        expect(otherSkills).toContain("git-commit");
    });

    it.each(instructions)("%s names no other Skill", (path) => {
        const text = readFileSync(join(skillFolder, path), "utf8");
        const named = otherSkills.filter((name) =>
            new RegExp(`(^|[^\\w-])${name}($|[^\\w-])`, "i").test(text),
        );
        expect(named).toEqual([]);
    });
});
