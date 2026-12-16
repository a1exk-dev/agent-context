// Repo checks for Skills, Rules, and Agent instructions. Run with
// `bun run check:repo`. scripts/check-allow-list.json gives the permitted hits
// of the agent-instructions check script.

import { Buffer } from "node:buffer";
import { spawnSync } from "node:child_process";
import { existsSync, readdirSync, readFileSync, readlinkSync } from "node:fs";
import { join, relative } from "node:path";

export type RepoFile = { path: string; text: string };
export type Finding = { level: "error" | "warning"; message: string };
export type ParseYaml = (text: string) => unknown;

export function checkRepo(files: RepoFile[], parseYaml: ParseYaml): Finding[] {
    const findings: Finding[] = [];
    const error = (message: string) =>
        findings.push({ level: "error", message });
    const warning = (message: string) =>
        findings.push({ level: "warning", message });
    const names: string[] = [];

    for (const file of files) {
        if (file.path.startsWith("src/rules/") && file.path.endsWith(".md")) {
            // Rules load into every session, so keep each one small.
            const size = Buffer.byteLength(file.text);
            if (size > 3072) error(`${file.path}: ${size} bytes (max 3072)`);
            else if (size > 2048)
                warning(`${file.path}: ${size} bytes (aim for 2048)`);
            continue;
        }
        const skillPath = parseSkillPath(file.path);
        if (!skillPath) continue;
        if (skillPath.name === undefined) {
            // Category folders hold Skills, they are not Skills themselves.
            error(`${file.path}: category folders must not contain SKILL.md`);
            continue;
        }

        const frontmatter = parseFrontmatter(file.text, parseYaml);
        if (typeof frontmatter === "string") {
            error(`${file.path}: ${frontmatter}`);
            continue;
        }
        const name = frontmatter.name;
        if (typeof name === "string") names.push(name);
        if (name !== skillPath.name) {
            error(
                `${file.path}: name '${name}' does not match folder '${skillPath.name}'`,
            );
        }
        if (skillPath.isVendor) {
            // A Vendor Skill gets only the structure checks. The skills CLI
            // does not publish a Skill with metadata.internal: true.
            if (!isInternal(frontmatter))
                error(
                    `${file.path}: Vendor Skill needs metadata.internal: true`,
                );
            continue;
        }
        if (
            typeof name !== "string" ||
            !/^[a-z0-9]+(-[a-z0-9]+)*$/.test(name) ||
            name.length > 64
        ) {
            error(`${file.path}: invalid name '${name}'`);
        }
        const description = frontmatter.description;
        if (
            typeof description !== "string" ||
            description.length < 1 ||
            description.length > 1024
        ) {
            error(`${file.path}: description must be 1-1024 characters`);
        }
        // About 5,000 tokens: Claude Code keeps only that much of a Skill after compaction.
        const size = Buffer.byteLength(file.text);
        if (size > 20000) {
            error(
                `${file.path}: ${size} bytes (max 20000), move detail into references/`,
            );
        }
    }

    const dupes = [
        ...new Set(names.filter((name, i) => names.indexOf(name) !== i)),
    ];
    if (dupes.length > 0)
        error(`duplicate skill names: ${dupes.sort().join(", ")}`);
    return findings;
}

