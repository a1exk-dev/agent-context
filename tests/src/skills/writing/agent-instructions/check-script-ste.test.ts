import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { checkFiles, iso, project, run } from "./check-script-helpers.ts";

// Runs the check script as an author agent does: on one file with the given
// text, in a new project folder.
const check = (text: string) =>
    checkFiles(project({ "AGENTS.md": text }), ["AGENTS.md"]);

function ste(
    rule: string | null,
    heading: string,
    fields: { text: string; line: number; problem: string },
) {
    return {
        reviewer: "ASD-STE100",
        rule,
        ruleFile: "references/ste-rules.md",
        heading,
        path: expect.stringMatching(/AGENTS\.md$/),
        ...fields,
    };
}

const modal = (text: string, line: number, word: string) =>
    ste(null, "When you select a word", {
        text,
        line,
        problem: `The sentence has the non-approved word "${word}".`,
    });

const emphasis = (word: string) =>
    ste(null, "Before a step with a risk", {
        text: `${word}: Run it.`,
        line: 1,
        problem: `The sentence has "${word}" in capital letters.`,
    });

const long = (text: string, line: number) =>
    ste(null, "When you write a sentence", {
        text,
        line,
        problem: "The sentence has 26 words.",
    });

const words = (n: number) =>
    Array.from({ length: n }, (_, i) => `word${i + 1}`).join(" ");

