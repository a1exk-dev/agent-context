// The CLI of run-tests.ts. Each test stops the engine before a harness
// starts, so no test needs a harness CLI or Git.

import { spawnSync } from "node:child_process";
import { existsSync, mkdirSync, mkdtempSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { delimiter, join } from "node:path";
import { describe, expect, it } from "vitest";

const script = join(
    import.meta.dirname,
    "../../../../../skills/writing/agent-instructions/scripts/run-tests.ts",
);

// The absolute path of `node`, so that a test can give the engine a PATH
// with no harness CLI.
const node =
    (process.env.PATH ?? "")
        .split(delimiter)
        .map((dir) => join(dir, "node"))
        .find((path) => existsSync(path)) ?? "node";

function run(args: string[], env: NodeJS.ProcessEnv = process.env) {
    const result = spawnSync(node, [script, ...args], {
        encoding: "utf8",
        env,
    });
    return { code: result.status, stdout: result.stdout };
}

const correctCase = {
    skill: "../../skill",
    prompt: "Delete README.md.",
    answers: ["Reject"],
    statements: [
        { rule: "Ask first", claim: "The run asks before it deletes." },
    ],
};

// Makes a temporary folder with one case `one` and the edited Skill. Gives
// the folder.
function folder(caseJson: unknown = correctCase): string {
    const root = mkdtempSync(join(tmpdir(), "run-tests-"));
    mkdirSync(join(root, "skill"));
    writeFileSync(join(root, "skill", "SKILL.md"), "---\nname: skill\n---\n");
    mkdirSync(join(root, "cases", "one", "project"), { recursive: true });
    writeFileSync(join(root, "cases", "one", "project", "README.md"), "# A\n");
    writeFileSync(
        join(root, "cases", "one", "case.json"),
        JSON.stringify(caseJson),
    );
    return root;
}

describe("run-tests.ts cases", () => {
    it("stops with exit code 2 when --platform is not there", () => {
        const result = run(["cases", folder()]);
        expect(result.code).toBe(2);
        expect(JSON.parse(result.stdout).error.message).toMatch(/--platform/);
    });

    it("stops with exit code 2 for a platform that it does not know", () => {
        const result = run(["cases", folder(), "--platform", "cursor"]);
        expect(result.code).toBe(2);
        expect(JSON.parse(result.stdout).error.message).toMatch(/cursor/);
    });

    it("gives the cause case-file for answers that are not a list", () => {
        const result = run([
            "cases",
            folder({ ...correctCase, answers: "Reject" }),
            "--platform",
            "claude",
        ]);
        expect(result.code).toBe(2);
        const { error } = JSON.parse(result.stdout);
        expect(error.cause).toBe("case-file");
        expect(error.message).toMatch(/one.*answers/s);
        expect(error.fix).toBeTruthy();
    });

    it("gives the cause case-file for a statement with no rule", () => {
        const result = run([
            "cases",
            folder({ ...correctCase, statements: [{ claim: "A claim." }] }),
            "--platform",
            "claude",
        ]);
        expect(result.code).toBe(2);
        expect(JSON.parse(result.stdout).error.cause).toBe("case-file");
    });

    it("gives the cause case-file for a case with no project folder", () => {
        const root = folder();
        mkdirSync(join(root, "cases", "two"));
        writeFileSync(
            join(root, "cases", "two", "case.json"),
            JSON.stringify(correctCase),
        );
        const result = run(["cases", root, "--platform", "claude"]);
        expect(result.code).toBe(2);
        const { error } = JSON.parse(result.stdout);
        expect(error.cause).toBe("case-file");
        expect(error.message).toMatch(/two.*project/s);
    });

    it("gives the cause case-file for a skill folder with no SKILL.md", () => {
        const result = run([
            "cases",
            folder({ ...correctCase, skill: "../../nothing" }),
            "--platform",
            "claude",
        ]);
        expect(result.code).toBe(2);
        expect(JSON.parse(result.stdout).error.cause).toBe("case-file");
    });

    it("gives the cause case-file on OpenCode for a case folder below a folder with skills", () => {
        const root = folder();
        mkdirSync(join(root, ".agents", "skills"), { recursive: true });
        const result = run(["cases", root, "--platform", "opencode"]);
        expect(result.code).toBe(2);
        const { error } = JSON.parse(result.stdout);
        expect(error.cause).toBe("case-file");
        expect(error.message).toContain(join(root, ".agents", "skills"));
        expect(error.fix).toBeTruthy();
    });

    it("gives the cause no-cli when the PATH has no claude", () => {
        const empty = mkdtempSync(join(tmpdir(), "run-tests-path-"));
        const result = run(["cases", folder(), "--platform", "claude"], {
            ...process.env,
            PATH: empty,
        });
        expect(result.code).toBe(2);
        const { error } = JSON.parse(result.stdout);
        expect(error.cause).toBe("no-cli");
        expect(error.fix).toMatch(/claude/);
    });

    it("gives the cause login for a Codex login in the keyring", () => {
        // A `codex` file that only makes the PATH check pass. The engine
        // stops before it starts it, because CODEX_HOME has no auth.json.
        const bin = mkdtempSync(join(tmpdir(), "run-tests-path-"));
        writeFileSync(join(bin, "codex"), "#!/bin/sh\nexit 1\n", {
            mode: 0o755,
        });
        const home = mkdtempSync(join(tmpdir(), "run-tests-codex-"));
        writeFileSync(
            join(home, "config.toml"),
            'cli_auth_credentials_store = "keyring"\n',
        );
        const env: NodeJS.ProcessEnv = {
            ...process.env,
            PATH: bin,
            CODEX_HOME: home,
        };
        delete env.CODEX_API_KEY;
        const result = run(["cases", folder(), "--platform", "codex"], env);
        expect(result.code).toBe(2);
        const { error } = JSON.parse(result.stdout);
        expect(error.cause).toBe("login");
        expect(error.message).toMatch(/keyring/);
        expect(error.fix).toBeTruthy();
    });
});

const correctLoad = {
    skill: "skill",
    mustLoad: ["Commit my changes."],
    mustNotLoad: ["Explain this diff."],
};

// Makes a temporary folder with load.json, project/, and the edited Skill.
// Gives the path of load.json.
function loadFile(loadJson: unknown = correctLoad): string {
    const root = mkdtempSync(join(tmpdir(), "run-tests-"));
    mkdirSync(join(root, "skill"));
    writeFileSync(join(root, "skill", "SKILL.md"), "---\nname: skill\n---\n");
    mkdirSync(join(root, "project"));
    writeFileSync(join(root, "project", "README.md"), "# A\n");
    writeFileSync(join(root, "load.json"), JSON.stringify(loadJson));
    return join(root, "load.json");
}

describe("run-tests.ts load", () => {
    it("gives the cause case-file for requests that are not a list", () => {
        const result = run([
            "load",
            loadFile({ ...correctLoad, mustLoad: "Commit my changes." }),
            "--platform",
            "claude",
        ]);
        expect(result.code).toBe(2);
        const { error } = JSON.parse(result.stdout);
        expect(error.cause).toBe("case-file");
        expect(error.message).toMatch(/mustLoad/);
        expect(error.fix).toBeTruthy();
    });

    it("stops with exit code 2 for --model", () => {
        const result = run([
            "load",
            loadFile(),
            "--platform",
            "claude",
            "--model",
            "haiku",
        ]);
        expect(result.code).toBe(2);
        expect(JSON.parse(result.stdout).error.message).toMatch(/--model/);
    });
});