// The Publish manifest .claude-plugin/plugin.json lists each Published Skill.
// The skills CLI installs a Skill that the manifest does not list when the
// Skill has no metadata.internal: true, so each unlisted Skill needs it.
// ADR 0002 records why this file is the only list.
export function checkPublishManifest(
    files: RepoFile[],
    manifestText: string,
    parseYaml: ParseYaml,
): Finding[] {
    const findings: Finding[] = [];
    const error = (message: string) =>
        findings.push({ level: "error", message });
    const entries = manifestEntries(manifestText);
    if (!entries) {
        error(
            `${publishManifestPath}: Publish manifest must be JSON with a skills list of paths`,
        );
        return findings;
    }
    const ownSkillTexts = new Map(
        files
            .filter((file) => ownSkillPath(file.path))
            .map((file) => [file.path, file.text]),
    );
    const sorted = [...entries].sort();
    if (entries.some((entry, i) => entry !== sorted[i]))
        error(
            `${publishManifestPath}: Publish manifest entries not in alphabetical order`,
        );
    for (const entry of new Set(
        entries.filter((entry, i) => entries.indexOf(entry) !== i),
    ))
        error(
            `${publishManifestPath}: duplicate Publish manifest entry ${entry}`,
        );
    for (const entry of new Set(entries)) {
        if (
            !entry.startsWith("./") ||
            !ownSkillPath(`${entry.slice(2)}/SKILL.md`)
        ) {
            error(
                `${publishManifestPath}: Publish manifest entry ${entry} must have the form ./src/skills/<category>/<name>`,
            );
        } else if (!ownSkillTexts.has(`${entry.slice(2)}/SKILL.md`)) {
            error(
                `${publishManifestPath}: Publish manifest entry ${entry} has no SKILL.md`,
            );
        }
    }
    const listed = new Set(
        entries.map((entry) => `${entry.slice(2)}/SKILL.md`),
    );
    for (const [path, text] of ownSkillTexts) {
        const frontmatter = parseFrontmatter(text, parseYaml);
        // checkRepo reports a SKILL.md without valid frontmatter.
        if (typeof frontmatter === "string") continue;
        const internal = isInternal(frontmatter);
        if (!listed.has(path) && !internal)
            error(
                `${path}: not in the Publish manifest, needs metadata.internal: true`,
            );
        if (listed.has(path) && internal)
            error(
                `${path}: Published Skill must not have metadata.internal: true`,
            );
    }
    return findings;
}

const publishManifestPath = ".claude-plugin/plugin.json";

// Gives the skills entries of the Publish manifest, or undefined when the
// text is not JSON or skills is not a list of strings.
function manifestEntries(text: string): string[] | undefined {
    let skills: unknown;
    try {
        skills = (JSON.parse(text) as { skills?: unknown } | null)?.skills;
    } catch {
        return undefined;
    }
    if (
        !Array.isArray(skills) ||
        !skills.every((entry) => typeof entry === "string")
    )
        return undefined;
    return skills;
}

// Gives the frontmatter of a SKILL.md as a mapping, or the problem when the
// frontmatter is missing or is not a YAML mapping.
function parseFrontmatter(
    text: string,
    parseYaml: ParseYaml,
):
    | Record<string, unknown>
    | "missing frontmatter"
    | "invalid frontmatter YAML" {
    const lines = text.split(/\r?\n/);
    const end = lines.indexOf("---", 1);
    if (lines[0] !== "---" || end === -1) return "missing frontmatter";
    return (
        parseMapping(lines.slice(1, end).join("\n"), parseYaml) ??
        "invalid frontmatter YAML"
    );
}

// True when the frontmatter has metadata.internal: true. The skills CLI hides
// such a Skill.
function isInternal(frontmatter: Record<string, unknown>): boolean {
    const metadata = frontmatter.metadata as { internal?: unknown } | undefined;
    return metadata?.internal === true;
}

// The parts of a SKILL.md path in src/skills/ or vendor/skills/: of a Skill at
// <root>/skills/<category>/<name>/SKILL.md, or of a Category folder at
// <root>/skills/<category>/SKILL.md, where name is undefined. Undefined for each
// other path. A folder name must not start with a dot.
type SkillPath = {
    isVendor: boolean;
    category: string;
    name: string | undefined;
    folder: string;
};

function parseSkillPath(path: string): SkillPath | undefined {
    const match =
        /^(src|vendor)\/skills\/([^./][^/]*)\/(?:([^./][^/]*)\/)?SKILL\.md$/.exec(
            path,
        );
    if (!match) return undefined;
    return {
        isVendor: match[1] === "vendor",
        category: match[2],
        name: match[3],
        folder: path.slice(0, -"/SKILL.md".length),
    };
}

