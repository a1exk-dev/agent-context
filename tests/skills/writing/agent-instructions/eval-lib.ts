// The tests and the setup of the agent-instructions output tests: the test
// project, the prompt of an output-test run, and the files that grade.ts
// reads. The platform module starts the runs.

import {
    copyFileSync,
    cpSync,
    existsSync,
    lstatSync,
    mkdirSync,
    mkdtempSync,
    readdirSync,
    readFileSync,
    realpathSync,
    rmSync,
    statSync,
    writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { git, writeJson } from "../../platform/lib.ts";
import { type RunRecord, toolSteps } from "../../platform/run-record.ts";

export const HERE = dirname(fileURLToPath(import.meta.url));
export const SKILL_NAME = "agent-instructions";
export const SKILL = join(HERE, "../../../../skills/writing", SKILL_NAME);
// The Skill folders of the 3 harnesses in the test project. The installed
// Skill is not part of the changes of a run.
const SKILL_DIRS = [".claude", ".agents", ".opencode"].map(
    (folder) => `${folder}/skills/${SKILL_NAME}`,
);
// The text after the request of each output-test run with the Skill. The
// adapter forces the Skill. The output tests show how well the Skill does its
// job, so a run skips the review rounds of the self-check and keeps the
// reader test with its vote (#211), except where review.md skips it, for
// example for a list file (#284). The load test does not use it.
export const OUTPUT_TEST = [
    "This run is an output test of the skill, so do not do the review rounds of the self-check.",
    "Do not start a loading, ASD-STE100, or ISO 24495-1 reviewer or a confirmer for a reviewer, and do not do their review checks yourself.",
    'In place of the review rounds, make the round folder with `mktemp -d` and do the check in "After the last review round" of `references/review.md` on your changes.',
    "Then do the reader test with its vote, as `references/review.md` tells you.",
    "`references/review.md` skips the reader test for a list file.",
    'After each reader-test round, do the check in "After the last review round" on your corrections in place of a new review round.',
].join(" ");

// The report titles that "When no subagent is available" in review.md gives.
export const REVIEW_TITLE =
    /Round (\d+): (loading|ASD-STE100|ISO 24495-1) review/gi;
export const READER_TITLE = /Reader-test round (\d+), reader task ([123])/gi;

// A statement of an output test. grade.ts decides a `script` statement. The
// grader subagent decides an `llm` or `advisory` statement, and the pass
// count leaves out an `advisory` statement.
export type Statement = {
    id: string;
    text: string;
    grader: "script" | "llm" | "advisory";
};

// The setup of a test as eval_metadata.json gives it.
export type Setup = { overlay?: string | null; remove?: string[] };

// `no_subagents`: the run has no subagent tool.
export type Eval = {
    id: number;
    name: string;
    prompt: string;
    setup: Setup;
    assertions: Statement[];
    known_mistakes?: unknown;
    no_subagents?: boolean;
};

export function readEvals(ids: string): Eval[] {
    const wanted = ids.split(",").filter(Boolean).map(Number);
    const evals = (
        JSON.parse(readFileSync(join(HERE, "evals.json"), "utf8")) as {
            evals: Eval[];
        }
    ).evals;
    return evals.filter((ev) => wanted.length === 0 || wanted.includes(ev.id));
}

// Copies project/ to a fresh folder outside this repository, so no AGENTS.md
// or CLAUDE.md of this repository loads, installs the Skill with `install`
// when it is given, and commits the project as the start point. `tmp` is the
// empty TMPDIR of the run, next to the project folder. There the run makes
// its round folder with `mktemp -d`. The paths are real paths: on macOS, the
// run gives `/private/var/...` for the `/var/...` of `tmpdir()`.
export async function prepare(
    ev: Pick<Eval, "setup">,
    install: ((work: string) => void) | null,
    prefix: string,
): Promise<{ work: string; startCommit: string; tmp: string }> {
    const run = realpathSync(mkdtempSync(join(tmpdir(), prefix)));
    const work = join(run, "project");
    const tmp = join(run, "tmp");
    mkdirSync(tmp);
    cpSync(join(HERE, "project"), work, { recursive: true });
    if (ev.setup.overlay) {
        cpSync(join(HERE, ev.setup.overlay), work, { recursive: true });
    }
    for (const rel of ev.setup.remove ?? []) rmSync(join(work, rel));
    install?.(work);
    await git(work, ["init", "-q", "-b", "develop"]);
    await git(work, ["add", "-A"]);
    await git(work, [
        "-c",
        "user.name=eval",
        "-c",
        "user.email=eval@example.com",
        "-c",
        "commit.gpgsign=false",
        "commit",
        "-q",
        "-m",
        "start",
    ]);
    const startCommit = (await git(work, ["rev-parse", "HEAD"])).trim();
    return { work, startCommit, tmp };
}

// Copies the TMPDIR of the run to outputs/tmp/: the copies of each round, the
// saved reports and closed lists, and the other files of the run. grade.ts
// examines the vote of each round with them. Only files and folders copy.
export function collectTmp(tmp: string, outputs: string): void {
    copyFolder(tmp, join(outputs, "tmp"));
}

// On macOS, `mktemp -d` ignores TMPDIR and makes the round folder in the
// temporary folder of the user. Copies each folder that a `mktemp -d` command
// of the run made outside `tmp` to outputs/rounds/<n>/, and returns the paths
// of these folders in the order of <n>.
export function collectRounds(
    record: RunRecord,
    tmp: string,
    outputs: string,
): string[] {
    const rounds = mktempFolders(record).filter(
        (path) => !path.startsWith(`${tmp}/`) && existsSync(path),
    );
    rounds.forEach((path, n) => {
        copyFolder(path, join(outputs, "rounds", String(n)));
    });
    return rounds;
}

// Each absolute path that a `mktemp -d` command of the run or of its
// subagents gave as an output line.
export function mktempFolders(record: RunRecord): string[] {
    const steps = [record.steps, ...record.subagents.map((sub) => sub.steps)];
    const paths = toolSteps(steps.flat())
        .filter(
            (step) =>
                step.kind === "shell" &&
                /\bmktemp\s[^|;&]*-d\b/.test(String(step.input.command ?? "")),
        )
        .flatMap((step) => (step.output ?? "").split("\n"))
        .map((line) => line.trim())
        .filter((line) => /^\/\S+$/.test(line));
    return [...new Set(paths)];
}

// Copies only the files and folders of `from`, no links.
function copyFolder(from: string, to: string): void {
    cpSync(from, to, {
        recursive: true,
        filter: (path) => {
            const stat = lstatSync(path);
            return stat.isFile() || stat.isDirectory();
        },
    });
}

// Writes outputs/changes.diff and copies each changed file to outputs/files/.
// The installed Skill is not part of the run's changes.
export async function collectChanges(
    work: string,
    startCommit: string,
    outputs: string,
): Promise<void> {
    await git(work, ["add", "-A"]);
    const range = [
        "--cached",
        startCommit,
        "--",
        ".",
        ...SKILL_DIRS.map((dir) => `:(exclude)${dir}`),
    ];
    writeFileSync(
        join(outputs, "changes.diff"),
        await git(work, ["diff", ...range]),
    );
    const changed = (await git(work, ["diff", "--name-only", ...range]))
        .split("\n")
        .filter(Boolean);
    for (const rel of changed) {
        const src = join(work, rel);
        if (!statSync(src, { throwIfNoEntry: false })?.isFile()) continue;
        const dst = join(outputs, "files", rel);
        mkdirSync(dirname(dst), { recursive: true });
        copyFileSync(src, dst);
    }
}

// Writes eval_metadata.json for grade.ts and the grader in out/eval-<name>/.
export function writeMetadata(evalDir: string, ev: Eval): void {
    writeJson(join(evalDir, "eval_metadata.json"), {
        eval_id: ev.id,
        eval_name: ev.name,
        prompt: ev.prompt,
        setup: ev.setup,
        assertions: ev.assertions,
        known_mistakes: ev.known_mistakes ?? null,
    });
}

// The folders that give the project as the run left it, first match first:
// the changed files, the overlay of the test, and the starting project.
export const projectPlaces = (outputs: string, setup: Setup | undefined) => [
    join(outputs, "files"),
    ...(setup?.overlay ? [join(HERE, setup.overlay)] : []),
    join(HERE, "project"),
];

// The glossary of the run: CONTEXT.md as the run left it.
export function glossaryPath(
    outputs: string,
    setup: Setup | undefined,
): string | null {
    for (const place of projectPlaces(outputs, setup)) {
        const path = join(place, "CONTEXT.md");
        if (existsSync(path)) return path;
    }
    return null;
}

// The input files of the grader of the run in `runDir`: the files of the
// "Inputs" section of grader.md, in the same sequence. Statement [9b] needs
// the glossary, which is a changed file when the run changed it.
export function graderInputs(runDir: string): string[] {
    const outputs = join(runDir, "outputs");
    const files = join(outputs, "files");
    const changed = existsSync(files)
        ? (readdirSync(files, { recursive: true }) as string[])
              .filter((rel) => statSync(join(files, rel)).isFile())
              .sort()
              .map((rel) => join(files, rel))
        : [];
    const { setup } = JSON.parse(
        readFileSync(join(runDir, "../../eval_metadata.json"), "utf8"),
    ) as { setup?: Setup };
    const glossary = glossaryPath(outputs, setup);
    const inputs = [
        join(runDir, "../../eval_metadata.json"),
        ...[
            "script-grading.json",
            "transcript.md",
            "run-record.json",
            "outputs/changes.diff",
        ].map((rel) => join(runDir, rel)),
        ...changed,
        join(outputs, "report.md"),
        ...(glossary ? [glossary] : []),
    ];
    return [...new Set(inputs)];
}
