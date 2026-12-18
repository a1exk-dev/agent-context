import { describe, expect, it } from "vitest";
import { checkFiles, project, skill } from "./check-script-helpers.ts";

function loading(
    ruleFile: string,
    heading: string,
    fields: { text: string; path: string; line: number; problem: string },
) {
    return {
        reviewer: "loading",
        rule: null,
        ruleFile,
        heading,
        ...fields,
        path: expect.stringMatching(new RegExp(`/${fields.path}$`)),
    };
}

// A code block of the given number of lines of 100 bytes each. The text
// rules skip code blocks.
const codeBlock = (lines: number) =>
    `\`\`\`\n${`${"x".repeat(99)}\n`.repeat(lines - 2)}\`\`\`\n`;

// The Codex file of a Skill, with the value of allow_implicit_invocation.
const openai = (implicit: boolean) =>
    `interface:\n  display_name: "A"\npolicy:\n  allow_implicit_invocation: ${implicit}\n`;

// A Skill folder "a" that obeys each rule of the Agent Skills specification.
const goodSkill = (text = skill("a", "When you test, use this skill.")) => ({
    "a/SKILL.md": text,
    "a/agents/openai.yaml": openai(true),
});

const spec = (
    heading: string,
    fields: { text: string; path: string; line: number; problem: string },
) => loading("references/agent-skills-spec.md", heading, fields);

function noCodexFile(path: string) {
    return spec("When you write or edit a Skill: the agents/openai.yaml file", {
        text: "---",
        path,
        line: 1,
        problem:
            "The Skill has no agents/openai.yaml. Write the file in the write job, and in each job for a Manual-only Skill. In the edit job for a different Skill, give a warning that recommends the file.",
    });
}

// The frontmatter findings of the SKILL.md at the given path.
const frontIn = (path: string) => ({
    front: (text: string, line: number, problem: string) =>
        spec("When you write the folder and the frontmatter", {
            text,
            path,
            line,
            problem,
        }),
    notPermitted: (key: string, line: number, text: string) =>
        spec("When you write the folder and the frontmatter", {
            text,
            path,
            line,
            problem: `The frontmatter field "${key}" is not permitted. Write only "name" and "description", and "disable-model-invocation: true" in a Manual-only Skill.`,
        }),
});

const { front, notPermitted } = frontIn("a/SKILL.md");
const badName = frontIn("Bad--Name/SKILL.md");

const at = (path: string, text: string, line: number, target: string) =>
    loading("references/loading-rules.md", "When you select a feature", {
        text,
        path,
        line,
        problem: `The file imports "${target}" with an @path line.`,
    });

