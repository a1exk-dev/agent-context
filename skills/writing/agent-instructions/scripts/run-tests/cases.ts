// The case-file check: reads and examines each case folder
// `<folder>/cases/<name>/` with its `case.json` and `project/`, and the
// file `load.json` of a load test with the `project/` beside it.

import { existsSync, readdirSync, readFileSync, statSync } from "node:fs";
import { basename, dirname, join, resolve } from "node:path";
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

const LOAD_FIELDS = ["skill", "mustLoad", "mustNotLoad"];

const LOAD_FIX =
    "Correct load.json and its folder. The folder holds load.json and project/. load.json holds `skill` (the path of the edited Skill folder, relative to the folder of load.json), `mustLoad` (a list of requests that must load the Skill), and `mustNotLoad` (a list of near requests that must not load it).";

function caseFileError(message: string, fix = FIX): EngineError {
    return new EngineError({ cause: "case-file", message, fix });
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

const isTextList = (value: unknown): value is string[] =>
    Array.isArray(value) && value.every(isText);

// Reads the JSON object of the file `path` with only the fields `fields`.
// The folder of the file must also hold `project/`. Gives the object and
// the absolute path of its Skill folder.
function readObject(
    path: string,
    fields: string[],
    fail: (problem: string) => EngineError,
): { data: Record<string, unknown>; skill: string } {
    const dir = dirname(path);
    const file = basename(path);
    if (!isDir(join(dir, "project"))) throw fail("project/ is not a folder.");
    let data: unknown;
    try {
        data = JSON.parse(readFileSync(path, "utf8"));
    } catch (error) {
        throw fail(`${file} is not readable JSON. ${(error as Error).message}`);
    }
    if (typeof data !== "object" || data === null || Array.isArray(data)) {
        throw fail(`${file} is not a JSON object.`);
    }
    const unknown = Object.keys(data).filter((key) => !fields.includes(key));
    if (unknown.length > 0) throw fail(`unknown field ${unknown.join(", ")}.`);
    const { skill } = data as Record<string, unknown>;
    if (!isText(skill)) throw fail("`skill` is not a path.");
    const skillDir = resolve(dir, skill);
    if (!existsSync(join(skillDir, "SKILL.md"))) {
        throw fail(`\`skill\` ${skillDir} has no SKILL.md.`);
    }
    return { data: data as Record<string, unknown>, skill: skillDir };
}

function readCase(dir: string, name: string): Case {
    const fail = (problem: string) =>
        caseFileError(`Case "${name}": ${problem}`);
    const { data, skill } = readObject(join(dir, "case.json"), FIELDS, fail);
    const { prompt, answers = [], statements } = data;
    if (!isText(prompt)) throw fail("`prompt` is not text.");
    if (!isTextList(answers)) {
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
    return { name, dir, skill, prompt, answers, statements };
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

export type Load = {
    // The absolute paths of the edited Skill folder and the start project.
    skill: string;
    project: string;
    mustLoad: string[];
    mustNotLoad: string[];
};

// The load test of the file `file`.
export function readLoad(file: string): Load {
    const fail = (problem: string) =>
        caseFileError(`${resolve(file)}: ${problem}`, LOAD_FIX);
    const path = resolve(file);
    const { data, skill } = readObject(path, LOAD_FIELDS, fail);
    const { mustLoad, mustNotLoad } = data;
    for (const [field, value] of Object.entries({ mustLoad, mustNotLoad })) {
        if (!isTextList(value) || value.length === 0) {
            throw fail(`\`${field}\` is not a list of requests.`);
        }
    }
    return {
        skill,
        project: join(dirname(path), "project"),
        mustLoad: mustLoad as string[],
        mustNotLoad: mustNotLoad as string[],
    };
}
