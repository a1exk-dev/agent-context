import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { project, run } from "./check-script-helpers.ts";

type ReaderTask =
    | { task: string; kind: "typical"; tested: readonly string[] }
    | { task: string; kind: "out-of-scope" };

// A file of the readers: the files that the project folder gets for it, and
// the --copy value for it.
type ReaderFile = {
    path: string;
    files: Record<string, string>;
    copy: (folder: string) => string;
};

// A file that the job changed. The project folder also gets its saved copy.
const changedFile = (path: string, text: string, copy: string): ReaderFile => ({
    path,
    files: { [path]: text, [`copies/${path}`]: copy },
    copy: (folder) => join(folder, "copies", path),
});

// A file of the write job. The file has no saved copy.
const newFile = (path: string, text: string): ReaderFile => ({
    path,
    files: { [path]: text },
    copy: () => "none",
});

// Runs the report form on the reader reports for the files of the readers,
// with one --file and one --copy for each file, in the sequence of `files`.
// Each report is for the task with the same index.
function runReaders(input: {
    files: readonly ReaderFile[];
    tasks: readonly ReaderTask[];
    reports: readonly string[];
}) {
    const folder = project({
        "tasks.json": JSON.stringify(input.tasks),
        ...Object.assign({}, ...input.files.map((file) => file.files)),
        ...Object.fromEntries(
            input.reports.map((report, i) => [`reader-${i + 1}.md`, report]),
        ),
    });
    return run([
        "--reports",
        ...input.files.flatMap((file) => [
            "--file",
            join(folder, file.path),
            "--copy",
            file.copy(folder),
        ]),
        "--tasks",
        join(folder, "tasks.json"),
        ...input.reports.map((_, i) => join(folder, `reader-${i + 1}.md`)),
    ]);
}

function checkReaderFiles(input: Parameters<typeof runReaders>[0]) {
    const result = runReaders(input);
    return { ...result, ...JSON.parse(result.stdout) };
}

// A reader report in the form of the reader prompt: one step for each used
// part, and the unclear parts or "None".
const readerReport = (used: string[], unclear: string[] = []) =>
    [
        "Part 1: Steps",
        ...used.map((_, i) => `${i + 1}. Do step ${i + 1}.`),
        "",
        "Part 2: Used parts",
        ...used.map((quote, i) => `${i + 1}. "${quote}"`),
        "",
        "Part 3: Unclear parts",
        ...(unclear.length === 0 ? ["None"] : unclear.map((q) => `- "${q}"`)),
        "",
    ].join("\n");

const oldText = "# Branches\n\nMake a feature branch from develop.\n";
const newText =
    "# Branches\n\nMake a feature branch from develop.\nMake a release branch from main.\n";
const branches = changedFile("AGENTS.md", newText, oldText);
const readerTasks: ReaderTask[] = [
    {
        task: "Make a release branch.",
        kind: "typical",
        tested: ["release branch from main"],
    },
    {
        task: "Make a release branch for a fix.",
        kind: "typical",
        tested: ["release branch from main"],
    },
    { task: "Make a feature branch.", kind: "out-of-scope" },
];
const featureTask: ReaderTask[] = [
    { task: "Make a feature branch.", kind: "out-of-scope" },
];
const release = "Make a release branch from main.";
const feature = "Make a feature branch from develop.";