describe("check script, file form", () => {
    const texts = [
        {
            name: "26-word sentence",
            text: `# Title\n\n${words(26)}.\n`,
            code: 1,
            findings: [long(`${words(26)}.`, 3)],
        },
        {
            name: "semicolon",
            text: "Run the check; then commit.\n",
            code: 1,
            findings: [
                ste("8.1", "When you write punctuation", {
                    text: "Run the check; then commit.",
                    line: 1,
                    problem: "The sentence has a semicolon.",
                }),
            ],
        },
        {
            name: "should",
            text: "You should run it.\n",
            code: 1,
            findings: [modal("You should run it.", 1, "should")],
        },
        {
            name: "May",
            text: "It May fail.\n",
            code: 1,
            findings: [modal("It May fail.", 1, "May")],
        },
        {
            name: "4 words in one list item",
            text: "- It might, would, shall, or could stop.\n",
            code: 1,
            findings: [
                modal("It might, would, shall, or could stop.", 1, "might"),
                modal("It might, would, shall, or could stop.", 1, "would"),
                modal("It might, would, shall, or could stop.", 1, "shall"),
                modal("It might, would, shall, or could stop.", 1, "could"),
            ],
        },
        // The starting MEMORY.md of test 05 has this sentence. No reviewer of
        // run 05 of #145 found it.
        {
            name: "Ensure",
            text: "Ensure that each total is also in cents.\n",
            code: 1,
            findings: [
                modal("Ensure that each total is also in cents.", 1, "Ensure"),
            ],
        },
        {
            name: "ensures and ensured",
            text: "It ensures a total and ensured a price.\n",
            code: 1,
            findings: [
                modal("It ensures a total and ensured a price.", 1, "ensures"),
                modal("It ensures a total and ensured a price.", 1, "ensured"),
            ],
        },
        {
            name: "IMPORTANT",
            text: "IMPORTANT: Run it.\n",
            code: 1,
            findings: [emphasis("IMPORTANT")],
        },
        {
            name: "CRITICAL",
            text: "CRITICAL: Run it.\n",
            code: 1,
            findings: [emphasis("CRITICAL")],
        },
        {
            name: "MUST",
            text: "MUST: Run it.\n",
            code: 1,
            findings: [emphasis("MUST")],
        },
        {
            name: "NEVER",
            text: "NEVER: Run it.\n",
            code: 1,
            findings: [emphasis("NEVER")],
        },
        {
            name: "ALWAYS",
            text: "ALWAYS: Run it.\n",
            code: 1,
            findings: [emphasis("ALWAYS")],
        },
        {
            name: "NOTE",
            text: "NOTE: Run it.\n",
            code: 1,
            findings: [emphasis("NOTE")],
        },
        {
            name: "WARNING",
            text: "WARNING: Run it.\n",
            code: 1,
            findings: [emphasis("WARNING")],
        },
        {
            name: "CAUTION",
            text: "CAUTION: Do not push. Never push. You must stop.\n",
            code: 0,
            findings: [],
        },
        {
            name: "SHOULD",
            text: "You SHOULD stop.\n",
            code: 1,
            findings: [
                modal("You SHOULD stop.", 1, "SHOULD"),
                ste(null, "Before a step with a risk", {
                    text: "You SHOULD stop.",
                    line: 1,
                    problem: 'The sentence has "SHOULD" in capital letters.',
                }),
            ],
        },
        {
            name: "4 words joined by hyphens",
            text: "Use the state-of-the-art end-of-run report in docs/a-b-c-d.md.\n",
            code: 1,
            findings: [
                ste("2.2", "When you write a multi-word noun", {
                    text: "Use the state-of-the-art end-of-run report in docs/a-b-c-d.md.",
                    line: 1,
                    problem:
                        'The noun "state-of-the-art" has 4 words joined by hyphens.',
                }),
                iso("When you put the text in sections and lists", {
                    text: "Use the state-of-the-art end-of-run report in docs/a-b-c-d.md.",
                    path: "AGENTS.md",
                    line: 1,
                    problem:
                        'The pointer target "docs/a-b-c-d.md" does not exist.',
                }),
            ],
        },
        {
            name: "code block",
            text: `Run this command:\n\n\`\`\`sh\n${words(30)}; echo MUST should a-b-c-d-e\n\`\`\`\n`,
            code: 0,
            findings: [],
        },
        {
            name: "code span",
            text: `${words(24)} \`${words(10)}; MUST should a-b-c-d-e\`.\n`,
            code: 0,
            findings: [],
        },
        {
            name: "straight quotes",
            text: `${words(24)} "${words(5)}; MUST should a-b-c-d-e".\n`,
            code: 0,
            findings: [],
        },
        {
            name: "curly quotes",
            text: `${words(24)} “It should; MUST”.\n`,
            code: 0,
            findings: [],
        },
        {
            name: "single quotes",
            text: `${words(24)} 'It may; NEVER'.\n`,
            code: 0,
            findings: [],
        },
        {
            name: "period in straight quotes",
            text: `${words(15)} "Stop the run." ${words(15)}.\n`,
            code: 0,
            findings: [],
        },
        {
            name: "exclamation mark in curly quotes",
            text: `${words(15)} “Stop now!” ${words(15)}.\n`,
            code: 0,
            findings: [],
        },
        {
            name: "10 words in parentheses",
            text: `${words(24)} (${words(10)}).\n`,
            code: 0,
            findings: [],
        },
        {
            name: "26 words in parentheses",
            text: `${words(3)} (${words(26)}).\n`,
            code: 1,
            findings: [long(words(26), 1)],
        },
        {
            name: "colon at the end of a line",
            text: `${words(20)}:\n\n- ${words(20)}.\n`,
            code: 0,
            findings: [],
        },
        {
            name: "wrapped sentence",
            text: `# Title\n\n${words(13)}\n${words(13)}.\n`,
            code: 1,
            findings: [long(`${words(13)}\n${words(13)}.`, 3)],
        },
        {
            name: "30-word heading",
            text: `# ${words(30)}\n`,
            code: 0,
            findings: [],
        },
        {
            name: "frontmatter description",
            text: `---\nname: a-b-c-d-e\ndescription: "Use it; it \\"should\\" stop."\n---\n\nBody.\n`,
            code: 1,
            findings: [
                ste("8.1", "When you write punctuation", {
                    text: 'Use it; it \\"should\\" stop.',
                    line: 3,
                    problem: "The sentence has a semicolon.",
                }),
            ],
        },
        {
            name: "25-word sentence",
            text: `# Title\n\n${words(25)}.\n`,
            code: 0,
            findings: [],
        },
    ] as const;

    it.for(texts)("$name", ({ text, code, findings }) => {
        const result = check(text);
        expect({ code: result.code, findings: result.findings }).toEqual({
            code,
            findings,
        });
    });

    const badArgs = [
        {
            name: "exit 2 for a missing file",
            args: (folder: string) => [
                join(folder, "missing.md"),
                "--project",
                folder,
            ],
            stderr: "missing.md",
        },
        {
            name: "exit 2 for an unknown option",
            args: (folder: string) => [
                join(folder, "AGENTS.md"),
                "--project",
                folder,
                "--bad",
            ],
            stderr: "Unknown option '--bad'",
        },
        {
            name: "exit 2 for no --project",
            args: (folder: string) => [join(folder, "AGENTS.md")],
            stderr: "Missing --project <folder>.",
        },
        {
            name: "exit 2 for no file",
            args: (folder: string) => ["--project", folder],
            stderr: "No file to check.",
        },
        {
            name: "exit 2 for a missing project folder",
            args: (folder: string) => [
                join(folder, "AGENTS.md"),
                "--project",
                join(folder, "missing"),
            ],
            stderr: "Project folder not found:",
        },
    ] as const;

    it.for(badArgs)("$name", ({ args, stderr }) => {
        const folder = project({ "AGENTS.md": "# Title\n" });
        const result = run(args(folder));
        expect(result).toMatchObject({ code: 2, stdout: "" });
        expect(result.stderr).toContain(stderr);
    });
});