// The parts of src/skills/<category>/<name>/SKILL.md, or undefined for each
// other path.
function ownSkillPath(
    path: string,
): (SkillPath & { name: string }) | undefined {
    const skillPath = parseSkillPath(path);
    if (!skillPath || skillPath.isVendor || skillPath.name === undefined)
        return undefined;
    return { ...skillPath, name: skillPath.name };
}

// Gives the path of each SKILL.md under `root`, relative to `root`. The walk
// skips node_modules/ and each hidden folder, for example .git/ and .agents/.
// It does not follow symbolic links, and it does not run Git, because the
// check container has no Git.
export function findSkillFiles(root: string, folder = ""): string[] {
    return readdirSync(join(root, folder), { withFileTypes: true })
        .sort((a, b) => a.name.localeCompare(b.name))
        .flatMap((entry) => {
            const path = folder ? `${folder}/${entry.name}` : entry.name;
            if (entry.isFile()) return entry.name === "SKILL.md" ? [path] : [];
            if (
                !entry.isDirectory() ||
                entry.name === "node_modules" ||
                entry.name.startsWith(".")
            )
                return [];
            return findSkillFiles(root, path);
        });
}

// The skills CLI can find a SKILL.md at each path, so a SKILL.md at an old path
// or a stray SKILL.md can be published. Only src/skills/<category>/<name>/ and
// vendor/skills/<category>/<name>/ can hold one. checkRepo reports a SKILL.md
// in a Category folder.
export function checkSkillPaths(paths: string[]): Finding[] {
    return paths
        .filter((path) => !parseSkillPath(path))
        .map((path) => ({
            level: "error",
            message: `${path}: SKILL.md outside src/skills/ and vendor/skills/`,
        }));
}

// Each Skill has agents/openai.yaml, the Codex metadata file. The fields and
// limits follow the openai_yaml.md reference of the OpenAI skill-creator Skill.
export function checkOpenaiYaml(
    files: RepoFile[],
    parseYaml: ParseYaml,
): Finding[] {
    const findings: Finding[] = [];
    const error = (path: string, problem: string) =>
        findings.push({ level: "error", message: `${path}: ${problem}` });
    const paths = new Map(files.map((file) => [file.path, file.text]));

    for (const file of files) {
        const skillPath = ownSkillPath(file.path);
        if (!skillPath) continue;
        const name = skillPath.name;
        const path = `${skillPath.folder}/agents/openai.yaml`;
        const text = paths.get(path);
        if (text === undefined) {
            error(path, "missing, each Skill needs agents/openai.yaml");
            continue;
        }
        const yaml = parseMapping(text, parseYaml);
        if (!yaml) {
            error(path, "invalid YAML");
            continue;
        }
        const ui = (yaml.interface ?? {}) as Record<string, unknown>;
        const policy = (yaml.policy ?? {}) as Record<string, unknown>;
        if (typeof ui.display_name !== "string" || ui.display_name === "")
            error(path, "interface.display_name must be a string");
        const short = ui.short_description;
        if (typeof short !== "string" || short.length < 25 || short.length > 64)
            error(path, "interface.short_description must be 25-64 characters");
        const prompt = ui.default_prompt;
        if (typeof prompt !== "string" || !prompt.includes(`$${name}`))
            error(path, `interface.default_prompt must mention $${name}`);
        if (typeof policy.allow_implicit_invocation !== "boolean")
            error(
                path,
                "policy.allow_implicit_invocation must be true or false",
            );
    }
    return findings;
}

