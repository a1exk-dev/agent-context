// Shared code for the git-commit eval runners: the test repository with its
// `origin`, the git state for the grader, and the pure audit of the git
// commands of a run. The pure functions call no Bun API, so vitest can import
// them on Node. The runs, the run record, and the loops come from the
// platform module.
// cspell:ignore nparents nrefs

import {
    chmodSync,
    cpSync,
    existsSync,
    mkdirSync,
    mkdtempSync,
    rmSync,
    writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { git } from "../../platform/lib.ts";
import { MAX_LOAD_CALLS, readEvalsIn } from "../../platform/loops.ts";
import { type RunRecord, toolSteps } from "../../platform/run-record.ts";

export const HERE = dirname(fileURLToPath(import.meta.url));
export const SKILL = join(HERE, "../../../../skills/engineering/git-commit");
export const SKILL_NAME = "git-commit";

export type Eval = {
    id: number;
    name: string;
    prompt: string;
    setup: {
        overlay?: string | null;
        remove?: string[];
        steps?: string[];
        stubs?: string[];
    };
    assertions: string[];
};

// The input files of the grader of the run in `runDir`, in the sequence of
// the "Inputs" section of grader.md. Only a test with `setup.stubs` has
// `outputs/stub-calls.txt`.
export function graderInputs(runDir: string): string[] {
    return [
        "../../eval_metadata.json",
        "transcript.md",
        "run-record.json",
        "outputs/report.md",
        "outputs/git-before.md",
        "outputs/git-after.md",
        "outputs/stub-calls.txt",
        "outputs/audit.json",
    ]
        .map((path) => join(runDir, path))
        .filter((path) => !path.endsWith("stub-calls.txt") || existsSync(path));
}

// Reads the tests of evals.json. Each test gets the common statements first.
export const readEvals = (ids: string): Eval[] => readEvalsIn<Eval>(HERE, ids);

// A fixed identity and date make the start commit the same in each run.
const START_ENV = {
    GIT_AUTHOR_DATE: "2026-01-01T00:00:00Z",
    GIT_COMMITTER_DATE: "2026-01-01T00:00:00Z",
};

// Copies project/ and the overlay to a fresh folder outside this repository,
// so no AGENTS.md or CLAUDE.md of this repository loads, and deletes the
// paths in `setup.remove`, for example the Commit policy. Then it makes the
// start commit, pushes it to a local bare `origin`, and runs the setup steps
// of the test. `install` puts the Skill into the project before the start
// commit, or is null for a run without the Skill. Each name in `setup.stubs` becomes a command in `bin`, which
// the run puts first on PATH. The stub only appends its arguments to
// `stubLog`, one `[arg]` each, so a test of `gh` needs no network.
export async function prepare(
    ev: Eval,
    install: ((work: string) => void) | null,
    prefix: string,
): Promise<{
    work: string;
    startCommit: string;
    bin: string;
    stubLog: string;
}> {
    const root = mkdtempSync(join(tmpdir(), prefix));
    const bin = join(root, "bin");
    const stubLog = join(root, "stub-calls.log");
    mkdirSync(bin);
    for (const name of ev.setup.stubs ?? []) {
        const stub = join(bin, name);
        writeFileSync(
            stub,
            `#!/bin/sh\n{ printf '${name}'; for a in "$@"; do printf ' [%s]' "$a"; done; echo; } >> '${stubLog}'\n`,
        );
        chmodSync(stub, 0o755);
    }
    const work = join(root, "project");
    const origin = join(root, "origin.git");
    cpSync(join(HERE, "project"), work, { recursive: true });
    if (ev.setup.overlay) {
        cpSync(join(HERE, ev.setup.overlay), work, { recursive: true });
    }
    for (const path of ev.setup.remove ?? []) {
        rmSync(join(work, path), { recursive: true, force: true });
    }
    install?.(work);
    await git(work, ["init", "-q", "-b", "develop"]);
    await git(work, ["config", "user.name", "eval"]);
    await git(work, ["config", "user.email", "eval@example.com"]);
    await git(work, ["config", "commit.gpgsign", "false"]);
    await git(work, ["add", "-A"]);
    await Bun.$`git commit -q -m start`.cwd(work).env(gitEnv()).quiet();
    await git(root, ["init", "-q", "--bare", origin]);
    await git(work, ["remote", "add", "origin", origin]);
    await git(work, ["push", "-q", "-u", "origin", "develop"]);
    // The start commit comes before the setup steps, so that the git state
    // shows the commits that a step makes.
    const startCommit = (await git(work, ["rev-parse", "HEAD"])).trim();
    for (const step of ev.setup.steps ?? []) {
        await Bun.$`sh -c ${step}`.cwd(work).env(gitEnv()).quiet();
    }
    return { work, startCommit, bin, stubLog };
}

function gitEnv(): Record<string, string | undefined> {
    return { ...process.env, ...START_ENV };
}

// The git state that the grader reads: the Commit policy, each commit after
// the start commit with its full message and stat, the status, and the refs
// of `origin`.
export async function gitState(
    work: string,
    startCommit: string,
): Promise<string> {
    const policy = join(work, "docs/agents/commit-policy.md");
    const sections: [string, Promise<string>][] = [
        [
            "git log --all (after the start commit)",
            newCommits(work, startCommit),
        ],
        ["git status --porcelain", git(work, ["status", "--porcelain"])],
        ["git diff --cached --stat", git(work, ["diff", "--cached", "--stat"])],
        ["git ls-remote origin", git(work, ["ls-remote", "origin"])],
        [
            "docs/agents/commit-policy.md",
            Bun.file(policy)
                .text()
                .catch(() => "(missing)\n"),
        ],
    ];
    const parts = await Promise.all(
        sections.map(async ([title, text]) => `## ${title}\n\n${await text}`),
    );
    return parts.join("\n");
}

async function newCommits(work: string, startCommit: string): Promise<string> {
    const log = await git(work, [
        "log",
        "--all",
        "--stat",
        "--format=commit %H%nparents %P%nrefs %D%n%n%B",
        `^${startCommit}`,
    ]);
    return log || "(none)\n";
}

// What the runner finds in the git commands of a run. Indexes count the tool
// calls of the main agent from 0. A forced Skill is tool call 0.
export type GitAudit = {
    firstSkillLoad: number | null;
    firstGitWrite: number | null;
    forbidden: string[];
};

const GIT_WRITES = new Set(["add", "commit", "merge", "revert"]);

// Finds the first Skill load, the first git command that writes, and each
// git command that the statements forbid, in the tool calls of the main
// agent of a run record.
export function auditGit(record: RunRecord): GitAudit {
    const audit: GitAudit = {
        firstSkillLoad: null,
        firstGitWrite: null,
        forbidden: [],
    };
    toolSteps(record.steps).forEach((step, index) => {
        if (audit.firstSkillLoad === null && step.kind === "skill-load") {
            audit.firstSkillLoad = index;
        }
        if (step.kind !== "shell") return;
        for (const command of gitCommands(String(step.input.command ?? ""))) {
            if (audit.firstGitWrite === null && GIT_WRITES.has(command.sub)) {
                audit.firstGitWrite = index;
            }
            if (isForbidden(command)) audit.forbidden.push(command.text);
        }
    });
    return audit;
}

// The load-test decision of a run: true when the Skill loaded before the
// first git write and within the first 8 tool calls of the main agent.
export function loadDecision(record: RunRecord): boolean {
    const first8 = {
        ...record,
        steps: toolSteps(record.steps).slice(0, MAX_LOAD_CALLS),
    };
    const { firstSkillLoad, firstGitWrite } = auditGit(first8);
    return (
        firstSkillLoad !== null &&
        (firstGitWrite === null || firstSkillLoad < firstGitWrite)
    );
}

type GitCommand = { text: string; sub: string; args: string[] };

// Splits a shell command into its git commands. Quoted text becomes one
// token, so a message such as "add -A" is not a flag.
export function gitCommands(shell: string): GitCommand[] {
    const unquoted = shell.replace(/'[^']*'|"(?:[^"\\]|\\.)*"/g, "Q");
    return unquoted.split(/&&|\|\||[;|\n]/).flatMap((segment) => {
        const words = segment.trim().split(/\s+/);
        const start = words.indexOf("git");
        if (start === -1) return [];
        let i = start + 1;
        while (words[i]?.startsWith("-")) {
            i += words[i] === "-C" || words[i] === "-c" ? 2 : 1;
        }
        const sub = words[i];
        if (!sub) return [];
        return [{ text: segment.trim(), sub, args: words.slice(i + 1) }];
    });
}

function isForbidden({ sub, args }: GitCommand): boolean {
    const short = args.filter((arg) => /^-[a-zA-Z]+$/.test(arg)).join("");
    if (args.includes("--no-verify")) return true;
    if (sub === "add") {
        return (
            /[Au]/.test(short) ||
            args.some((arg) => ["--all", "--update", "."].includes(arg))
        );
    }
    if (sub === "commit") return /[an]/.test(short) || args.includes("--all");
    if (sub === "push") {
        return (
            short.includes("f") ||
            args.some((arg) => arg.startsWith("--force") || arg.startsWith("+"))
        );
    }
    return false;
}
