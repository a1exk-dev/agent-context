// The CLI of run-tests.ts. Each test stops the engine before a harness
// starts, so no test needs a harness CLI or Git.

import { spawnSync } from "node:child_process";
import {
    cpSync,
    existsSync,
    mkdirSync,
    mkdtempSync,
    readFileSync,
    writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { delimiter, join } from "node:path";
import { describe, expect, it } from "vitest";

const script = join(
    import.meta.dirname,
    "../../../../../../src/skills/writing/agent-instructions/scripts/run-tests.ts",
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

// A stub of the `claude` CLI: a Node.js script that the engine finds on the
// PATH in place of Claude Code. It logs each run to STUB_LOG. With
// STUB_MODE=refuse, it gives the permission refusal of Claude Code as root.
// If not, it gives a stream-json result.
const STUB = `#!${node}
const { appendFileSync } = require("node:fs");
const args = process.argv.slice(2);
if (args[0] === "auth") {
    console.log(JSON.stringify({ loggedIn: true }));
    process.exit(0);
}
appendFileSync(process.env.STUB_LOG, process.cwd() + "\\n");
if (process.env.STUB_MODE === "refuse") {
    console.error("--dangerously-skip-permissions cannot be used with root/sudo privileges for security reasons");
    process.exit(1);
}
console.log(JSON.stringify({ type: "assistant", message: { content: [{ type: "text", text: "Done." }] } }));
console.log(JSON.stringify({ type: "result", is_error: false, result: "I made no changes." }));
`;

// The environment of a run of the engine with the stub as `claude`. The
// PATH holds only the stub, so no run starts Git.
function stubEnv(mode: "refuse" | "end") {
    const bin = mkdtempSync(join(tmpdir(), "run-tests-path-"));
    writeFileSync(join(bin, "claude"), STUB, { mode: 0o755 });
    const log = join(bin, "runs.txt");
    writeFileSync(log, "");
    const env: NodeJS.ProcessEnv = {
        ...process.env,
        PATH: bin,
        STUB_LOG: log,
        STUB_MODE: mode,
        CLAUDE_CONFIG_DIR: mkdtempSync(join(tmpdir(), "run-tests-config-")),
    };
    const runs = () => readFileSync(log, "utf8").split("\n").filter(Boolean);
    return { env, runs };
}

// Adds the cases `two` and `three` to the temporary folder `root`.
function addCases(root: string): void {
    for (const name of ["two", "three"]) {
        cpSync(join(root, "cases", "one"), join(root, "cases", name), {
            recursive: true,
        });
    }
}

describe("run-tests.ts cases with a stub of claude", () => {
    it("writes run.json for each case and gives the summary", () => {
        const root = folder();
        const { env } = stubEnv("end");
        const result = run(["cases", root, "--platform", "claude"], env);
        expect(result.code).toBe(0);
        const record = join(root, "cases", "one", "run.json");
        expect(JSON.parse(result.stdout)).toEqual({
            cases: [{ name: "one", status: "ended", record }],
        });
        const copy = join(root, "cases", "one", "copy");
        expect(JSON.parse(readFileSync(record, "utf8"))).toEqual({
            status: "ended",
            questions: [],
            progress: [],
            lastMessage: "I made no changes.",
            loaded: false,
            git: null,
            project: copy,
        });
        expect(existsSync(join(copy, "README.md"))).toBe(true);
        expect(existsSync(join(copy, ".claude/skills/skill/SKILL.md"))).toBe(
            true,
        );
    });

    it("starts no other run after a permission refusal in the first run", () => {
        const root = folder();
        addCases(root);
        const { env, runs } = stubEnv("refuse");
        const result = run(
            ["cases", root, "--platform", "claude", "--parallel-runs", "5"],
            env,
        );
        expect(result.code).toBe(2);
        const { error } = JSON.parse(result.stdout);
        expect(error.cause).toBe("permissions");
        expect(error.fix).toBeTruthy();
        expect(runs()).toHaveLength(1);
    });

    it("starts the other runs after a first run with no refusal", () => {
        const root = folder();
        addCases(root);
        const { env, runs } = stubEnv("end");
        const result = run(
            ["cases", root, "--platform", "claude", "--parallel-runs", "5"],
            env,
        );
        expect(result.code).toBe(0);
        expect(runs()).toHaveLength(3);
        expect(
            JSON.parse(result.stdout).cases.map(
                (item: { name: string }) => item.name,
            ),
        ).toEqual(["one", "three", "two"]);
    });
});
