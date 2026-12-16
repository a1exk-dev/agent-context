import { mkdirSync, mkdtempSync, symlinkSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { describe, expect, it } from "vitest";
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

describe("checkRepo", () => {
    it("passes a valid Skill", () => {
        const files = [
            skill("src/skills/writing/foo/SKILL.md", {
                name: "foo",
                description: "Does foo.",
            }),
        ];
        expect(checkRepo(files, parseYaml)).toEqual([]);
    });

    it("fails when a Category folder holds a SKILL.md", () => {
        const files = [
            skill("src/skills/writing/SKILL.md", {
                name: "writing",
                description: "Not a Skill.",
            }),
        ];
        expect(checkRepo(files, parseYaml)).toEqual([
            {
                level: "error",
                message:
                    "src/skills/writing/SKILL.md: category folders must not contain SKILL.md",
            },
        ]);
    });

    it("fails when name does not match its folder", () => {
        const files = [
            skill("src/skills/writing/foo/SKILL.md", {
                name: "bar",
                description: "Does foo.",
            }),
        ];
        expect(checkRepo(files, parseYaml)).toEqual([
            {
                level: "error",
                message:
                    "src/skills/writing/foo/SKILL.md: name 'bar' does not match folder 'foo'",
            },
        ]);
    });

    it("fails when name is not kebab-case", () => {
        const files = [
            skill("src/skills/writing/Foo_bar/SKILL.md", {
                name: "Foo_bar",
                description: "Does foo.",
            }),
        ];
        expect(checkRepo(files, parseYaml)).toEqual([
            {
                level: "error",
                message:
                    "src/skills/writing/Foo_bar/SKILL.md: invalid name 'Foo_bar'",
            },
        ]);
    });

    it("passes a 64-character name and fails a 65-character name", () => {
        const ok = "a".repeat(64);
        const long = "a".repeat(65);
        const files = [
            skill(`src/skills/writing/${ok}/SKILL.md`, {
                name: ok,
                description: "Ok.",
            }),
            skill(`src/skills/writing/${long}/SKILL.md`, {
                name: long,
                description: "Too long.",
            }),
        ];
        expect(checkRepo(files, parseYaml)).toEqual([
            {
                level: "error",
                message: `src/skills/writing/${long}/SKILL.md: invalid name '${long}'`,
            },
        ]);
    });

    it("passes a 1024-character description and fails an empty or longer one", () => {
        const files = [
            skill("src/skills/writing/max/SKILL.md", {
                name: "max",
                description: "d".repeat(1024),
            }),
            skill("src/skills/writing/empty/SKILL.md", {
                name: "empty",
                description: "",
            }),
            skill("src/skills/writing/long/SKILL.md", {
                name: "long",
                description: "d".repeat(1025),
            }),
        ];
        expect(checkRepo(files, parseYaml)).toEqual([
            {
                level: "error",
                message:
                    "src/skills/writing/empty/SKILL.md: description must be 1-1024 characters",
            },
            {
                level: "error",
                message:
                    "src/skills/writing/long/SKILL.md: description must be 1-1024 characters",
            },
        ]);
    });

    it("passes a 20000-byte SKILL.md and fails a 20001-byte one", () => {
        const sized = (name: string, bytes: number) => {
            const file = skill(`src/skills/writing/${name}/SKILL.md`, {
                name,
                description: "Sized.",
            });
            // "é" is 2 bytes, so the check must count bytes, not characters.
            const pad = bytes - Buffer.byteLength(file.text) - 2;
            return { ...file, text: `${file.text}é${"x".repeat(pad)}` };
        };
        const files = [sized("fits", 20000), sized("big", 20001)];
        expect(checkRepo(files, parseYaml)).toEqual([
            {
                level: "error",
                message:
                    "src/skills/writing/big/SKILL.md: 20001 bytes (max 20000), move detail into references/",
            },
        ]);
    });

    it("fails on duplicate Skill names across Categories", () => {
        const files = [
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
        ];
        expect(checkRepo(files, parseYaml)).toEqual([
            { level: "error", message: "duplicate skill names: foo" },
        ]);
    });

    it("fails a Vendor Skill without metadata.internal: true", () => {
        const files = [
            skill("vendor/skills/engineering/foo/SKILL.md", {
                name: "foo",
                description: "Does foo.",
            }),
            skill("vendor/skills/engineering/bar/SKILL.md", {
                name: "bar",
                description: "Does bar.",
                metadata: { internal: "true" },
            }),
        ];
        expect(checkRepo(files, parseYaml)).toEqual([
            {
                level: "error",
                message:
                    "vendor/skills/engineering/foo/SKILL.md: Vendor Skill needs metadata.internal: true",
            },
            {
                level: "error",
                message:
                    "vendor/skills/engineering/bar/SKILL.md: Vendor Skill needs metadata.internal: true",
            },
        ]);
    });

    it("gives a Vendor Skill no size, name, or description check", () => {
        const file = skill("vendor/skills/engineering/Big_one/SKILL.md", {
            name: "Big_one",
            metadata: { internal: true },
        });
        const files = [{ ...file, text: `${file.text}${"x".repeat(20001)}` }];
        expect(checkRepo(files, parseYaml)).toEqual([]);
    });

    it("fails on the same name in src/skills/ and vendor/skills/", () => {
        const files = [
            skill("src/skills/engineering/tdd/SKILL.md", {
                name: "tdd",
                description: "Ours.",
            }),
            skill("vendor/skills/engineering/tdd/SKILL.md", {
                name: "tdd",
                metadata: { internal: true },
            }),
        ];
        expect(checkRepo(files, parseYaml)).toEqual([
            { level: "error", message: "duplicate skill names: tdd" },
        ]);
    });

    it("passes different names in src/skills/ and vendor/skills/", () => {
        const files = [
            skill("src/skills/engineering/tdd/SKILL.md", {
                name: "tdd",
                description: "Ours.",
            }),
            skill("vendor/skills/engineering/grilling/SKILL.md", {
                name: "grilling",
                metadata: { internal: true },
            }),
        ];
        expect(checkRepo(files, parseYaml)).toEqual([]);
    });

    it("fails a Vendor Skill whose name does not match its folder", () => {
        const files = [
            skill("vendor/skills/engineering/foo/SKILL.md", {
                name: "bar",
                metadata: { internal: true },
            }),
        ];
        expect(checkRepo(files, parseYaml)).toEqual([
            {
                level: "error",
                message:
                    "vendor/skills/engineering/foo/SKILL.md: name 'bar' does not match folder 'foo'",
            },
        ]);
    });

    it("gives a Vendor Rule no check", () => {
        const files = [
            { path: "vendor/rules/writing/huge.md", text: "x".repeat(3073) },
        ];
        expect(checkRepo(files, parseYaml)).toEqual([]);
    });

    it("warns on a Rule above 2048 bytes", () => {
        const files = [
            { path: "src/rules/writing/small.md", text: "x".repeat(2048) },
            { path: "src/rules/writing/large.md", text: "x".repeat(2049) },
        ];
        expect(checkRepo(files, parseYaml)).toEqual([
            {
                level: "warning",
                message:
                    "src/rules/writing/large.md: 2049 bytes (aim for 2048)",
            },
        ]);
    });

    it("fails a Rule above 3072 bytes and only warns at 3072 bytes", () => {
        const files = [
            { path: "src/rules/writing/edge.md", text: "x".repeat(3072) },
            { path: "src/rules/writing/huge.md", text: "x".repeat(3073) },
        ];
        expect(checkRepo(files, parseYaml)).toEqual([
            {
                level: "warning",
                message: "src/rules/writing/edge.md: 3072 bytes (aim for 2048)",
            },
            {
                level: "error",
                message: "src/rules/writing/huge.md: 3073 bytes (max 3072)",
            },
        ]);
    });

    it("fails a SKILL.md without frontmatter", () => {
        const files = [
            {
                path: "src/skills/writing/none/SKILL.md",
                text: "# None\n\nBody\n",
            },
            {
                path: "src/skills/writing/open/SKILL.md",
                text: '---\n{"name": "open"}\nBody\n',
            },
        ];
        expect(checkRepo(files, parseYaml)).toEqual([
            {
                level: "error",
                message:
                    "src/skills/writing/none/SKILL.md: missing frontmatter",
            },
            {
                level: "error",
                message:
                    "src/skills/writing/open/SKILL.md: missing frontmatter",
            },
        ]);
    });

    it("fails a SKILL.md with invalid YAML and still checks the next Skill", () => {
        const files = [
            {
                path: "src/skills/writing/bad/SKILL.md",
                text: '---\n{"name": \n---\nBody\n',
            },
            {
                path: "src/skills/writing/empty/SKILL.md",
                text: "---\n---\nBody\n",
            },
            skill("src/skills/writing/next/SKILL.md", {
                name: "other",
                description: "N.",
            }),
        ];
        expect(checkRepo(files, parseYaml)).toEqual([
            {
                level: "error",
                message:
                    "src/skills/writing/bad/SKILL.md: invalid frontmatter YAML",
            },
            {
                level: "error",
                message:
                    "src/skills/writing/empty/SKILL.md: invalid frontmatter YAML",
            },
            {
                level: "error",
                message:
                    "src/skills/writing/next/SKILL.md: name 'other' does not match folder 'next'",
            },
        ]);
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

    it("passes a Skill with a valid agents/openai.yaml", () => {
        expect(checkOpenaiYaml([foo, openai(valid)], parseYaml)).toEqual([]);
    });

    it("fails a Skill without agents/openai.yaml", () => {
        expect(checkOpenaiYaml([foo], parseYaml)).toEqual([
            {
                level: "error",
                message:
                    "src/skills/writing/foo/agents/openai.yaml: missing, each Skill needs agents/openai.yaml",
            },
        ]);
    });

    it("fails invalid YAML", () => {
        const bad = {
            path: "src/skills/writing/foo/agents/openai.yaml",
            text: "{",
        };
        expect(checkOpenaiYaml([foo, bad], parseYaml)).toEqual([
            {
                level: "error",
                message:
                    "src/skills/writing/foo/agents/openai.yaml: invalid YAML",
            },
        ]);
    });

    it("passes a 25- and 64-character short_description and fails 24 and 65", () => {
        const sized = (length: number) =>
            openai({
                ...valid,
                interface: {
                    ...valid.interface,
                    short_description: "x".repeat(length),
                },
            });
        const problem = {
            level: "error",
            message:
                "src/skills/writing/foo/agents/openai.yaml: interface.short_description must be 25-64 characters",
        };
        expect(checkOpenaiYaml([foo, sized(25)], parseYaml)).toEqual([]);
        expect(checkOpenaiYaml([foo, sized(64)], parseYaml)).toEqual([]);
        expect(checkOpenaiYaml([foo, sized(24)], parseYaml)).toEqual([problem]);
        expect(checkOpenaiYaml([foo, sized(65)], parseYaml)).toEqual([problem]);
    });

    it("fails each missing field", () => {
        expect(checkOpenaiYaml([foo, openai({})], parseYaml)).toEqual(
            [
                "interface.display_name must be a string",
                "interface.short_description must be 25-64 characters",
                "interface.default_prompt must mention $foo",
                "policy.allow_implicit_invocation must be true or false",
            ].map((problem) => ({
                level: "error",
                message: `src/skills/writing/foo/agents/openai.yaml: ${problem}`,
            })),
        );
    });

    it("gives a Vendor Skill no agents/openai.yaml check", () => {
        const vendor = {
            path: "vendor/skills/writing/foo/SKILL.md",
            text: "",
        };
        expect(checkOpenaiYaml([vendor], parseYaml)).toEqual([]);
    });

    it("fails a default_prompt that does not mention the Skill", () => {
        const yaml = openai({
            ...valid,
            interface: { ...valid.interface, default_prompt: "Do foo." },
        });
        expect(checkOpenaiYaml([foo, yaml], parseYaml)).toEqual([
            {
                level: "error",
                message:
                    "src/skills/writing/foo/agents/openai.yaml: interface.default_prompt must mention $foo",
            },
        ]);
    });
});

describe("checkSkillLinks", () => {
    const foo = { path: "src/skills/writing/foo/SKILL.md", text: "" };
    const target = "../../src/skills/writing/foo";
    const readLink = (links: Record<string, string>) => (path: string) =>
        links[path];

    it("passes a Skill with its 2 links", () => {
        const links = {
            ".claude/skills/foo": target,
            ".agents/skills/foo": target,
        };
        expect(checkSkillLinks([foo], readLink(links))).toEqual([]);
    });

    it("fails a Skill without its links", () => {
        expect(checkSkillLinks([foo], readLink({}))).toEqual([
            {
                level: "error",
                message: `.claude/skills/foo: must be a symbolic link to ${target}`,
            },
            {
                level: "error",
                message: `.agents/skills/foo: must be a symbolic link to ${target}`,
            },
        ]);
    });

    it("fails a link with a different target", () => {
        const links = {
            ".claude/skills/foo": "../../.agents/skills/foo",
            ".agents/skills/foo": target,
        };
        expect(checkSkillLinks([foo], readLink(links))).toEqual([
            {
                level: "error",
                message: `.claude/skills/foo: must be a symbolic link to ${target}`,
            },
        ]);
    });

    it("gives a Vendor Skill no link check", () => {
        const vendor = {
            path: "vendor/skills/writing/foo/SKILL.md",
            text: "",
        };
        expect(checkSkillLinks([vendor], readLink({}))).toEqual([]);
    });

    it("ignores files that are not a SKILL.md of a Skill", () => {
        const files = [
            { path: "src/skills/writing/foo/references/a.md", text: "" },
            { path: "src/rules/writing/bar.md", text: "" },
        ];
        expect(checkSkillLinks(files, readLink({}))).toEqual([]);
    });
});

describe("checkBunPin", () => {
    const packageJson = JSON.stringify({ packageManager: "bun@1.4.3" });

    it("passes when the Dockerfile tag matches packageManager", () => {
        const dockerfile = "FROM oven/bun:1.4.3\nRUN bun install\n";
        expect(checkBunPin(packageJson, dockerfile)).toEqual([]);
    });

    it("fails when the Dockerfile tag differs from packageManager", () => {
        const dockerfile = "FROM oven/bun:1.4.2\nRUN bun install\n";
        expect(checkBunPin(packageJson, dockerfile)).toEqual([
            {
                level: "error",
                message:
                    "Dockerfile: oven/bun tag '1.4.2' differs from packageManager 'bun@1.4.3' in package.json",
            },
        ]);
    });
});

// Makes a project folder with the given files, for checkInstructions.
function project(files: Record<string, string>) {
    const root = mkdtempSync(join(tmpdir(), "check-instructions-"));
    for (const [path, text] of Object.entries(files)) {
        mkdirSync(dirname(join(root, path)), { recursive: true });
        writeFileSync(join(root, path), text);
    }
    return root;
}

describe("checkInstructions", () => {
    it("runs the check script of the agent-instructions Skill", () => {
        const root = project({ "AGENTS.md": "You should run the tests.\n" });
        expect(checkInstructions(root, [])).toEqual([
            {
                level: "error",
                message:
                    'AGENTS.md:1: The sentence has the non-approved word "should". [When you select a word] "You should run the tests."',
            },
        ]);
    });

    it("checks the repo files and the shipped files, but not third-party Skills", () => {
        const ask = "You should ask for the branch.\n";
        const root = project({
            "AGENTS.md": ask,
            "docs/agents/domain.md": ask,
            "src/skills/writing/foo/SKILL.md": `---\nname: foo\ndescription: When you foo, use this skill.\n---\n${ask}`,
            "src/skills/writing/foo/agents/openai.yaml":
                "policy:\n  allow_implicit_invocation: true\n",
            "src/rules/writing/baz.md": ask,
            ".claude/skills/other/SKILL.md": ask,
        });
        const should = (path: string) => ({
            level: "error",
            message: `${path}:${path.endsWith("SKILL.md") ? 5 : 1}: The sentence has the non-approved word "should". [When you select a word] "You should ask for the branch."`,
        });
        expect(checkInstructions(root, [])).toEqual([
            should("AGENTS.md"),
            should("docs/agents/domain.md"),
            should("src/skills/writing/foo/SKILL.md"),
            should("src/rules/writing/baz.md"),
        ]);
    });

    it("ignores each hit that the allow-list gives", () => {
        const root = project({
            "AGENTS.md":
                'Do not write "MUST" as MUST.\n\nYou should run the tests.\n',
        });
        const allowList = [
            {
                path: "AGENTS.md",
                rule: "Before a step with a risk",
                text: 'Do not write "MUST" as MUST.',
                cause: "The sentence gives the word as an example.",
            },
        ];
        expect(checkInstructions(root, allowList)).toEqual([
            {
                level: "error",
                message:
                    'AGENTS.md:3: The sentence has the non-approved word "should". [When you select a word] "You should run the tests."',
            },
        ]);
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

    it("passes when the Publish manifest lists each Skill in order", () => {
        const files = [foo, bar];
        const text = manifest(
            "./src/skills/coding/bar",
            "./src/skills/writing/foo",
        );
        expect(checkPublishManifest(files, text, parseYaml)).toEqual([]);
    });

    it("fails when the entries are not in alphabetical order", () => {
        const text = manifest(
            "./src/skills/writing/foo",
            "./src/skills/coding/bar",
        );
        expect(checkPublishManifest([foo, bar], text, parseYaml)).toEqual([
            {
                level: "error",
                message:
                    ".claude-plugin/plugin.json: Publish manifest entries not in alphabetical order",
            },
        ]);
    });

    it("fails on a duplicate entry", () => {
        const text = manifest(
            "./src/skills/writing/foo",
            "./src/skills/writing/foo",
        );
        expect(checkPublishManifest([foo], text, parseYaml)).toEqual([
            {
                level: "error",
                message:
                    ".claude-plugin/plugin.json: duplicate Publish manifest entry ./src/skills/writing/foo",
            },
        ]);
    });

    it("fails on an entry that does not have the form ./src/skills/<category>/<name>", () => {
        const text = manifest(
            "./src/skills/writing/foo",
            "./src/skills/writing/foo/extra",
            "./vendor/skills/a/b",
        );
        expect(checkPublishManifest([foo], text, parseYaml)).toEqual([
            {
                level: "error",
                message:
                    ".claude-plugin/plugin.json: Publish manifest entry ./src/skills/writing/foo/extra must have the form ./src/skills/<category>/<name>",
            },
            {
                level: "error",
                message:
                    ".claude-plugin/plugin.json: Publish manifest entry ./vendor/skills/a/b must have the form ./src/skills/<category>/<name>",
            },
        ]);
    });

    it("fails on an entry whose folder has no SKILL.md", () => {
        const text = manifest(
            "./src/skills/writing/foo",
            "./src/skills/writing/gone",
        );
        expect(checkPublishManifest([foo], text, parseYaml)).toEqual([
            {
                level: "error",
                message:
                    ".claude-plugin/plugin.json: Publish manifest entry ./src/skills/writing/gone has no SKILL.md",
            },
        ]);
    });

    it("fails on an unlisted Skill without metadata.internal: true", () => {
        const text = manifest("./src/skills/writing/foo");
        for (const metadata of [undefined, { internal: false }])
            expect(
                checkPublishManifest([foo, draft(metadata)], text, parseYaml),
            ).toEqual([
                {
                    level: "error",
                    message:
                        "src/skills/writing/draft/SKILL.md: not in the Publish manifest, needs metadata.internal: true",
                },
            ]);
    });

    it("passes an unlisted Skill with metadata.internal: true", () => {
        const text = manifest("./src/skills/writing/foo");
        expect(
            checkPublishManifest(
                [foo, draft({ internal: true })],
                text,
                parseYaml,
            ),
        ).toEqual([]);
    });

    it("fails on a Published Skill with metadata.internal: true", () => {
        const text = manifest("./src/skills/writing/draft");
        expect(
            checkPublishManifest([draft({ internal: true })], text, parseYaml),
        ).toEqual([
            {
                level: "error",
                message:
                    "src/skills/writing/draft/SKILL.md: Published Skill must not have metadata.internal: true",
            },
        ]);
    });

    it("fails when the Publish manifest has no list of paths in skills", () => {
        for (const text of ["{", "{}", '{"skills": [1]}'])
            expect(checkPublishManifest([foo], text, parseYaml)).toEqual([
                {
                    level: "error",
                    message:
                        ".claude-plugin/plugin.json: Publish manifest must be JSON with a skills list of paths",
                },
            ]);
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
    it("leaves a SKILL.md in a Category folder to checkRepo", () => {
        expect(
            checkSkillPaths([
                "src/skills/writing/SKILL.md",
                "vendor/skills/engineering/SKILL.md",
            ]),
        ).toEqual([]);
    });

    it("passes a SKILL.md in src/skills/ or vendor/skills/", () => {
        expect(
            checkSkillPaths([
                "src/skills/writing/foo/SKILL.md",
                "vendor/skills/engineering/bar/SKILL.md",
            ]),
        ).toEqual([]);
    });

    it("fails a SKILL.md at each other path", () => {
        const paths = [
            "SKILL.md",
            "skills/writing/foo/SKILL.md",
            "src/skills/writing/foo/references/SKILL.md",
            "vendor/rules/writing/foo/SKILL.md",
        ];
        expect(checkSkillPaths(paths)).toEqual(
            paths.map((path) => ({
                level: "error",
                message: `${path}: SKILL.md outside src/skills/ and vendor/skills/`,
            })),
        );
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

    it("passes when the lock names each real folder", () => {
        expect(
            checkSkillsLock(lock("grilling", "tdd"), ["tdd", "grilling"]),
        ).toEqual([]);
    });

    it("fails a real folder that the lock does not name", () => {
        expect(checkSkillsLock(lock("tdd"), ["tdd", "grilling"])).toEqual([
            {
                level: "error",
                message:
                    ".agents/skills/grilling: Installed Skill not in skills-lock.json",
            },
        ]);
    });

    it("fails when the lock has no skills object", () => {
        for (const text of ["{", "null", "{}", '{"skills": []}'])
            expect(checkSkillsLock(text, ["tdd"])).toEqual([
                {
                    level: "error",
                    message:
                        "skills-lock.json: skills lock must be JSON with a skills object",
                },
            ]);
    });
});

describe("readInstalledFolders", () => {
    it("gives the real folders and skips the symbolic links", () => {
        const root = mkdtempSync(join(tmpdir(), "installed-"));
        const ownSkill = join(root, "src/skills/writing/foo");
        const installed = join(root, ".agents/skills");
        mkdirSync(ownSkill, { recursive: true });
        mkdirSync(join(installed, "tdd"), { recursive: true });
        writeFileSync(join(installed, "tdd/SKILL.md"), "");
        symlinkSync(ownSkill, join(installed, "foo"));
        expect(readInstalledFolders(installed)).toEqual(["tdd"]);
    });

    it("gives no folders when the folder does not exist", () => {
        const root = mkdtempSync(join(tmpdir(), "installed-"));
        expect(readInstalledFolders(join(root, ".agents/skills"))).toEqual([]);
    });
});