describe("check script, loading rules", () => {
    const skills = [
        {
            name: "SKILL.md of more than 20,000 bytes",
            files: goodSkill(
                skill("a", "When you test, use this skill.") + codeBlock(210),
            ),
            paths: ["a/SKILL.md"],
            code: 1,
            findings: [
                loading(
                    "references/loading-rules.md",
                    "When you examine the file size",
                    {
                        text: "---",
                        path: "a/SKILL.md",
                        line: 1,
                        problem: expect.stringMatching(
                            /^SKILL\.md has 20\d{3} bytes\. The limit is 20,000 bytes\.$/,
                        ),
                    },
                ),
            ],
        },
        {
            name: "SKILL.md of 500 lines",
            files: goodSkill(
                `${skill("a", "When you test, use this skill.")}${"\n".repeat(494)}`,
            ),
            paths: ["a/SKILL.md"],
            code: 1,
            findings: [
                loading(
                    "references/agent-skills-spec.md",
                    "When you write the body",
                    {
                        text: "---",
                        path: "a/SKILL.md",
                        line: 1,
                        problem:
                            "SKILL.md has 500 lines. The limit is less than 500 lines.",
                    },
                ),
            ],
        },
        {
            name: "SKILL.md of 499 lines",
            files: goodSkill(
                `${skill("a", "When you test, use this skill.")}${"\n".repeat(493)}`,
            ),
            paths: ["a/SKILL.md"],
            code: 0,
            findings: [],
        },
        {
            name: "each Skill frontmatter problem",
            files: {
                "Bad--Name/SKILL.md": `---\nname: Bad--Name\ndescription: ""\nlicense: MIT\nmodel: x\n---\n\n# Title\n`,
            },
            paths: ["Bad--Name/SKILL.md"],
            code: 1,
            findings: [
                badName.front(
                    "name: Bad--Name",
                    2,
                    'The name "Bad--Name" is not 1 to 64 lowercase letters, digits, and hyphens, with no hyphen at the start or end and no "--".',
                ),
                badName.front(
                    'description: ""',
                    3,
                    "The description has 0 characters. The limit is 1 to 1024 characters.",
                ),
                badName.notPermitted("license", 4, "license: MIT"),
                badName.notPermitted("model", 5, "model: x"),
                noCodexFile("Bad--Name/SKILL.md"),
            ],
        },
        {
            name: "disable-model-invocation in a Manual-only Skill",
            files: {
                "a/SKILL.md": skill(
                    "a",
                    "When you test, use this skill.",
                    "disable-model-invocation: true\n",
                ),
                "a/agents/openai.yaml":
                    "policy:\n  allow_implicit_invocation: false\n",
            },
            paths: ["a/SKILL.md"],
            code: 0,
            findings: [],
        },
        {
            name: "disable-model-invocation with no Codex manual-only file",
            files: {
                "a/SKILL.md": skill(
                    "a",
                    "When you test, use this skill.",
                    "disable-model-invocation: true\n",
                ),
            },
            paths: ["a/SKILL.md"],
            code: 1,
            findings: [
                front(
                    "disable-model-invocation: true",
                    4,
                    'The frontmatter field "disable-model-invocation" is permitted only in a Manual-only Skill. A Manual-only Skill also has agents/openai.yaml with "allow_implicit_invocation: false" under "policy:".',
                ),
                noCodexFile("a/SKILL.md"),
            ],
        },
        {
            name: "name that is not the folder name, and a long description",
            files: goodSkill(skill("b", "x".repeat(1025))),
            paths: ["a/SKILL.md"],
            code: 1,
            findings: [
                front("name: b", 2, 'The name "b" is not the folder name "a".'),
                front(
                    `description: "${"x".repeat(1025)}"`,
                    3,
                    "The description has 1025 characters. The limit is 1 to 1024 characters.",
                ),
                spec("When you write the description", {
                    text: `description: "${"x".repeat(1025)}"`,
                    path: "a/SKILL.md",
                    line: 3,
                    problem:
                        'The description does not start with its condition. Write the condition first: "When ..., use this skill."',
                }),
            ],
        },
        {
            name: "SKILL.md with no frontmatter",
            files: goodSkill("# Title\n"),
            paths: ["a/SKILL.md"],
            code: 1,
            findings: [
                front("# Title", 1, "The frontmatter has no name."),
                front("# Title", 1, "The frontmatter has no description."),
                front(
                    "# Title",
                    1,
                    "SKILL.md does not start with YAML frontmatter.",
                ),
            ],
        },
        {
            name: "description in a block scalar",
            files: goodSkill(
                `---\nname: a\ndescription: >\n  When you test,\n  use this skill.\n---\n\n# Title\n`,
            ),
            paths: ["a/SKILL.md"],
            code: 0,
            findings: [],
        },
        {
            name: "entry files from the root of 32 KiB or more",
            files: {
                "AGENTS.md": codeBlock(170),
                "CLAUDE.md": "@AGENTS.md\n",
                "sub/AGENTS.md": codeBlock(162),
            },
            paths: ["sub/AGENTS.md"],
            code: 1,
            findings: [
                loading(
                    "references/loading-rules.md",
                    "When you examine the file size",
                    {
                        text: "```",
                        path: "sub/AGENTS.md",
                        line: 1,
                        problem:
                            "The entry files from the project root to this file have 32827 bytes. The limit is less than 32,768 bytes.",
                    },
                ),
            ],
        },
        {
            name: "entry file of 200 lines",
            files: { "CLAUDE.md": codeBlock(200) },
            paths: ["CLAUDE.md"],
            code: 1,
            findings: [
                loading(
                    "references/loading-rules.md",
                    "When you examine the file size",
                    {
                        text: "```",
                        path: "CLAUDE.md",
                        line: 1,
                        problem:
                            "CLAUDE.md has 200 lines. The limit is less than 200 lines.",
                    },
                ),
            ],
        },
        {
            name: "@path lines in CLAUDE.md, but not @AGENTS.md",
            files: {
                "CLAUDE.md":
                    "@AGENTS.md\n@docs/a.md\n\nAsk @alex, or mail a@b.md. Do not write `@docs/b.md`.\n",
            },
            paths: ["CLAUDE.md"],
            code: 1,
            findings: [at("CLAUDE.md", "@docs/a.md", 2, "@docs/a.md")],
        },
        {
            name: "@AGENTS.md in docs/agents/x.md",
            files: { "docs/agents/x.md": "Read @AGENTS.md first.\n" },
            paths: ["docs/agents/x.md"],
            code: 1,
            findings: [
                at(
                    "docs/agents/x.md",
                    "Read @AGENTS.md first.",
                    1,
                    "@AGENTS.md",
                ),
            ],
        },
    ] as const;

    it.for(skills)("$name", ({ files, paths, code, findings }) => {
        const result = checkFiles(project(files), [...paths]);
        expect({ code: result.code, findings: result.findings }).toEqual({
            code,
            findings,
        });
    });
});

