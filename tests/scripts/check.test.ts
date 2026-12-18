import {
    mkdirSync,
    mkdtempSync,
    rmSync,
    symlinkSync,
    writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { describe, expect, it, onTestFinished } from "vitest";
import {
    checkBunPin,
    checkInstructions,
    checkOpenaiYaml,
    checkPublishManifest,
    checkRepo,
    checkSkillLinks,
    checkSkillPaths,
    checkSkillsLock,
    findSkillFiles,
    readInstalledFolders,
} from "../../scripts/check.ts";

// Vitest runs on Node, which has no Bun.YAML. JSON is valid YAML, so the
// tests write frontmatter as JSON and parse it with JSON.parse.
const parseYaml = JSON.parse;

function skill(path: string, frontmatter: object, body = "Body\n") {
    return { path, text: `---\n${JSON.stringify(frontmatter)}\n---\n${body}` };
}

// Makes a temporary folder, and deletes it when the test finishes.
function tempFolder(prefix: string) {
    const root = mkdtempSync(join(tmpdir(), prefix));
    onTestFinished(() => rmSync(root, { recursive: true, force: true }));
    return root;
}

// Makes a project folder with the given files.
function project(files: Record<string, string>) {
    const root = tempFolder("check-instructions-");
    for (const [path, text] of Object.entries(files)) {
        mkdirSync(dirname(join(root, path)), { recursive: true });
        writeFileSync(join(root, path), text);
    }
    return root;
}

describe("checkRepo", () => {
    const long = "a".repeat(65);
    // "é" is 2 bytes, so the check must count bytes, not characters.
    const sized = (name: string, bytes: number) => {
        const file = skill(`src/skills/writing/${name}/SKILL.md`, {
            name,
            description: "Sized.",
        });
        const pad = bytes - Buffer.byteLength(file.text) - 2;
        return { ...file, text: `${file.text}é${"x".repeat(pad)}` };
    };
    const bigVendor = skill("vendor/skills/engineering/Big_one/SKILL.md", {
        name: "Big_one",
        metadata: { internal: true },
    });

    const repos = [
        {
            name: "valid Skill",
            files: [
                skill("src/skills/writing/foo/SKILL.md", {
                    name: "foo",
                    description: "Does foo.",
                }),
            ],
            expected: [],
        },
        {
            name: "SKILL.md in a Category folder",
            files: [
                skill("src/skills/writing/SKILL.md", {
                    name: "writing",
                    description: "Not a Skill.",
                }),
            ],
            expected: [
                {
                    level: "error",
                    message:
                        "src/skills/writing/SKILL.md: category folders must not contain SKILL.md",
                },
            ],
        },
        {
            name: "name differs from its folder",
            files: [
                skill("src/skills/writing/foo/SKILL.md", {
                    name: "bar",
                    description: "Does foo.",
                }),
            ],
            expected: [
                {
                    level: "error",
                    message:
                        "src/skills/writing/foo/SKILL.md: name 'bar' does not match folder 'foo'",
                },
            ],
        },
        {
            name: "name not kebab-case",
            files: [
                skill("src/skills/writing/Foo_bar/SKILL.md", {
                    name: "Foo_bar",
                    description: "Does foo.",
                }),
            ],
            expected: [
                {
                    level: "error",
                    message:
                        "src/skills/writing/Foo_bar/SKILL.md: invalid name 'Foo_bar'",
                },
            ],
        },
        {
            name: "64-character name",
            files: [
                skill(`src/skills/writing/${"a".repeat(64)}/SKILL.md`, {
                    name: "a".repeat(64),
                    description: "Ok.",
                }),
            ],
            expected: [],
        },
        {
            name: "65-character name",
            files: [
                skill(`src/skills/writing/${long}/SKILL.md`, {
                    name: long,
                    description: "Too long.",
                }),
            ],
            expected: [
                {
                    level: "error",
                    message: `src/skills/writing/${long}/SKILL.md: invalid name '${long}'`,
                },
            ],
        },
        {
            name: "1024-character description",
            files: [
                skill("src/skills/writing/max/SKILL.md", {
                    name: "max",
                    description: "d".repeat(1024),
                }),
            ],
            expected: [],
        },
        {
            name: "empty description",
            files: [
                skill("src/skills/writing/empty/SKILL.md", {
                    name: "empty",
                    description: "",
                }),
            ],
            expected: [
                {
                    level: "error",
                    message:
                        "src/skills/writing/empty/SKILL.md: description must be 1-1024 characters",
                },
            ],
        },
        {
            name: "1025-character description",
            files: [
                skill("src/skills/writing/long/SKILL.md", {
                    name: "long",
                    description: "d".repeat(1025),
                }),
            ],
            expected: [
                {
                    level: "error",
                    message:
                        "src/skills/writing/long/SKILL.md: description must be 1-1024 characters",
                },
            ],
        },
        {
            name: "20000-byte SKILL.md",
            files: [sized("fits", 20000)],
            expected: [],
        },
        {
            name: "20001-byte SKILL.md",
            files: [sized("big", 20001)],
            expected: [
                {
                    level: "error",
                    message:
                        "src/skills/writing/big/SKILL.md: 20001 bytes (max 20000), move detail into references/",
                },
            ],
        },
        {
            name: "same name in 2 Categories",
            files: [
                skill("src/skills/writing/foo/SKILL.md", {
                    name: "foo",
                    description: "A.",
                }),
                skill("src/skills/coding/foo/SKILL.md", {
                    name: "foo",
                    description: "B.",
                }),
                skill("src/skills/coding/bar/SKILL.md", {
                    name: "bar",
                    description: "C.",
                }),
            ],
            expected: [
                { level: "error", message: "duplicate skill names: foo" },
            ],
        },
        {
            name: "Vendor Skill with no metadata",
            files: [
                skill("vendor/skills/engineering/foo/SKILL.md", {
                    name: "foo",
                    description: "Does foo.",
                }),
            ],
            expected: [
                {
                    level: "error",
                    message:
                        "vendor/skills/engineering/foo/SKILL.md: Vendor Skill needs metadata.internal: true",
                },
            ],
        },
        {
            name: 'Vendor Skill with internal as the text "true"',
            files: [
                skill("vendor/skills/engineering/bar/SKILL.md", {
                    name: "bar",
                    description: "Does bar.",
                    metadata: { internal: "true" },
                }),
            ],
            expected: [
                {
                    level: "error",
                    message:
                        "vendor/skills/engineering/bar/SKILL.md: Vendor Skill needs metadata.internal: true",
                },
            ],
        },
        {
            name: "Vendor Skill with no size, name, or description check",
            files: [
                {
                    ...bigVendor,
                    text: `${bigVendor.text}${"x".repeat(20001)}`,
                },
            ],
            expected: [],
        },
        {
            name: "same name in src/skills/ and vendor/skills/",
            files: [
                skill("src/skills/engineering/tdd/SKILL.md", {
                    name: "tdd",
                    description: "Ours.",
                }),
                skill("vendor/skills/engineering/tdd/SKILL.md", {
                    name: "tdd",
                    metadata: { internal: true },
                }),
            ],
            expected: [
                { level: "error", message: "duplicate skill names: tdd" },
            ],
        },
        {
            name: "different names in src/skills/ and vendor/skills/",
            files: [
                skill("src/skills/engineering/tdd/SKILL.md", {
                    name: "tdd",
                    description: "Ours.",
                }),
                skill("vendor/skills/engineering/grilling/SKILL.md", {
                    name: "grilling",
                    metadata: { internal: true },
                }),
            ],
            expected: [],
        },
        {
            name: "Vendor Skill name differs from its folder",
            files: [
                skill("vendor/skills/engineering/foo/SKILL.md", {
                    name: "bar",
                    metadata: { internal: true },
                }),
            ],
            expected: [
                {
                    level: "error",
                    message:
                        "vendor/skills/engineering/foo/SKILL.md: name 'bar' does not match folder 'foo'",
                },
            ],
        },
        {
            name: "Vendor Rule above 3072 bytes",
            files: [
                {
                    path: "vendor/rules/writing/huge.md",
                    text: "x".repeat(3073),
                },
            ],
            expected: [],
        },
        {
            name: "2048-byte Rule",
            files: [
                { path: "src/rules/writing/small.md", text: "x".repeat(2048) },
            ],
            expected: [],
        },
        {
            name: "2049-byte Rule",
            files: [
                { path: "src/rules/writing/large.md", text: "x".repeat(2049) },
            ],
            expected: [
                {
                    level: "warning",
                    message:
                        "src/rules/writing/large.md: 2049 bytes (aim for 2048)",
                },
            ],
        },
        {
            name: "3072-byte Rule",
            files: [
                { path: "src/rules/writing/edge.md", text: "x".repeat(3072) },
            ],
            expected: [
                {
                    level: "warning",
                    message:
                        "src/rules/writing/edge.md: 3072 bytes (aim for 2048)",
                },
            ],
        },
        {
            name: "3073-byte Rule",
            files: [
                { path: "src/rules/writing/huge.md", text: "x".repeat(3073) },
            ],
            expected: [
                {
                    level: "error",
                    message: "src/rules/writing/huge.md: 3073 bytes (max 3072)",
                },
            ],
        },
        {
            name: "no frontmatter",
            files: [
                {
                    path: "src/skills/writing/none/SKILL.md",
                    text: "# None\n\nBody\n",
                },
            ],
            expected: [
                {
                    level: "error",
                    message:
                        "src/skills/writing/none/SKILL.md: missing frontmatter",
                },
            ],
        },
        {
            name: "frontmatter without its end line",
            files: [
                {
                    path: "src/skills/writing/open/SKILL.md",
                    text: '---\n{"name": "open"}\nBody\n',
                },
            ],
            expected: [
                {
                    level: "error",
                    message:
                        "src/skills/writing/open/SKILL.md: missing frontmatter",
                },
            ],
        },
        {
            name: "invalid YAML, then a next Skill",
            files: [
                {
                    path: "src/skills/writing/bad/SKILL.md",
                    text: '---\n{"name": \n---\nBody\n',
                },
                skill("src/skills/writing/next/SKILL.md", {
                    name: "other",
                    description: "N.",
                }),
            ],
            expected: [
                {
                    level: "error",
                    message:
                        "src/skills/writing/bad/SKILL.md: invalid frontmatter YAML",
                },
                {
                    level: "error",
                    message:
                        "src/skills/writing/next/SKILL.md: name 'other' does not match folder 'next'",
                },
            ],
        },
        {
            name: "empty frontmatter",
            files: [
                {
                    path: "src/skills/writing/empty/SKILL.md",
                    text: "---\n---\nBody\n",
                },
            ],
            expected: [
                {
                    level: "error",
                    message:
                        "src/skills/writing/empty/SKILL.md: invalid frontmatter YAML",
                },
            ],
        },
    ] as const;

    it.for(repos)("$name", ({ files, expected }) => {
        expect(checkRepo([...files], parseYaml)).toEqual(expected);
    });
});

describe("checkOpenaiYaml", () => {
    const foo = skill("src/skills/writing/foo/SKILL.md", {
        name: "foo",
        description: "Does foo.",
    });
    const openai = (yaml: object) => ({
        path: "src/skills/writing/foo/agents/openai.yaml",
        text: JSON.stringify(yaml),
    });
    const valid = {
        interface: {
            display_name: "Foo",
            short_description: "Does foo for the current project",
            default_prompt: "Use $foo to do foo.",
        },
        policy: { allow_implicit_invocation: true },
    };
    const sized = (length: number) =>
        openai({
            ...valid,
            interface: {
                ...valid.interface,
                short_description: "x".repeat(length),
            },
        });
    const problem = (text: string) => ({
        level: "error",
        message: `src/skills/writing/foo/agents/openai.yaml: ${text}`,
    });

    const openaiFiles = [
        {
            name: "valid agents/openai.yaml",
            files: [foo, openai(valid)],
            expected: [],
        },
        {
            name: "no agents/openai.yaml",
            files: [foo],
            expected: [problem("missing, each Skill needs agents/openai.yaml")],
        },
        {
            name: "invalid YAML",
            files: [
                foo,
                {
                    path: "src/skills/writing/foo/agents/openai.yaml",
                    text: "{",
                },
            ],
            expected: [problem("invalid YAML")],
        },
        {
            name: "25-character short_description",
            files: [foo, sized(25)],
            expected: [],
        },
        {
            name: "64-character short_description",
            files: [foo, sized(64)],
            expected: [],
        },
        {
            name: "24-character short_description",
            files: [foo, sized(24)],
            expected: [
                problem("interface.short_description must be 25-64 characters"),
            ],
        },
        {
            name: "65-character short_description",
            files: [foo, sized(65)],
            expected: [
                problem("interface.short_description must be 25-64 characters"),
            ],
        },
        {
            name: "no fields",
            files: [foo, openai({})],
            expected: [
                problem("interface.display_name must be a string"),
                problem("interface.short_description must be 25-64 characters"),
                problem("interface.default_prompt must mention $foo"),
                problem(
                    "policy.allow_implicit_invocation must be true or false",
                ),
            ],
        },
        {
            name: "Vendor Skill",
            files: [{ path: "vendor/skills/writing/foo/SKILL.md", text: "" }],
            expected: [],
        },
        {
            name: "default_prompt without $foo",
            files: [
                foo,
                openai({
                    ...valid,
                    interface: {
                        ...valid.interface,
                        default_prompt: "Do foo.",
                    },
                }),
            ],
            expected: [problem("interface.default_prompt must mention $foo")],
        },
    ] as const;

    it.for(openaiFiles)("$name", ({ files, expected }) => {
        expect(checkOpenaiYaml([...files], parseYaml)).toEqual(expected);
    });
});

describe("checkSkillLinks", () => {
    const foo = { path: "src/skills/writing/foo/SKILL.md", text: "" };
    const target = "../../src/skills/writing/foo";
    const readLink = (links: Record<string, string>) => (path: string) =>
        links[path];

    const linkCases = [
        {
            name: "Skill with its 2 links",
            files: [foo],
            links: {
                ".claude/skills/foo": target,
                ".agents/skills/foo": target,
            },
            expected: [],
        },
        {
            name: "Skill without its links",
            files: [foo],
            links: {},
            expected: [
                {
                    level: "error",
                    message: `.claude/skills/foo: must be a symbolic link to ${target}`,
                },
                {
                    level: "error",
                    message: `.agents/skills/foo: must be a symbolic link to ${target}`,
                },
            ],
        },
        {
            name: "link with a different target",
            files: [foo],
            links: {
                ".claude/skills/foo": "../../.agents/skills/foo",
                ".agents/skills/foo": target,
            },
            expected: [
                {
                    level: "error",
                    message: `.claude/skills/foo: must be a symbolic link to ${target}`,
                },
            ],
        },
        {
            name: "Vendor Skill",
            files: [{ path: "vendor/skills/writing/foo/SKILL.md", text: "" }],
            links: {},
            expected: [],
        },
        {
            name: "references file",
            files: [
                { path: "src/skills/writing/foo/references/a.md", text: "" },
            ],
            links: {},
            expected: [],
        },
        {
            name: "Rule file",
            files: [{ path: "src/rules/writing/bar.md", text: "" }],
            links: {},
            expected: [],
        },
    ] as const;

    it.for(linkCases)("$name", ({ files, links, expected }) => {
        expect(checkSkillLinks([...files], readLink(links))).toEqual(expected);
    });
});

describe("checkBunPin", () => {
    const packageJson = JSON.stringify({ packageManager: "bun@1.4.3" });

    const pins = [
        {
            name: "same tag",
            dockerfile: "FROM oven/bun:1.4.3\nRUN bun install\n",
            expected: [],
        },
        {
            name: "different tag",
            dockerfile: "FROM oven/bun:1.4.2\nRUN bun install\n",
            expected: [
                {
                    level: "error",
                    message:
                        "Dockerfile: oven/bun tag '1.4.2' differs from packageManager 'bun@1.4.3' in package.json",
                },
            ],
        },
    ] as const;

    it.for(pins)("$name", ({ dockerfile, expected }) => {
        expect(checkBunPin(packageJson, dockerfile)).toEqual(expected);
    });
});

describe("checkInstructions", () => {
    const ask = "You should ask for the branch.\n";
    const should = (path: string, line: number) => ({
        level: "error",
        message: `${path}:${line}: The sentence has the non-approved word "should". [When you select a word] "You should ask for the branch."`,
    });

    const instructions = [
        {
            name: "hit in AGENTS.md",
            files: { "AGENTS.md": "You should run the tests.\n" },
            allowList: [],
            expected: [
                {
                    level: "error",
                    message:
                        'AGENTS.md:1: The sentence has the non-approved word "should". [When you select a word] "You should run the tests."',
                },
            ],
        },
        {
            name: "repo files and shipped files, no third-party Skills",
            files: {
                "AGENTS.md": ask,
                "docs/agents/domain.md": ask,
                "src/skills/writing/foo/SKILL.md": `---\nname: foo\ndescription: When you foo, use this skill.\n---\n${ask}`,
                "src/skills/writing/foo/agents/openai.yaml":
                    "policy:\n  allow_implicit_invocation: true\n",
                "src/rules/writing/baz.md": ask,
                ".claude/skills/other/SKILL.md": ask,
            },
            allowList: [],
            expected: [
                should("AGENTS.md", 1),
                should("docs/agents/domain.md", 1),
                should("src/skills/writing/foo/SKILL.md", 5),
                should("src/rules/writing/baz.md", 1),
            ],
        },
        {
            name: "hit in the allow-list",
            files: {
                "AGENTS.md":
                    'Do not write "MUST" as MUST.\n\nYou should run the tests.\n',
            },
            allowList: [
                {
                    path: "AGENTS.md",
                    rule: "Before a step with a risk",
                    text: 'Do not write "MUST" as MUST.',
                    cause: "The sentence gives the word as an example.",
                },
            ],
            expected: [
                {
                    level: "error",
                    message:
                        'AGENTS.md:3: The sentence has the non-approved word "should". [When you select a word] "You should run the tests."',
                },
            ],
        },
    ] as const;

    it.for(instructions)("$name", ({ files, allowList, expected }) => {
        expect(checkInstructions(project(files), [...allowList])).toEqual(
            expected,
        );
    });
});

describe("checkPublishManifest", () => {
    const manifest = (...skills: string[]) =>
        JSON.stringify({ name: "agent-context", skills });
    const foo = skill("src/skills/writing/foo/SKILL.md", {
        name: "foo",
        description: "Does foo.",
    });
    const bar = skill("src/skills/coding/bar/SKILL.md", {
        name: "bar",
        description: "Does bar.",
    });
    const draft = (metadata?: object) =>
        skill("src/skills/writing/draft/SKILL.md", {
            name: "draft",
            description: "Not ready.",
            ...(metadata && { metadata }),
        });
    const problem = (message: string) => ({ level: "error", message });
    const noList = problem(
        ".claude-plugin/plugin.json: Publish manifest must be JSON with a skills list of paths",
    );
    const unlisted = problem(
        "src/skills/writing/draft/SKILL.md: not in the Publish manifest, needs metadata.internal: true",
    );

    const manifests = [
        {
            name: "each Skill in order",
            files: [foo, bar],
            text: manifest(
                "./src/skills/coding/bar",
                "./src/skills/writing/foo",
            ),
            expected: [],
        },
        {
            name: "entries not in alphabetical order",
            files: [foo, bar],
            text: manifest(
                "./src/skills/writing/foo",
                "./src/skills/coding/bar",
            ),
            expected: [
                problem(
                    ".claude-plugin/plugin.json: Publish manifest entries not in alphabetical order",
                ),
            ],
        },
        {
            name: "duplicate entry",
            files: [foo],
            text: manifest(
                "./src/skills/writing/foo",
                "./src/skills/writing/foo",
            ),
            expected: [
                problem(
                    ".claude-plugin/plugin.json: duplicate Publish manifest entry ./src/skills/writing/foo",
                ),
            ],
        },
        {
            name: "entry with an extra folder",
            files: [foo],
            text: manifest(
                "./src/skills/writing/foo",
                "./src/skills/writing/foo/extra",
            ),
            expected: [
                problem(
                    ".claude-plugin/plugin.json: Publish manifest entry ./src/skills/writing/foo/extra must have the form ./src/skills/<category>/<name>",
                ),
            ],
        },
        {
            name: "entry in vendor/skills/",
            files: [foo],
            text: manifest("./src/skills/writing/foo", "./vendor/skills/a/b"),
            expected: [
                problem(
                    ".claude-plugin/plugin.json: Publish manifest entry ./vendor/skills/a/b must have the form ./src/skills/<category>/<name>",
                ),
            ],
        },
        {
            name: "entry without a SKILL.md",
            files: [foo],
            text: manifest(
                "./src/skills/writing/foo",
                "./src/skills/writing/gone",
            ),
            expected: [
                problem(
                    ".claude-plugin/plugin.json: Publish manifest entry ./src/skills/writing/gone has no SKILL.md",
                ),
            ],
        },
        {
            name: "unlisted Skill without metadata",
            files: [foo, draft()],
            text: manifest("./src/skills/writing/foo"),
            expected: [unlisted],
        },
        {
            name: "unlisted Skill with metadata.internal: false",
            files: [foo, draft({ internal: false })],
            text: manifest("./src/skills/writing/foo"),
            expected: [unlisted],
        },
        {
            name: "unlisted Skill with metadata.internal: true",
            files: [foo, draft({ internal: true })],
            text: manifest("./src/skills/writing/foo"),
            expected: [],
        },
        {
            name: "Published Skill with metadata.internal: true",
            files: [draft({ internal: true })],
            text: manifest("./src/skills/writing/draft"),
            expected: [
                problem(
                    "src/skills/writing/draft/SKILL.md: Published Skill must not have metadata.internal: true",
                ),
            ],
        },
        { name: "invalid JSON", files: [foo], text: "{", expected: [noList] },
        {
            name: "no skills list",
            files: [foo],
            text: "{}",
            expected: [noList],
        },
        {
            name: "skills list with a number",
            files: [foo],
            text: '{"skills": [1]}',
            expected: [noList],
        },
    ] as const;

    it.for(manifests)("$name", ({ files, text, expected }) => {
        expect(checkPublishManifest([...files], text, parseYaml)).toEqual(
            expected,
        );
    });
});

describe("findSkillFiles", () => {
    it("finds each SKILL.md, but not in node_modules/ or a hidden folder", () => {
        const root = project({
            "skills/writing/foo/SKILL.md": "",
            "node_modules/pkg/skills/bar/SKILL.md": "",
            ".agents/skills/baz/SKILL.md": "",
        });
        expect(findSkillFiles(root)).toEqual(["skills/writing/foo/SKILL.md"]);
    });
});

describe("checkSkillPaths", () => {
    const outside = (path: string) => ({
        level: "error",
        message: `${path}: SKILL.md outside src/skills/ and vendor/skills/`,
    });

    const skillPaths = [
        {
            name: "SKILL.md in a Category folder of src/skills/",
            path: "src/skills/writing/SKILL.md",
            expected: [],
        },
        {
            name: "SKILL.md in a Category folder of vendor/skills/",
            path: "vendor/skills/engineering/SKILL.md",
            expected: [],
        },
        {
            name: "SKILL.md of a Skill in src/skills/",
            path: "src/skills/writing/foo/SKILL.md",
            expected: [],
        },
        {
            name: "SKILL.md of a Skill in vendor/skills/",
            path: "vendor/skills/engineering/bar/SKILL.md",
            expected: [],
        },
        {
            name: "SKILL.md at the root",
            path: "SKILL.md",
            expected: [outside("SKILL.md")],
        },
        {
            name: "SKILL.md in skills/",
            path: "skills/writing/foo/SKILL.md",
            expected: [outside("skills/writing/foo/SKILL.md")],
        },
        {
            name: "SKILL.md in the references/ folder of a Skill",
            path: "src/skills/writing/foo/references/SKILL.md",
            expected: [outside("src/skills/writing/foo/references/SKILL.md")],
        },
        {
            name: "SKILL.md in vendor/rules/",
            path: "vendor/rules/writing/foo/SKILL.md",
            expected: [outside("vendor/rules/writing/foo/SKILL.md")],
        },
    ] as const;

    it.for(skillPaths)("$name", ({ path, expected }) => {
        expect(checkSkillPaths([path])).toEqual(expected);
    });
});

describe("checkSkillsLock", () => {
    const lock = (...names: string[]) =>
        JSON.stringify({
            version: 2,
            skills: Object.fromEntries(
                names.map((name) => [
                    name,
                    { source: "mattpocock/skills", sourceType: "github" },
                ]),
            ),
        });
    const noSkillsObject = [
        {
            level: "error",
            message:
                "skills-lock.json: skills lock must be JSON with a skills object",
        },
    ];

    const locks = [
        {
            name: "lock names each real folder",
            text: lock("grilling", "tdd"),
            folders: ["tdd", "grilling"],
            expected: [],
        },
        {
            name: "real folder not in the lock",
            text: lock("tdd"),
            folders: ["tdd", "grilling"],
            expected: [
                {
                    level: "error",
                    message:
                        ".agents/skills/grilling: Installed Skill not in skills-lock.json",
                },
            ],
        },
        {
            name: "invalid JSON",
            text: "{",
            folders: ["tdd"],
            expected: noSkillsObject,
        },
        {
            name: "null",
            text: "null",
            folders: ["tdd"],
            expected: noSkillsObject,
        },
        {
            name: "no skills object",
            text: "{}",
            folders: ["tdd"],
            expected: noSkillsObject,
        },
        {
            name: "skills is a list",
            text: '{"skills": []}',
            folders: ["tdd"],
            expected: noSkillsObject,
        },
    ] as const;

    it.for(locks)("$name", ({ text, folders, expected }) => {
        expect(checkSkillsLock(text, [...folders])).toEqual(expected);
    });
});

describe("readInstalledFolders", () => {
    it("gives the real folders and skips the symbolic links", () => {
        const root = tempFolder("installed-");
        const ownSkill = join(root, "src/skills/writing/foo");
        const installed = join(root, ".agents/skills");
        mkdirSync(ownSkill, { recursive: true });
        mkdirSync(join(installed, "tdd"), { recursive: true });
        writeFileSync(join(installed, "tdd/SKILL.md"), "");
        symlinkSync(ownSkill, join(installed, "foo"));
        expect(readInstalledFolders(installed)).toEqual(["tdd"]);
    });

    it("gives no folders when the folder does not exist", () => {
        const root = tempFolder("installed-");
        expect(readInstalledFolders(join(root, ".agents/skills"))).toEqual([]);
    });
});
