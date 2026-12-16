import { mkdirSync, mkdtempSync, symlinkSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { checkSkillsLock, readInstalledFolders } from "../../scripts/check.ts";

function lock(...names: string[]) {
    return JSON.stringify({
        version: 2,
        skills: Object.fromEntries(
            names.map((name) => [
                name,
                { source: "mattpocock/skills", sourceType: "github" },
            ]),
        ),
    });
}

describe("checkSkillsLock", () => {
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
});
