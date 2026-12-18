import { spawnSync } from "node:child_process";
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { expect, onTestFinished } from "vitest";

export const script = join(
    import.meta.dirname,
    "../../../../../src/skills/writing/agent-instructions/scripts/check.ts",
);

export function run(args: string[]) {
    const result = spawnSync("node", [script, ...args], { encoding: "utf8" });
    return {
        code: result.status,
        stdout: result.stdout,
        stderr: result.stderr,
    };
}

// Makes a new project folder with the given files, keyed by relative path.
// The test deletes the folder when it finishes.
export function project(files: Record<string, string>) {
    const folder = mkdtempSync(join(tmpdir(), "check-script-"));
    onTestFinished(() => rmSync(folder, { recursive: true, force: true }));
    for (const [path, text] of Object.entries(files)) {
        mkdirSync(dirname(join(folder, path)), { recursive: true });
        writeFileSync(join(folder, path), text);
    }
    return folder;
}

// Runs the check script on the given files of a project folder.
export function checkFiles(folder: string, paths: string[]) {
    const result = run([
        ...paths.map((path) => join(folder, path)),
        "--project",
        folder,
    ]);
    return { ...result, ...JSON.parse(result.stdout) };
}

export const skill = (name: string, description: string, extra = "") =>
    `---\nname: ${name}\ndescription: "${description}"\n${extra}---\n\n# Title\n`;

export function iso(
    heading: string,
    fields: { text: string; path: string; line: number; problem: string },
) {
    return {
        reviewer: "ISO 24495-1",
        rule: null,
        ruleFile: "references/plain-language-rules.md",
        heading,
        ...fields,
        path: expect.stringMatching(new RegExp(`/${fields.path}$`)),
    };
}