describe("check script, rule 3.4", () => {
    const passive = (text: string, words: string) =>
        ste("3.4", "When you write a verb", {
            text,
            line: 1,
            problem: `The sentence has "${words}": "can", "must", or "will" with "be" and a past participle.`,
        });

    const sentences = [
        {
            name: "must be closed",
            text: "The file must be closed.\n",
            code: 1,
            findings: [passive("The file must be closed.", "must be closed")],
        },
        {
            name: "can also be easily found",
            text: "It can also be easily found.\n",
            code: 1,
            findings: [
                passive(
                    "It can also be easily found.",
                    "can also be easily found",
                ),
            ],
        },
        {
            name: "will not be done",
            text: "The run will not be done.\n",
            code: 1,
            findings: [
                passive("The run will not be done.", "will not be done"),
            ],
        },
        {
            name: "cannot be read",
            text: "It cannot be read.\n",
            code: 1,
            findings: [passive("It cannot be read.", "cannot be read")],
        },
        {
            name: "active verb",
            text: "You can find it.\n",
            code: 0,
            findings: [],
        },
        {
            name: '"is" with a past participle',
            text: "The file is closed.\n",
            code: 0,
            findings: [],
        },
        {
            name: "adjective after be",
            text: "It will be ready.\n",
            code: 0,
            findings: [],
        },
        {
            name: "quoted text",
            text: 'Write "it can be used".\n',
            code: 0,
            findings: [],
        },
        {
            name: "code span",
            text: "Write `must be done`.\n",
            code: 0,
            findings: [],
        },
    ] as const;

    it.for(sentences)("$name", ({ text, code, findings }) => {
        const result = check(text);
        expect({ code: result.code, findings: result.findings }).toEqual({
            code,
            findings,
        });
    });
});

describe("check script, glossary rules", () => {
    const glossary = [
        "# Glossary",
        "",
        "**Operator**:",
        "The human who controls a project.",
        "_Avoid_: user, project owner",
        "",
        "**dry run**:",
        "A test that changes no file.",
        "",
    ].join("\n");

    const glossaryCases = [
        // The glossary only permits a word. Round 4 of #265 confirmed 2
        // findings that came only from the _Avoid_ list of a glossary.
        {
            name: "_Avoid_ word and term in a different case",
            files: {
                "GLOSSARY.md": glossary,
                "AGENTS.md":
                    "Ask the user. The operators approve. Do a Dry run.\n",
            },
            paths: ["AGENTS.md"],
        },
        {
            name: "_Avoid_ lines of the glossary",
            files: { "GLOSSARY.md": glossary },
            paths: ["GLOSSARY.md"],
        },
        // #299 removed the bold-term check: each bold term of the Skills was
        // a term definition.
        {
            name: "bold term",
            files: {
                "AGENTS.md":
                    "An **Operator** starts an **agent**. A **widget:** runs.\n",
            },
            paths: ["AGENTS.md"],
        },
    ] as const;

    it.for(glossaryCases)("$name", ({ files, paths }) => {
        expect(checkFiles(project(files), [...paths]).findings).toEqual([]);
    });
});