// Each Skill has a symbolic link in .claude/skills/ for Claude Code and in
// .agents/skills/ for Codex and OpenCode, so agents in this repo load it.
// readLink gives the target of a symbolic link, or undefined when the path
// is not a symbolic link.
export function checkSkillLinks(
    files: RepoFile[],
    readLink: (path: string) => string | undefined,
): Finding[] {
    const findings: Finding[] = [];
    for (const file of files) {
        const skillPath = ownSkillPath(file.path);
        if (!skillPath) continue;
        const target = `../../${skillPath.folder}`;
        for (const folder of [".claude/skills", ".agents/skills"]) {
            const path = `${folder}/${skillPath.name}`;
            if (readLink(path) !== target)
                findings.push({
                    level: "error",
                    message: `${path}: must be a symbolic link to ${target}`,
                });
        }
    }
    return findings;
}

// The skills CLI hides a Skill in .agents/skills/ when skills-lock.json names
// it, so each Installed Skill needs an entry. installedFolders holds only the
// real folders of .agents/skills/: a symbolic link to our own Skill needs no
// entry.
export function checkSkillsLock(
    lockText: string,
    installedFolders: string[],
): Finding[] {
    const locked = lockedSkills(lockText);
    if (!locked)
        return [
            {
                level: "error",
                message:
                    "skills-lock.json: skills lock must be JSON with a skills object",
            },
        ];
    return installedFolders
        .filter((name) => !Object.hasOwn(locked, name))
        .map((name) => ({
            level: "error",
            message: `.agents/skills/${name}: Installed Skill not in skills-lock.json`,
        }));
}

// Gives the skills object of skills-lock.json, or undefined when the text is
// not JSON or skills is not an object.
function lockedSkills(text: string): object | undefined {
    let skills: unknown;
    try {
        skills = (JSON.parse(text) as { skills?: unknown } | null)?.skills;
    } catch {
        return undefined;
    }
    if (typeof skills !== "object" || skills === null || Array.isArray(skills))
        return undefined;
    return skills;
}

// Gives the names of the real folders in dir. A symbolic link is not a real
// folder. A repository without Installed Skills has no dir.
export function readInstalledFolders(dir: string): string[] {
    if (!existsSync(dir)) return [];
    return readdirSync(dir, { withFileTypes: true })
        .filter((entry) => entry.isDirectory())
        .map((entry) => entry.name)
        .sort();
}

function readLinkTarget(path: string): string | undefined {
    try {
        return readlinkSync(path);
    } catch {
        return undefined;
    }
}

// The Docker image and CI must run the same Bun, so both pins must match.
export function checkBunPin(
    packageJson: string,
    dockerfile: string,
): Finding[] {
    const pin = (JSON.parse(packageJson) as { packageManager?: unknown })
        .packageManager;
    const tag = /^FROM\s+oven\/bun:(\S+)/m.exec(dockerfile)?.[1];
    if (pin === `bun@${tag}`) return [];
    return [
        {
            level: "error",
            message: `Dockerfile: oven/bun tag '${tag}' differs from packageManager '${pin}' in package.json`,
        },
    ];
}

// The check script of the agent-instructions Skill. The repo obeys the rules
// that this Skill ships.
const instructionScript = join(
    import.meta.dirname,
    "../src/skills/writing/agent-instructions/scripts/check.ts",
);

// One permitted hit of the check script. The repo check ignores each finding
// with the same path, rule, and text. `rule` is the rule number, or the
// heading of the rule section when the rule has no number.
export type AllowedHit = {
    path: string;
    rule: string;
    text: string;
    cause: string;
};

type InstructionFinding = {
    rule: string | null;
    heading: string;
    text: string;
    path: string;
    line: number;
    problem: string;
};

