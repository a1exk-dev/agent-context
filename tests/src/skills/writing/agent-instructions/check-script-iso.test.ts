import { describe, expect, it } from "vitest";
import { checkFiles, iso, project, skill } from "./check-script-helpers.ts";

const generalHeading = (text: string) =>
    iso("When you put the text in sections and lists", {
        text,
        path: "AGENTS.md",
        line: 1,
        problem: `The heading "${text}" is applicable to all subjects.`,
    });

const image = (text: string, problem: string) =>
    iso("When you select the words and the tone", {
        text,
        path: "AGENTS.md",
        line: 1,
        problem,
    });

const pointer = (
    path: string,
    line: number,
    heading: string | null,
    text: string,
    targets: string[],
) => ({
    path: expect.stringMatching(new RegExp(`/${path}$`)),
    line,
    heading,
    text,
    targets,
});

describe("check script, ISO 24495-1 rules", () => {
    const pointers = {
        "docs/agents/commit.md":
            "# Commit\n\n- Run the check before each commit.\n- Push the branch.\n",
        "skills/a/SKILL.md": skill("a", "When you test, use this skill."),
        "skills/a/references/b.md": "# B\n",
        "AGENTS.md": [
            "# Agents",
            "",
            "Read `docs/agents/` first.",
            "",
            "## Before a commit",
            "",
            "Read `docs/agents/commit.md` before a commit. Then obey",
            "docs/agents/missing.md. Read `skills/<name>/SKILL.md` and `node:fs`.",
            "",
            "- Run the check before each commit.",
            "- Push the branch.",
            "",
        ].join("\n"),
    };

    const pointerAbove = {
        ...pointers,
        "skills/a/references/c.md":
            "Read `references/b.md` and `SKILL.md` when you test.\n",
    };

    const headings = {
        "skills/a/SKILL.md": `${skill("a", "When you test, use this skill.")}\n## When you stage files\n\n## Before the first \`git add\`\n`,
        "skills/a/references/b.md": [
            "# B",
            "",
            'Stage the files as "When you stage files" in `SKILL.md` tells you.',
            'Read the section "Before the first `git add`" of `SKILL.md`.',
            "",
        ].join("\n"),
    };

    const placeholder = {
        "AGENTS.md":
            "Requires Node.js 22.18. Read `skills/<name>/SKILL.md`, `node:fs`, and and/or.\n",
    };

    const texts = [
        {
            name: "heading General",
            files: { "AGENTS.md": "# General\n" },
            path: "AGENTS.md",
            findings: [generalHeading("General")],
        },
        {
            name: "heading Notes",
            files: { "AGENTS.md": "## Notes\n" },
            path: "AGENTS.md",
            findings: [generalHeading("Notes")],
        },
        {
            name: "heading other:",
            files: { "AGENTS.md": "### other:\n" },
            path: "AGENTS.md",
            findings: [generalHeading("other:")],
        },
        {
            name: "heading Misc",
            files: { "AGENTS.md": "## Misc\n" },
            path: "AGENTS.md",
            findings: [generalHeading("Misc")],
        },
        {
            name: "headings General rules and Before a commit",
            files: { "AGENTS.md": "## General rules\n\n## Before a commit\n" },
            path: "AGENTS.md",
            findings: [],
        },
        {
            name: "Markdown image",
            files: { "AGENTS.md": "See ![flow](flow.png) first.\n" },
            path: "AGENTS.md",
            findings: [
                image(
                    "See ![flow](flow.png) first.",
                    "The sentence has an image.",
                ),
            ],
        },
        {
            name: "img tag",
            files: { "AGENTS.md": 'See <img src="a.png"> here.\n' },
            path: "AGENTS.md",
            findings: [
                image(
                    'See <img src="a.png"> here.',
                    "The sentence has an image.",
                ),
            ],
        },
        {
            name: "Mermaid diagram",
            files: { "AGENTS.md": "```mermaid\ngraph TD\n```\n" },
            path: "AGENTS.md",
            findings: [image("```mermaid", "The file has a Mermaid diagram.")],
        },
        {
            name: "image in a code block",
            files: { "AGENTS.md": "```md\n![x](y.png)\n```\n" },
            path: "AGENTS.md",
            findings: [],
        },
        {
            name: "missing pointer target and sentence copied from a target",
            files: pointers,
            path: "AGENTS.md",
            findings: [
                iso("When you put the text in sections and lists", {
                    text: "Then obey\ndocs/agents/missing.md.",
                    path: "AGENTS.md",
                    line: 7,
                    problem:
                        'The pointer target "docs/agents/missing.md" does not exist.',
                }),
                iso("When you select the text", {
                    text: "Run the check before each commit.",
                    path: "AGENTS.md",
                    line: 10,
                    problem:
                        'The sentence of 6 words is also in the pointer target "docs/agents/commit.md".',
                }),
            ],
        },
        {
            name: "pointer target in a folder above the file",
            files: pointerAbove,
            path: "skills/a/references/c.md",
            findings: [],
        },
        {
            name: "pointer that quotes a heading of its target",
            files: headings,
            path: "skills/a/references/b.md",
            findings: [],
        },
        {
            name: "quoted heading that the pointer target does not have",
            files: {
                ...headings,
                "skills/a/references/b.md": [
                    "# B",
                    "",
                    "When you commit, do the steps of",
                    '"When you commit" in `SKILL.md`.',
                    "",
                ].join("\n"),
            },
            path: "skills/a/references/b.md",
            findings: [
                iso("When you put the text in sections and lists", {
                    text: 'When you commit, do the steps of\n"When you commit" in `SKILL.md`.',
                    path: "skills/a/references/b.md",
                    line: 3,
                    problem:
                        'The pointer target "SKILL.md" has no heading "When you commit".',
                }),
            ],
        },
        {
            name: "name or placeholder",
            files: placeholder,
            path: "AGENTS.md",
            findings: [],
        },
    ] as const;

    it.for(texts)("$name", ({ files, path, findings }) => {
        expect(checkFiles(project(files), [path]).findings).toEqual(findings);
    });

    const pointerCases = [
        {
            name: "pointers of each sentence that names a file path",
            files: pointers,
            path: "AGENTS.md",
            pointers: [
                pointer(
                    "AGENTS.md",
                    3,
                    "Agents",
                    "Read `docs/agents/` first.",
                    ["docs/agents/"],
                ),
                pointer(
                    "AGENTS.md",
                    7,
                    "Before a commit",
                    "Read `docs/agents/commit.md` before a commit.",
                    ["docs/agents/commit.md"],
                ),
                pointer(
                    "AGENTS.md",
                    7,
                    "Before a commit",
                    "Then obey\ndocs/agents/missing.md.",
                    ["docs/agents/missing.md"],
                ),
            ],
        },
        {
            name: "pointer to a target in a folder above the file",
            files: pointerAbove,
            path: "skills/a/references/c.md",
            pointers: [
                pointer(
                    "skills/a/references/c.md",
                    1,
                    null,
                    "Read `references/b.md` and `SKILL.md` when you test.",
                    ["references/b.md", "SKILL.md"],
                ),
            ],
        },
        {
            name: "no pointer for a name or a placeholder",
            files: placeholder,
            path: "AGENTS.md",
            pointers: [],
        },
    ] as const;

    it.for(pointerCases)("$name", ({ files, path, pointers }) => {
        expect(checkFiles(project(files), [path]).pointers).toEqual(pointers);
    });
});
