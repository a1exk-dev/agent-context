import { mkdirSync, mkdtempSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { describe, expect, it } from "vitest";
import {
    checkBunPin,
    checkInstructions,
    checkOpenaiYaml,
    checkRepo,
    checkRunners,
    checkSkillLinks,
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
            skill("skills/writing/foo/SKILL.md", {
                name: "foo",
                description: "Does foo.",
            }),
        ];
        expect(checkRepo(files, parseYaml)).toEqual([]);
    });

    it("fails when a Category folder holds a SKILL.md", () => {
        const files = [
            skill("skills/writing/SKILL.md", {
                name: "writing",
                description: "Not a Skill.",
            }),
        ];
        expect(checkRepo(files, parseYaml)).toEqual([
            {
                level: "error",
                message:
                    "skills/writing/SKILL.md: category folders must not contain SKILL.md",
            },
        ]);
    });

    it("fails when name does not match its folder", () => {
        const files = [
            skill("skills/writing/foo/SKILL.md", {
                name: "bar",
                description: "Does foo.",
            }),
        ];
        expect(checkRepo(files, parseYaml)).toEqual([
            {
                level: "error",
                message:
                    "skills/writing/foo/SKILL.md: name 'bar' does not match folder 'foo'",
            },
        ]);
    });

    it("fails when name is not kebab-case", () => {
        const files = [
            skill("skills/writing/Foo_bar/SKILL.md", {
                name: "Foo_bar",
                description: "Does foo.",
            }),
        ];
        expect(checkRepo(files, parseYaml)).toEqual([
            {
                level: "error",
                message:
                    "skills/writing/Foo_bar/SKILL.md: invalid name 'Foo_bar'",
            },
        ]);
    });

    it("passes a 64-character name and fails a 65-character name", () => {
        const ok = "a".repeat(64);
        const long = "a".repeat(65);
        const files = [
            skill(`skills/writing/${ok}/SKILL.md`, {
                name: ok,
                description: "Ok.",
            }),
            skill(`skills/writing/${long}/SKILL.md`, {
                name: long,
                description: "Too long.",
            }),
        ];
        expect(checkRepo(files, parseYaml)).toEqual([
            {
                level: "error",
                message: `skills/writing/${long}/SKILL.md: invalid name '${long}'`,
            },
        ]);
    });

    it("passes a 1024-character description and fails an empty or longer one", () => {
        const files = [
            skill("skills/writing/max/SKILL.md", {
                name: "max",
                description: "d".repeat(1024),
            }),
            skill("skills/writing/empty/SKILL.md", {
                name: "empty",
                description: "",
            }),
            skill("skills/writing/long/SKILL.md", {
                name: "long",
                description: "d".repeat(1025),
            }),
        ];
        expect(checkRepo(files, parseYaml)).toEqual([
            {
                level: "error",
                message:
                    "skills/writing/empty/SKILL.md: description must be 1-1024 characters",
            },
            {
                level: "error",
                message:
                    "skills/writing/long/SKILL.md: description must be 1-1024 characters",
            },
        ]);
    });

    it("passes a 20000-byte SKILL.md and fails a 20001-byte one", () => {
        const sized = (name: string, bytes: number) => {
            const file = skill(`skills/writing/${name}/SKILL.md`, {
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
                    "skills/writing/big/SKILL.md: 20001 bytes (max 20000), move detail into references/",
            },
        ]);
    });

    it("fails on duplicate Skill names across Categories", () => {
        const files = [
            skill("skills/writing/foo/SKILL.md", {
                name: "foo",
                description: "A.",
            }),
            skill("skills/coding/foo/SKILL.md", {
                name: "foo",
                description: "B.",
            }),
            skill("skills/coding/bar/SKILL.md", {
                name: "bar",
                description: "C.",
            }),
        ];
        expect(checkRepo(files, parseYaml)).toEqual([
            { level: "error", message: "duplicate skill names: foo" },
        ]);
    });

    it("warns on a Rule above 2048 bytes", () => {
        const files = [
            { path: "rules/writing/small.md", text: "x".repeat(2048) },
            { path: "rules/writing/large.md", text: "x".repeat(2049) },
        ];
        expect(checkRepo(files, parseYaml)).toEqual([
            {
                level: "warning",
                message: "rules/writing/large.md: 2049 bytes (aim for 2048)",
            },
        ]);
    });

    it("fails a Rule above 3072 bytes and only warns at 3072 bytes", () => {
        const files = [
            { path: "rules/writing/edge.md", text: "x".repeat(3072) },
            { path: "rules/writing/huge.md", text: "x".repeat(3073) },
        ];
        expect(checkRepo(files, parseYaml)).toEqual([
            {
                level: "warning",
                message: "rules/writing/edge.md: 3072 bytes (aim for 2048)",
            },
            {
                level: "error",
                message: "rules/writing/huge.md: 3073 bytes (max 3072)",
            },
        ]);
    });

    it("fails a SKILL.md without frontmatter", () => {
        const files = [
            { path: "skills/writing/none/SKILL.md", text: "# None\n\nBody\n" },
            {
                path: "skills/writing/open/SKILL.md",
                text: '---\n{"name": "open"}\nBody\n',
            },
        ];
        expect(checkRepo(files, parseYaml)).toEqual([
            {
                level: "error",
                message: "skills/writing/none/SKILL.md: missing frontmatter",
            },
            {
                level: "error",
                message: "skills/writing/open/SKILL.md: missing frontmatter",
            },
        ]);
    });

    it("fails a SKILL.md with invalid YAML and still checks the next Skill", () => {
        const files = [
            {
                path: "skills/writing/bad/SKILL.md",
                text: '---\n{"name": \n---\nBody\n',
            },
            { path: "skills/writing/empty/SKILL.md", text: "---\n---\nBody\n" },
            skill("skills/writing/next/SKILL.md", {
                name: "other",
                description: "N.",
            }),
        ];
        expect(checkRepo(files, parseYaml)).toEqual([
            {
                level: "error",
                message:
                    "skills/writing/bad/SKILL.md: invalid frontmatter YAML",
            },
            {
                level: "error",
                message:
                    "skills/writing/empty/SKILL.md: invalid frontmatter YAML",
            },
            {
                level: "error",
                message:
                    "skills/writing/next/SKILL.md: name 'other' does not match folder 'next'",
            },
        ]);
    });
});