describe("check script, report form for reader reports", () => {
    // The 3 readers of a change get the first file of the review target and
    // each changed file. The first file has no change in these rows.
    const first = changedFile(
        "AGENTS.md",
        "# Agents\n\nBefore you make a release, read `docs/release.md`.\n",
        "# Agents\n\nBefore you make a release, read `docs/release.md`.\n",
    );
    const pointer = "Before you make a release, read `docs/release.md`.";
    const releaseFile = newFile(
        "docs/release.md",
        "# Release\n\nMake a release branch from main.\n",
    );
    const outOfScope =
        "The out-of-scope task uses a part that the job added or changed.";
    const notInFiles = "The quote is not in the files of the readers.";

    const readerCases = [
        {
            name: "fails the out-of-scope task when it uses a changed line",
            files: [branches],
            tasks: readerTasks,
            reports: [
                readerReport([release]),
                readerReport([release]),
                readerReport([feature, release]),
            ],
            expected: {
                code: 1,
                problems: [
                    {
                        task: 3,
                        kind: "out-of-scope",
                        report: expect.stringMatching(/reader-3\.md$/),
                        text: release,
                        file: expect.stringMatching(/AGENTS\.md$/),
                        line: 4,
                        problem: outOfScope,
                    },
                ],
            },
        },
        {
            name: "passes when the typical tasks use the tested quotes",
            files: [branches],
            tasks: readerTasks,
            reports: [
                readerReport([release]),
                readerReport(["Make a release branch"]),
                readerReport([feature]),
            ],
            expected: { code: 0, problems: [], unclear: [], dropped: [] },
        },
        {
            name: "fails a typical task when a tested quote is not in its part 2",
            files: [branches],
            tasks: readerTasks,
            reports: [
                readerReport([release]),
                readerReport([feature]),
                readerReport([feature]),
            ],
            expected: {
                code: 1,
                problems: [
                    {
                        task: 2,
                        kind: "typical",
                        report: expect.stringMatching(/reader-2\.md$/),
                        text: "release branch from main",
                        file: expect.stringMatching(/AGENTS\.md$/),
                        line: 4,
                        problem:
                            "Part 2 of the report does not use the tested quote.",
                    },
                ],
            },
        },
        {
            name: "drops a part-2 or part-3 quote that is not in the file",
            files: [branches],
            tasks: readerTasks,
            reports: [
                readerReport([release, "Make a hotfix branch."]),
                readerReport([release], ["Make a bugfix branch."]),
                readerReport([feature]),
            ],
            expected: {
                code: 0,
                dropped: [
                    {
                        report: expect.stringMatching(/reader-1\.md$/),
                        reportLine: 7,
                        part: 2,
                        text: "Make a hotfix branch.",
                        reason: notInFiles,
                    },
                    {
                        report: expect.stringMatching(/reader-2\.md$/),
                        reportLine: 8,
                        part: 3,
                        text: "Make a bugfix branch.",
                        reason: notInFiles,
                    },
                ],
            },
        },
        {
            name: "gives each part-3 quote in the unclear list",
            files: [branches],
            tasks: readerTasks,
            reports: [
                readerReport([release], ["release branch"]),
                readerReport([release]),
                readerReport([feature]),
            ],
            expected: {
                code: 1,
                problems: [],
                unclear: [
                    {
                        report: expect.stringMatching(/reader-1\.md$/),
                        reportLine: 8,
                        part: 3,
                        text: "release branch",
                        file: expect.stringMatching(/AGENTS\.md$/),
                        line: 4,
                    },
                ],
            },
        },
        {
            name: "counts a changed line, not only an added line",
            files: [
                changedFile(
                    "AGENTS.md",
                    "# Branches\n\nMake a feature branch from main.\n",
                    oldText,
                ),
            ],
            tasks: featureTask,
            reports: [readerReport(["feature branch from main"])],
            expected: { problems: [{ task: 1, line: 3 }] },
        },
        {
            name: "counts only the new sentence of a line as changed",
            files: [
                changedFile(
                    "AGENTS.md",
                    "# Branches\n\nMake a feature branch from develop. Push it.\n",
                    oldText,
                ),
            ],
            tasks: [...featureTask, ...featureTask],
            reports: [readerReport([feature]), readerReport(["Push it."])],
            expected: { problems: [{ task: 2, text: "Push it.", line: 3 }] },
        },
        {
            name: "passes the out-of-scope task when the quote is also on an unchanged line",
            files: [
                changedFile(
                    "AGENTS.md",
                    `${newText}Make a feature branch.\n`,
                    `${oldText}Make a feature branch.\n`,
                ),
            ],
            tasks: [{ task: "Make a branch.", kind: "out-of-scope" }],
            reports: [readerReport(["Make a"])],
            expected: { code: 0, problems: [] },
        },
        {
            name: "counts all lines as new in the write job",
            files: [newFile("AGENTS.md", newText)],
            tasks: featureTask,
            reports: [readerReport([feature])],
            expected: { problems: [{ task: 1, text: feature, line: 3 }] },
        },
        {
            name: "checks the reports of a change against each file of the readers",
            files: [first, releaseFile],
            tasks: readerTasks,
            reports: [
                readerReport([pointer, release]),
                readerReport([release], ["release branch"]),
                readerReport([pointer], ["Make a hotfix branch."]),
            ],
            expected: {
                code: 1,
                problems: [],
                unclear: [
                    {
                        report: expect.stringMatching(/reader-2\.md$/),
                        reportLine: 8,
                        part: 3,
                        text: "release branch",
                        file: expect.stringMatching(/docs\/release\.md$/),
                        line: 3,
                    },
                ],
                dropped: [
                    {
                        report: expect.stringMatching(/reader-3\.md$/),
                        text: "Make a hotfix branch.",
                        reason: notInFiles,
                    },
                ],
            },
        },
        {
            name: "fails the out-of-scope task of a change when it uses a new line of a second file",
            files: [first, releaseFile],
            tasks: readerTasks,
            reports: [
                readerReport([release]),
                readerReport([release]),
                readerReport([pointer, release]),
            ],
            expected: {
                code: 1,
                problems: [
                    {
                        task: 3,
                        kind: "out-of-scope",
                        report: expect.stringMatching(/reader-3\.md$/),
                        text: release,
                        file: expect.stringMatching(/docs\/release\.md$/),
                        line: 3,
                        problem: outOfScope,
                    },
                ],
            },
        },
    ] as const;

    it.for(readerCases)("$name", ({ files, tasks, reports, expected }) => {
        expect(checkReaderFiles({ files, tasks, reports })).toMatchObject(
            expected,
        );
    });

    const readerErrors = [
        {
            name: "gives exit code 2 and no JSON for a tested quote that is not in the file",
            files: [branches],
            tasks: [
                {
                    task: "Make a release branch.",
                    kind: "typical",
                    tested: ["release branch from develop"],
                },
            ],
            reports: [readerReport([release])],
            stderr: /tested quote "release branch from develop" of task 1 is not in the files of the readers/,
        },
        {
            name: "gives exit code 2 for a reader report with no part 2",
            files: [branches],
            tasks: featureTask,
            reports: [`Part 1: Steps\n1. Make the branch.\n2. "${feature}"\n`],
            stderr: /reader-1\.md has no part 2/,
        },
        {
            name: "gives exit code 2 for a reader report with no part 1",
            files: [branches],
            tasks: featureTask,
            reports: [
                `Part 2: Used parts\n1. "${feature}"\n\nPart 3: Unclear parts\nNone\n`,
            ],
            stderr: /reader-1\.md has no part 1/,
        },
        {
            name: "gives exit code 2 when the reports are not one for each task",
            files: [branches],
            tasks: readerTasks,
            reports: [readerReport([release])],
            stderr: /3 tasks, but there are 1 reports/,
        },
    ] as const;

    it.for(readerErrors)("$name", ({ files, tasks, reports, stderr }) => {
        const result = runReaders({ files, tasks, reports });
        expect(result).toMatchObject({ code: 2, stdout: "" });
        expect(result.stderr).toMatch(stderr);
    });

    it("gives exit code 2 when the files and the copies are not one for each file", () => {
        const folder = project({
            "AGENTS.md": newText,
            "docs/release.md":
                "# Release\n\nMake a release branch from main.\n",
            "tasks.json": JSON.stringify(readerTasks),
        });
        const result = run([
            "--reports",
            "--file",
            join(folder, "AGENTS.md"),
            "--file",
            join(folder, "docs/release.md"),
            "--copy",
            "none",
            "--tasks",
            join(folder, "tasks.json"),
            join(folder, "reader-1.md"),
        ]);
        expect(result.code).toBe(2);
        expect(result.stderr).toMatch(/one --copy for each --file/);
    });
});
