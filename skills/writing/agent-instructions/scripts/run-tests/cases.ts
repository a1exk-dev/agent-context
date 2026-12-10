// The case-file check: reads and examines each case folder
// `<folder>/cases/<name>/` with its `case.json` and `project/`.

import { existsSync, readdirSync, readFileSync, statSync } from "node:fs";
import { join, resolve } from "node:path";
import { EngineError } from "./errors.ts";

export type Statement = { rule: string; claim: string };

export type Case = {
    name: string;
    // The case folder.
    dir: string;
    // The absolute path of the edited Skill folder.
    skill: string;
    prompt: string;
    answers: string[];
    statements: Statement[];
};

const FIELDS = ["skill", "prompt", "answers", "statements"];

const FIX =
    "Correct the case files. Each case folder holds case.json and project/. case.json holds `skill` (the path of the edited Skill folder, relative to the case folder), `prompt` (text), `answers` (a list of option labels), and `statements` (a list of objects with `rule` and `claim`).";

function caseFileError(message: string): EngineError {
    return new EngineError({ cause: "case-file", message, fix: FIX });
}

const isText = (value: unknown): value is string =>
    typeof value === "string" && value.trim() !== "";

const isDir = (path: string) =>
    existsSync(path) && statSync(path).isDirectory();

const isStatement = (item: unknown) =>
    typeof item === "object" &&
    item !== null &&
    isText((item as Statement).rule) &&
    isText((item as Statement).claim);

function readCase(dir: string, name: string): Case {
    const fail = (problem: string) =>
        caseFileError(`Case "${name}": ${problem}`);
    if (!isDir(join(dir, "project"))) throw fail("project/ is not a folder.");
    let data: unknown;
    try {
        data = JSON.parse(readFileSync(join(dir, "case.json"), "utf8"));
    } catch (error) {
        throw fail(
            `case.json is not readable JSON. ${(error as Error).message}`,
        );
    }
    if (typeof data !== "object" || data === null || Array.isArray(data)) {
        throw fail("case.json is not a JSON object.");
    }
    const unknown = Object.keys(data).filter((key) => !FIELDS.includes(key));
    if (unknown.length > 0) throw fail(`unknown field ${unknown.join(", ")}.`);
    const {
        skill,
        prompt,
        answers = [],
        statements,
    } = data as Record<string, unknown>;
    if (!isText(skill)) throw fail("`skill` is not a path.");
    const skillDir = resolve(dir, skill);
    if (!existsSync(join(skillDir, "SKILL.md"))) {
        throw fail(`\`skill\` ${skillDir} has no SKILL.md.`);
    }
    if (!isText(prompt)) throw fail("`prompt` is not text.");
    if (!Array.isArray(answers) || !answers.every(isText)) {
        throw fail("`answers` is not a list of option labels.");
    }
    if (
        !Array.isArray(statements) ||
        statements.length === 0 ||
        !statements.every(isStatement)
    ) {
        throw fail(
            "`statements` is not a list of objects with `rule` and `claim`.",
        );
    }
    return { name, dir, skill: skillDir, prompt, answers, statements };
}

// The cases of the temporary folder `folder`, in name order.
export function readCases(folder: string): Case[] {
    const root = join(folder, "cases");
    if (!isDir(root)) throw caseFileError(`${root} is not a folder.`);
    const names = readdirSync(root)
        .filter((name) => isDir(join(root, name)))
        .sort();
    if (names.length === 0) throw caseFileError(`${root} has no case folder.`);
    return names.map((name) => readCase(join(root, name), name));
}
