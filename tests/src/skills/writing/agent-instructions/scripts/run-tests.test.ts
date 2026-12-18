// The CLI of run-tests.ts. Each test stops the engine before a harness
// starts, so no test needs a harness CLI or Git.

import { spawnSync } from "node:child_process";
import {
    cpSync,
    existsSync,
    mkdirSync,
    mkdtempSync,
    readFileSync,
    rmSync,
    writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { delimiter, join } from "node:path";
import { describe, expect, it, onTestFinished } from "vitest";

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

// Makes a temporary folder and deletes it at the end of the test.
function temp(prefix: string): string {
    const path = mkdtempSync(join(tmpdir(), prefix));
    onTestFinished(() => rmSync(path, { recursive: true, force: true }));
    return path;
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
    const root = temp("run-tests-");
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
    const failures = [
        {
            name: "no --platform",
            start: () => ({
                args: ["cases", folder()],
                env: process.env,
                error: {
                    cause: "usage",
                    message: expect.stringMatching(/--platform/),
                },
            }),
        },
        {
            name: "unknown platform",
            start: () => ({
                args: ["cases", folder(), "--platform", "cursor"],
                env: process.env,
                error: {
                    cause: "usage",
                    message: expect.stringMatching(/cursor/),
                },
            }),
        },
        {
            name: "answers not a list",
            start: () => ({
                args: [
                    "cases",
                    folder({ ...correctCase, answers: "Reject" }),
                    "--platform",
                    "claude",
                ],
                env: process.env,
                error: {
                    cause: "case-file",
                    message: expect.stringMatching(/one.*answers/s),
                    fix: expect.stringMatching(/./),
                },
            }),
        },
        {
            name: "statement with no rule",
            start: () => ({
                args: [
                    "cases",
                    folder({
                        ...correctCase,
                        statements: [{ claim: "A claim." }],
                    }),
                    "--platform",
                    "claude",
                ],
                env: process.env,
                error: { cause: "case-file" },
            }),
        },
        {
            name: "case with no project folder",
            start: () => {
                const root = folder();
                mkdirSync(join(root, "cases", "two"));
                writeFileSync(
                    join(root, "cases", "two", "case.json"),
                    JSON.stringify(correctCase),
                );
                return {
                    args: ["cases", root, "--platform", "claude"],
                    env: process.env,
                    error: {
                        cause: "case-file",
                        message: expect.stringMatching(/two.*project/s),
                    },
                };
            },
        },
        {
            name: "skill folder with no SKILL.md",
            start: () => ({
                args: [
                    "cases",
                    folder({ ...correctCase, skill: "../../nothing" }),
                    "--platform",
                    "claude",
                ],
                env: process.env,
                error: { cause: "case-file" },
            }),
        },
        {
            name: "OpenCode below a skills folder",
            start: () => {
                const root = folder();
                mkdirSync(join(root, ".agents", "skills"), { recursive: true });
                return {
                    args: ["cases", root, "--platform", "opencode"],
                    env: process.env,
                    error: {
                        cause: "case-file",
                        message: expect.stringContaining(
                            join(root, ".agents", "skills"),
                        ),
                        fix: expect.stringMatching(/./),
                    },
                };
            },
        },
        {
            name: "no claude on the PATH",
            start: () => ({
                args: ["cases", folder(), "--platform", "claude"],
                env: { ...process.env, PATH: temp("run-tests-path-") },
                error: {
                    cause: "no-cli",
                    fix: expect.stringMatching(/claude/),
                },
            }),
        },
        {
            name: "Codex login in the keyring",
            start: () => {
                // A `codex` file that only makes the PATH check pass. The
                // engine stops before it starts it, because CODEX_HOME has
                // no auth.json.
                const bin = temp("run-tests-path-");
                writeFileSync(join(bin, "codex"), "#!/bin/sh\nexit 1\n", {
                    mode: 0o755,
                });
                const home = temp("run-tests-codex-");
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
                return {
                    args: ["cases", folder(), "--platform", "codex"],
                    env,
                    error: {
                        cause: "login",
                        message: expect.stringMatching(/keyring/),
                        fix: expect.stringMatching(/./),
                    },
                };
            },
        },
    ] as const;

    it.for(failures)("$name", ({ start }) => {
        const { args, env, error } = start();
        const result = run([...args], env);
        expect(result.code).toBe(2);
        expect(JSON.parse(result.stdout)).toMatchObject({ error });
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
    const root = temp("run-tests-");
    mkdirSync(join(root, "skill"));
    writeFileSync(join(root, "skill", "SKILL.md"), "---\nname: skill\n---\n");
    mkdirSync(join(root, "project"));
    writeFileSync(join(root, "project", "README.md"), "# A\n");
    writeFileSync(join(root, "load.json"), JSON.stringify(loadJson));
    return join(root, "load.json");
}

describe("run-tests.ts load", () => {
    const failures = [
        {
            name: "requests not a list",
            load: { ...correctLoad, mustLoad: "Commit my changes." },
            extra: [],
            error: {
                cause: "case-file",
                message: expect.stringMatching(/mustLoad/),
                fix: expect.stringMatching(/./),
            },
        },
        {
            name: "--model",
            load: correctLoad,
            extra: ["--model", "haiku"],
            error: { message: expect.stringMatching(/--model/) },
        },
    ] as const;

    it.for(failures)("$name", ({ load, extra, error }) => {
        const result = run([
            "load",
            loadFile(load),
            "--platform",
            "claude",
            ...extra,
        ]);
        expect(result.code).toBe(2);
        expect(JSON.parse(result.stdout)).toMatchObject({ error });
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
    const bin = temp("run-tests-path-");
    writeFileSync(join(bin, "claude"), STUB, { mode: 0o755 });
    const log = join(bin, "runs.txt");
    writeFileSync(log, "");
    const env: NodeJS.ProcessEnv = {
        ...process.env,
        PATH: bin,
        STUB_LOG: log,
        STUB_MODE: mode,
        CLAUDE_CONFIG_DIR: temp("run-tests-config-"),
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

    const firstRuns = [
        {
            name: "permission refusal in the first run",
            mode: "refuse",
            code: 2,
            count: 1,
            summary: {
                error: {
                    cause: "permissions",
                    fix: expect.stringMatching(/./),
                },
            },
        },
        {
            name: "first run with no refusal",
            mode: "end",
            code: 0,
            count: 3,
            summary: {
                cases: [{ name: "one" }, { name: "three" }, { name: "two" }],
            },
        },
    ] as const;

    it.for(firstRuns)("$name", ({ mode, code, count, summary }) => {
        const root = folder();
        addCases(root);
        const { env, runs } = stubEnv(mode);
        const result = run(
            ["cases", root, "--platform", "claude", "--parallel-runs", "5"],
            env,
        );
        expect(result.code).toBe(code);
        expect(JSON.parse(result.stdout)).toMatchObject(summary);
        expect(runs()).toHaveLength(count);
    });
});
