import { readdirSync, readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { describe, expect, it } from "vitest";
import { project, run, script } from "./check-script-helpers.ts";

// Runs the report form on the given reviewer reports for one file under
// review with the given text.
function checkReports(text: string, reports: readonly string[]) {
    const folder = project({
        "AGENTS.md": text,
        ...Object.fromEntries(
            reports.map((report, i) => [`report-${i + 1}.md`, report]),
        ),
    });
    const result = run([
        "--reports",
        "--file",
        join(folder, "AGENTS.md"),
        ...reports.map((_, i) => join(folder, `report-${i + 1}.md`)),
    ]);
    return { ...result, ...JSON.parse(result.stdout) };
}

// A finding in the form of the reviewer prompt.
function finding(fields: {
    rule: string;
    text: string;
    problem?: string;
    correction?: string;
}) {
    const all = { problem: "A problem.", correction: "New text.", ...fields };
    return [
        `- Rule: ${all.rule}`,
        `- Text: "${all.text}"`,
        `- Problem: ${all.problem}`,
        `- Correction: ${all.correction}`,
        "",
    ].join("\n");
}

const imperative =
    '5.3 "When a sentence tells the reader to do an action, write the sentence in the imperative (rule 5.3)."';

const generalStatement =
    '4.1 "When a sentence gives a general statement, write the action or the fact in its place (rule 4.1)."';

describe("check script, report form", () => {
    const drops = [
        {
            name: "drops a finding whose Text quote is not in the file",
            text: "The file is read by the agent.\n",
            report: finding({
                rule: imperative,
                text: "The file is written by the agent.",
            }),
            dropped: {
                text: '"The file is written by the agent."',
                reason: "The Text quote is not in the file under review.",
            },
        },
        {
            name: "drops a finding with a missing Problem field",
            text: "The file is read by the agent.\n",
            report: [
                `- Rule: ${imperative}`,
                '- Text: "The file is read by the agent."',
                "- Correction: New text.",
                "",
            ].join("\n"),
            dropped: { reason: "The finding has no Problem field." },
        },
        {
            name: "drops a finding whose Rule quote is in no rule file",
            text: "The file is read by the agent.\n",
            report: finding({
                rule: '"Write each sentence in the future tense."',
                text: "The file is read by the agent.",
            }),
            dropped: { reason: "The Rule quote is in no rule file." },
        },
        {
            name: "drops a finding for a rule that the check script examines",
            text: "You can use the file; read it.\n",
            report: finding({
                rule: '8.1 "You can use all English punctuation marks, but not the semicolon (rule 8.1)."',
                text: "You can use the file; read it.",
            }),
            dropped: {
                reason: 'The rule ends with "(script check)". The check script examines it.',
            },
        },
    ] as const;

    it.for(drops)("$name", ({ text, report, dropped }) => {
        expect(checkReports(text, [report])).toMatchObject({
            code: 0,
            blocking: [],
            dropped: [dropped],
        });
    });

    it("sorts a blocking and an advisory finding into their lists", () => {
        const text = "# Title\n\nWork well.\nThe file is read\nby the agent.\n";
        const result = checkReports(text, [
            [
                "Round 1: ASD-STE100 review",
                "",
                finding({
                    rule: imperative,
                    text: "The file is read by the agent.",
                    problem: "The sentence is in the passive voice.",
                    correction: "The agent reads the file.",
                }),
                finding({
                    rule: generalStatement,
                    text: "Work well.",
                    problem: "The sentence is a general statement.",
                    correction: "Run the tests.",
                }),
            ].join("\n"),
        ]);
        expect(result.code).toBe(1);
        expect(result.dropped).toEqual([]);
        const report = expect.stringMatching(/report-1\.md$/);
        expect(result.blocking).toEqual([
            {
                reviewer: "ASD-STE100",
                rule: "5.3",
                ruleFile: "references/ste-rules.md",
                heading: "When you write a procedure or a rule",
                text: "The file is read by the agent.",
                path: expect.stringMatching(/AGENTS\.md$/),
                line: 4,
                problem: "The sentence is in the passive voice.",
                correction: "The agent reads the file.",
                report,
                reportLine: 3,
            },
        ]);
        expect(result.advisory).toEqual([
            expect.objectContaining({
                rule: "4.1",
                heading: "When you write a sentence",
                text: "Work well.",
                line: 3,
                reportLine: 8,
            }),
        ]);
    });

    const action =
        "Give the blocking findings of this report to the confirmers of its reviewer class.";

    const confirmCases = [
        // Runs 05, 07, and 09 of #145 started no confirmers for some reports
        // with blocking findings, so the output names each such report.
        // Since #206, the 2 confirmers of a reviewer get all its reports.
        {
            name: "lists each report with blocking findings after the drop",
            text: "# Title\n\nWork well.\nThe file is read by the agent.\n",
            reports: [
                finding({
                    rule: imperative,
                    text: "The file is read by the agent.",
                }),
                finding({
                    rule: imperative,
                    text: "The file is written by it.",
                }),
                finding({ rule: generalStatement, text: "Work well." }),
                [
                    finding({
                        rule: imperative,
                        text: "The file is read by the agent.",
                    }),
                    finding({
                        rule: imperative,
                        text: "The file is read by the agent.",
                    }),
                ].join("\n"),
            ],
            confirm: [
                {
                    report: expect.stringMatching(/report-1\.md$/),
                    blocking: 1,
                    action,
                },
                {
                    report: expect.stringMatching(/report-4\.md$/),
                    blocking: 2,
                    action,
                },
            ],
        },
        {
            name: "gives an empty confirm list when no report has blocking findings",
            text: "Work well.\n",
            reports: [finding({ rule: generalStatement, text: "Work well." })],
            confirm: [],
        },
    ] as const;

    it.for(confirmCases)("$name", ({ text, reports, confirm }) => {
        expect(checkReports(text, reports).confirm).toEqual(confirm);
    });

    // 1 row for each rule of the rule files that ends with its mark.
    const references = join(dirname(script), "../references");
    const markedRules = readdirSync(references).flatMap((file) =>
        readFileSync(join(references, file), "utf8")
            .split("\n")
            .map((line) =>
                /^\s*(?:-|\d+\.) (.*) \((blocking|advisory)\)$/.exec(line),
            )
            .filter((match) => match !== null)
            .map((match) => ({
                name: `${file}: ${match[1]}`,
                rule: `"${match[1]}"`,
                list: match[2],
            })),
    );

    // #261: 20 Blocking rules stay. Each other judgment rule is advisory.
    const sortedRules = [
        {
            name: "rule 3.6 with its number",
            rule: '3.6 "When you know the actor of an action, write the actor as the subject (rule 3.6)."',
            list: "advisory",
        },
        {
            name: "rule 9.4 with its number",
            rule: '9.4 "When 2 steps do the same type of action, start the 2 steps with the same verb (rule 9.4)."',
            list: "advisory",
        },
        {
            name: "advisory rule with no number",
            rule: '"When text tells the agent about a punishment or a reward, remove that text."',
            list: "advisory",
        },
        {
            name: "start of rule 1.11",
            rule: '1.11 "When you select a term for an item, select a term that names no other item in the file"',
            list: "blocking",
        },
        {
            name: "blocking rule with no number",
            rule: '"When a pointer is not a sentence, write the pointer as a sentence."',
            list: "blocking",
        },
        ...markedRules,
    ];

    it.for(sortedRules)(
        "sorts a finding into its list: $name",
        ({ rule, list }) => {
            const result = checkReports("The file is read by the agent.\n", [
                finding({ rule, text: "The file is read by the agent." }),
            ]);
            expect(result.dropped).toEqual([]);
            expect(result[list]).toHaveLength(1);
        },
    );

    it("makes 1 row for each of the 103 marked rules of the rule files", () => {
        expect(markedRules).toHaveLength(103);
    });

    it("gives a rule with a nested list the mark of its list items", () => {
        const result = checkReports("Run the tests in the container.\n", [
            finding({
                rule: '"Except for the text that item 2 gives, move this text to a reference file:"',
                text: "Run the tests in the container.",
            }),
        ]);
        expect(result.advisory).toEqual([
            expect.objectContaining({
                reviewer: "loading",
                ruleFile: "references/loading-rules.md",
                heading:
                    "When the write job makes a SKILL.md or entry-file text",
            }),
        ]);
    });

    const shellPath = (report: string) =>
        `The path "${report}" has "$" or "*". Write the full path of each file without shell variables or "*".`;

    // Runs 03, 05, 06, 07, and 09 of #145 gave the paths with shell
    // variables, so the command did not show which reports the script read.
    const errors = [
        {
            name: "gives exit code 2 for a report path with $",
            args: (folder: string) => [
                "--reports",
                "--file",
                join(folder, "AGENTS.md"),
                "$R/round-1/AGENTS.md-ste.md",
            ],
            stderr: shellPath("$R/round-1/AGENTS.md-ste.md"),
        },
        {
            name: "gives exit code 2 for a report path with *",
            args: (folder: string) => [
                "--reports",
                "--file",
                join(folder, "AGENTS.md"),
                "/tmp/round-1/*.md",
            ],
            stderr: shellPath("/tmp/round-1/*.md"),
        },
        {
            name: "gives exit code 2 for a --file path with $",
            args: () => ["--reports", "--file", "$P/AGENTS.md", "x.md"],
            stderr: 'The path "$P/AGENTS.md" has "$"',
        },
        {
            name: "gives exit code 2 for an unreadable report",
            args: (folder: string) => [
                "--reports",
                "--file",
                join(folder, "AGENTS.md"),
                join(folder, "missing-report.md"),
            ],
            stderr: "missing-report.md",
        },
    ] as const;

    it.for(errors)("$name", ({ args, stderr }) => {
        const folder = project({ "AGENTS.md": "Read the file.\n" });
        const result = run(args(folder));
        expect(result).toMatchObject({ code: 2, stdout: "" });
        expect(result.stderr).toContain(stderr);
    });
});