describe("check script, loading rules for platform files", () => {
    const feature = (path: string, problem: string) =>
        loading("references/loading-rules.md", "When you select a feature", {
            text: "Run the check.",
            path,
            line: 1,
            problem,
        });

    const platformFiles = [
        {
            name: ".claude/rules/ file",
            files: { ".claude/rules/a.md": "Run the check.\n" },
            paths: [".claude/rules/a.md"],
            findings: [
                feature(
                    ".claude/rules/a.md",
                    'The file is in ".claude/rules/". Only Claude Code reads this folder. Put the text in AGENTS.md or CLAUDE.md.',
                ),
            ],
        },
        {
            name: "AGENTS.override.md",
            files: { "AGENTS.override.md": "Run the check.\n" },
            paths: ["AGENTS.override.md"],
            findings: [
                feature(
                    "AGENTS.override.md",
                    'The file is "AGENTS.override.md". Only Codex reads this file. Put the text in AGENTS.md.',
                ),
            ],
        },
        {
            name: "same text in AGENTS.md and in docs/agents/",
            files: {
                "AGENTS.md": "Run the check.\n",
                "docs/agents/a.md": "Run the check.\n",
            },
            paths: ["AGENTS.md", "docs/agents/a.md"],
            findings: [],
        },
    ] as const;

    it.for(platformFiles)("$name", ({ files, paths, findings }) => {
        expect(checkFiles(project(files), [...paths]).findings).toEqual(
            findings,
        );
    });
});