// Runs the check script on the Agent instructions of the project in `root`:
// the repo files and the shipped files. Third-party Skills in .claude/skills/
// are not checked. The check script runs on the runtime of this process, so
// `bun run check` runs it on Bun.
export function checkInstructions(
    root: string,
    allowList: AllowedHit[],
): Finding[] {
    const files = [
        ...["AGENTS.md", "CLAUDE.md", "GLOSSARY.md", "MEMORY.md"].filter(
            (path) => existsSync(join(root, path)),
        ),
        ...markdownFiles(root, "docs/agents"),
        ...markdownFiles(root, "src/skills"),
        ...markdownFiles(root, "src/rules"),
    ];
    return runInstructionScript(root, files)
        .map((finding) => ({
            ...finding,
            rule: finding.rule ?? finding.heading,
        }))
        .filter(
            (finding) =>
                !allowList.some(
                    (hit) =>
                        hit.path === finding.path &&
                        hit.rule === finding.rule &&
                        hit.text === finding.text,
                ),
        )
        .map((finding) => ({
            level: "error",
            message: `${finding.path}:${finding.line}: ${finding.problem} [${finding.rule}] "${finding.text}"`,
        }));
}

function runInstructionScript(
    root: string,
    files: string[],
): InstructionFinding[] {
    if (files.length === 0) return [];
    const run = spawnSync(
        process.execPath,
        [instructionScript, ...files, "--project", "."],
        { cwd: root, encoding: "utf8" },
    );
    if (run.status !== 0 && run.status !== 1)
        throw new Error(`The check script did not run: ${run.stderr}`);
    return (JSON.parse(run.stdout) as { findings: InstructionFinding[] })
        .findings;
}

// Gives the path of each Markdown file under `folder`, relative to `root`.
function markdownFiles(root: string, folder: string): string[] {
    if (!existsSync(join(root, folder))) return [];
    return readdirSync(join(root, folder), {
        recursive: true,
        withFileTypes: true,
    })
        .filter((entry) => entry.isFile() && entry.name.endsWith(".md"))
        .map((entry) => relative(root, join(entry.parentPath, entry.name)))
        .sort();
}

function parseMapping(
    text: string,
    parseYaml: ParseYaml,
): Record<string, unknown> | undefined {
    let value: unknown;
    try {
        value = parseYaml(text);
    } catch {
        return undefined;
    }
    if (typeof value !== "object" || value === null || Array.isArray(value))
        return undefined;
    return value as Record<string, unknown>;
}

function readRepoFiles(): RepoFile[] {
    return ["src/skills", "src/rules", "vendor/skills"].flatMap((root) =>
        readdirSync(root, { recursive: true, withFileTypes: true })
            .filter(
                (entry) =>
                    entry.isFile() &&
                    (entry.name.endsWith(".md") ||
                        entry.name === "openai.yaml"),
            )
            .map((entry) => join(entry.parentPath, entry.name))
            .sort()
            .map((path) => ({ path, text: readFileSync(path, "utf8") })),
    );
}

if (import.meta.main) {
    process.chdir(join(import.meta.dir, ".."));
    const repoFiles = readRepoFiles();
    const findings = [
        ...checkRepo(repoFiles, Bun.YAML.parse),
        ...checkOpenaiYaml(repoFiles, Bun.YAML.parse),
        ...checkSkillLinks(repoFiles, readLinkTarget),
        ...checkPublishManifest(
            repoFiles,
            readFileSync(publishManifestPath, "utf8"),
            Bun.YAML.parse,
        ),
        ...checkSkillPaths(findSkillFiles(".")),
        ...checkSkillsLock(
            readFileSync("skills-lock.json", "utf8"),
            readInstalledFolders(".agents/skills"),
        ),
        ...checkBunPin(
            readFileSync("package.json", "utf8"),
            readFileSync("Dockerfile", "utf8"),
        ),
        ...checkInstructions(
            ".",
            JSON.parse(
                readFileSync("scripts/check-allow-list.json", "utf8"),
            ) as AllowedHit[],
        ),
    ];
    for (const { level, message } of findings)
        console.error(`${level}: ${message}`);
    process.exit(findings.some((finding) => finding.level === "error") ? 1 : 0);
}