describe("checkOpenaiYaml", () => {
    const foo = skill("skills/writing/foo/SKILL.md", {
        name: "foo",
        description: "Does foo.",
    });
    const openai = (yaml: object) => ({
        path: "skills/writing/foo/agents/openai.yaml",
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
                    "skills/writing/foo/agents/openai.yaml: missing, each Skill needs agents/openai.yaml",
            },
        ]);
    });

    it("fails invalid YAML", () => {
        const bad = {
            path: "skills/writing/foo/agents/openai.yaml",
            text: "{",
        };
        expect(checkOpenaiYaml([foo, bad], parseYaml)).toEqual([
            {
                level: "error",
                message: "skills/writing/foo/agents/openai.yaml: invalid YAML",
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
                "skills/writing/foo/agents/openai.yaml: interface.short_description must be 25-64 characters",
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
                message: `skills/writing/foo/agents/openai.yaml: ${problem}`,
            })),
        );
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
                    "skills/writing/foo/agents/openai.yaml: interface.default_prompt must mention $foo",
            },
        ]);
    });
});

describe("checkSkillLinks", () => {
    const foo = { path: "skills/writing/foo/SKILL.md", text: "" };
    const target = "../../skills/writing/foo";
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

    it("ignores files that are not a SKILL.md of a Skill", () => {
        const files = [
            { path: "skills/writing/foo/references/a.md", text: "" },
            { path: "rules/writing/bar.md", text: "" },
        ];
        expect(checkSkillLinks(files, readLink({}))).toEqual([]);
    });
});

describe("checkRunners", () => {
    const foo = { path: "skills/writing/foo/SKILL.md", text: "" };
    const dir = "tests/skills/writing/foo";
    const runner = 'import { loadTestMain } from "../../platform/loops.ts";\n';
    const readFile = (files: Record<string, string>) => (path: string) =>
        files[path];

    it("passes a Skill with 2 runners that import the platform module", () => {
        const files = {
            [`${dir}/run-evals.ts`]: runner,
            [`${dir}/run-load-test.ts`]: runner,
        };
        expect(checkRunners([foo], readFile(files))).toEqual([]);
    });

    it("fails a Skill without a runner", () => {
        const files = { [`${dir}/run-evals.ts`]: runner };
        expect(checkRunners([foo], readFile(files))).toEqual([
            {
                level: "error",
                message: `${dir}/run-load-test.ts: missing, each Skill needs run-evals.ts and run-load-test.ts`,
            },
        ]);
    });

    it("fails a runner that does not import the platform module", () => {
        const files = {
            [`${dir}/run-evals.ts`]:
                'import { run } from "./eval-lib.ts";\n// "../../platform/loops.ts"\n',
            [`${dir}/run-load-test.ts`]: runner,
        };
        expect(checkRunners([foo], readFile(files))).toEqual([
            {
                level: "error",
                message: `${dir}/run-evals.ts: must import the platform module tests/skills/platform/`,
            },
        ]);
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
            "skills/writing/foo/SKILL.md": `---\nname: foo\ndescription: When you foo, use this skill.\n---\n${ask}`,
            "skills/writing/foo/agents/openai.yaml":
                "policy:\n  allow_implicit_invocation: true\n",
            "rules/writing/baz.md": ask,
            ".claude/skills/other/SKILL.md": ask,
        });
        const should = (path: string) => ({
            level: "error",
            message: `${path}:${path.endsWith("SKILL.md") ? 5 : 1}: The sentence has the non-approved word "should". [When you select a word] "You should ask for the branch."`,
        });
        expect(checkInstructions(root, [])).toEqual([
            should("AGENTS.md"),
            should("docs/agents/domain.md"),
            should("skills/writing/foo/SKILL.md"),
            should("rules/writing/baz.md"),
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