describe("check script, Agent Skills specification rules", () => {
    const codex = (text: string, line: number, problem: string) =>
        spec("When you write or edit a Skill: the agents/openai.yaml file", {
            text,
            path: "a/agents/openai.yaml",
            line,
            problem,
        });

    const condition = (description: string, problem: string) =>
        spec("When you write the description", {
            text: `description: "${description}"`,
            path: "a/SKILL.md",
            line: 3,
            problem,
        });

    const compatibility = `compatibility: "${"x".repeat(501)}"`;

    const skills = [
        {
            name: "Skill that obeys each rule",
            files: {
                "a/SKILL.md": `---\nname: a\ndescription: >\n  Before you test,\n  use this skill.\n# A comment.\ndisable-model-invocation: true\n---\n\n# Title\n`,
                "a/agents/openai.yaml": openai(false),
            },
            findings: [],
        },
        {
            name: "no text after the frontmatter",
            files: goodSkill(
                '---\nname: a\ndescription: "When you test, use this skill."\n---\n',
            ),
            findings: [
                front(
                    "---",
                    1,
                    "SKILL.md has no Markdown text after the frontmatter.",
                ),
            ],
        },
        {
            name: "no closing frontmatter line",
            files: goodSkill("---\nname: a\n\n# Title\n"),
            findings: [
                front("---", 1, "The frontmatter has no name."),
                front("---", 1, "The frontmatter has no description."),
                front("---", 1, 'The frontmatter has no closing "---" line.'),
            ],
        },
        {
            name: "4 fields that are not permitted",
            files: goodSkill(
                skill(
                    "a",
                    "When you test, use this skill.",
                    `license: MIT\n${compatibility}\nmetadata:\n  version: 1.0\nallowed-tools: Read\n`,
                ),
            ),
            findings: [
                notPermitted("license", 4, "license: MIT"),
                notPermitted("compatibility", 5, compatibility),
                notPermitted("metadata", 6, "metadata:"),
                notPermitted("allowed-tools", 8, "allowed-tools: Read"),
            ],
        },
        {
            name: "Use this skill when",
            files: goodSkill(skill("a", "Use this skill when you test.")),
            findings: [
                condition(
                    "Use this skill when you test.",
                    'The description has "Use this skill when". Write the condition first: "When ..., use this skill."',
                ),
            ],
        },
        {
            name: "condition not first",
            files: goodSkill(
                skill("a", "Tests the code. Use it when you test."),
            ),
            findings: [
                condition(
                    "Tests the code. Use it when you test.",
                    'The description does not start with its condition. Write the condition first: "When ..., use this skill."',
                ),
            ],
        },
        {
            name: "no agents/openai.yaml",
            files: {
                "a/SKILL.md": skill("a", "When you test, use this skill."),
            },
            findings: [noCodexFile("a/SKILL.md")],
        },
        {
            name: "allow_implicit_invocation: false",
            files: { ...goodSkill(), "a/agents/openai.yaml": openai(false) },
            findings: [
                codex(
                    "  allow_implicit_invocation: false",
                    4,
                    'In a Skill that is not a Manual-only Skill, write "allow_implicit_invocation: true" under "policy:".',
                ),
            ],
        },
        {
            name: "no allow_implicit_invocation",
            files: {
                ...goodSkill(),
                "a/agents/openai.yaml": 'interface:\n  display_name: "A"\n',
            },
            findings: [
                codex(
                    "interface:",
                    1,
                    'agents/openai.yaml has no "allow_implicit_invocation" under "policy:".',
                ),
            ],
        },
    ] as const;

    it.for(skills)("$name", ({ files, findings }) => {
        expect(checkFiles(project(files), ["a/SKILL.md"]).findings).toEqual(
            findings,
        );
    });

    const colon =
        'The value of "description" has ":" before a space or at the end of the line. Put the value in quotation marks.';

    const yamlCases = [
        {
            name: "colon in a plain value",
            field: "description: When you test: use this skill.",
            line: 3,
            text: "description: When you test: use this skill.",
            problem: colon,
        },
        {
            name: "colon in a folded line",
            field: "description: When you test,\n  use this: skill.",
            line: 4,
            text: "  use this: skill.",
            problem: colon,
        },
        {
            name: "escaped single quote",
            field: "description: \"When you test, use \\'a\\' skill.\"",
            line: 3,
            text: "description: \"When you test, use \\'a\\' skill.\"",
            problem:
                'The value of "description" has the escape "\\\'", which YAML does not read.',
        },
        {
            name: "text after the closing quote",
            field: 'description: "When you test" use this skill.',
            line: 3,
            text: 'description: "When you test" use this skill.',
            problem:
                'The value of "description" has text after its closing quotation mark.',
        },
        {
            name: "no closing quote",
            field: 'description: "When you test, use this skill.',
            line: 3,
            text: 'description: "When you test, use this skill.',
            problem:
                'The value of "description" has no closing quotation mark.',
        },
        {
            name: "value starts with *",
            field: "description: *When* you test, use this skill.",
            line: 3,
            text: "description: *When* you test, use this skill.",
            problem:
                'The value of "description" starts with "*". Put the value in quotation marks.',
        },
        {
            name: "duplicate key",
            field: 'description: "When you test, use this skill."\nname: a',
            line: 4,
            text: "name: a",
            problem: 'The frontmatter has the key "name" two times.',
        },
        {
            name: "line that is not key: value",
            field: 'description: "When you test, use this skill."\nuse this skill',
            line: 4,
            text: "use this skill",
            problem: 'The line is not a "key: value" line.',
        },
    ] as const;

    it.for(yamlCases)(
        "finds the YAML error: $name",
        ({ field, line, text, problem }) => {
            const folder = project(
                goodSkill(`---\nname: a\n${field}\n---\n\n# Title\n`),
            );
            expect(checkFiles(folder, ["a/SKILL.md"]).findings).toContainEqual(
                front(text, line, problem),
            );
        },
    );
});
