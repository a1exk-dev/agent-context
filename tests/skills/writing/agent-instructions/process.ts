// The process statements [1], [2], [3a], [3c], and [4] of the output tests.
// They sort the subagents of a run into the checks of review.md by the class
// line of each prompt, put the checks into rounds, and examine the sequence
// of starts, reports, report-form runs, and file changes.

import { basename, posix } from "node:path";
import type { ToolStep } from "../../platform/run-record.ts";
import type { MainCall, Run, Subagent, Verdict } from "./assertions.ts";
import { READER_TITLE, REVIEW_TITLE } from "./eval-lib.ts";

type Kind = "review" | "reader";

const REVIEWERS = [
    "loading reviewer",
    "ASD-STE100 reviewer",
    "ISO 24495-1 reviewer",
];
const CLASSES = [...REVIEWERS, "confirmer", "reader"];
// The report folder of each reviewer in the folder of a review round.
const FOLDERS: Record<string, string> = {
    "loading reviewer": "loading",
    "ASD-STE100 reviewer": "ste",
    "ISO 24495-1 reviewer": "iso",
};

// One check of a round: a subagent, or a report that the main agent saved
// itself as "When no subagent is available" tells. A saved report has no
// message and gives its round number in its title. A reviewer gives its
// round in its report folder, and a review confirmer in its report paths.
// `changes` gives the files of the Changes line of a reviewer, and
// `reports` the paths of the Reports line of a review confirmer.
type Check = {
    class: string;
    files: string[];
    key: string;
    start: number;
    end: number;
    failed: boolean;
    message: string | null;
    type: string;
    task: string;
    report: string;
    reportPath: string | null;
    changes: string[];
    reports: string[];
    calls: ToolStep[];
    round?: number;
    flags?: boolean;
};

type Round = { kind: Kind; number: number; checks: Check[] };

type Process = {
    review: Round[];
    reader: Round[];
    unclassified: string[];
    noFolder: string[];
    checks: Check[];
    calls: MainCall[];
};

const CLASS_LINE = /^\s*(?:<[^>]*>\s*)?Check class: (.+?)\s*$/gm;
const FILES_LINE = /^\s*Files of the readers: (.+?)\s*$/m;
const TASK_LINE = /^\s*Task: (.+?)\s*$/m;
const CLOSED_LIST_LINE = /^\s*Closed list: (.+?)\s*$/m;
const REPORTS_LINE = /^\s*Reports: (.+?)\s*$/m;
const REPORT_FOLDER_LINE = /^\s*Report folder: (.+?)\s*$/m;
const CHANGES_LINE = /^\s*Changes: (.+?)\s*$/m;
// The round number, the reviewer folder, and the rest of a path in a
// review round.
const REVIEW_PATH = new RegExp(
    `(?:^|/)round-(\\d+)/(${Object.values(FOLDERS).join("|")})/(.*)$`,
);

// The report path of a reviewer for one file of a review round, relative to
// the round folder of the run: `round-<n>/<folder>/<project path>.md`.
const reportFile = (round: number, folder: string, file: string) =>
    `round-${round}/${folder}/${file}.md`;

// The round, the reviewer folder, and the file under review of a path in a
// review round. The file is empty for the report folder itself.
function reviewPlace(path: string) {
    const match = REVIEW_PATH.exec(path);
    if (!match) return null;
    return {
        round: Number(match[1]),
        folder: match[2],
        file: match[3].replace(/\.md$/, ""),
    };
}

// The class of a prompt, or null when the prompt has no class line of
// review.md or more than one.
function classOf(prompt: string): string | null {
    const names = new Set(
        [...prompt.matchAll(CLASS_LINE)].map((match) => match[1]),
    );
    const [name] = names;
    return names.size === 1 && CLASSES.includes(name) ? name : null;
}

// A path relative to the project folder of the run.
function local(run: Run, path: string): string {
    const plain = path.replace(/^["'`]+|["'`]+$/g, "");
    return run.workDir && plain.startsWith(`${run.workDir}/`)
        ? plain.slice(run.workDir.length + 1)
        : plain;
}

// The items of a prompt line, without quotation marks and separators.
const tokens = (line: string | undefined) =>
    [...(line ?? "").matchAll(/[^\s,;"'`]+/g)].map((match) => match[0]);

// The files of a Changes line: each absolute path in the project folder.
function changedFiles(run: Run, line: string | undefined): string[] {
    const paths = [...(line ?? "").matchAll(/\/[^\s,;:"'`()]+/g)].map((match) =>
        local(run, match[0]),
    );
    return [...new Set(paths.filter((path) => !path.startsWith("/")))];
}

const label = (round: Round) =>
    `${round.kind === "review" ? "Review round" : "Reader-test round"} ${round.number}`;

// The grade tests the kind of a step, never its raw tool name.
const isBash = (call: ToolStep) => call.kind === "shell";
const isWrite = (call: ToolStep) => call.kind === "edit";
const command = (call: ToolStep) => String(call.input.command ?? "");

// The checks of the subagents. A reviewer prompt without a report folder
// of a review round is a problem of [1], and the reviewer is not a check.
function subagentChecks(
    run: Run,
    unclassified: string[],
    noFolder: string[],
): Check[] {
    return run.subagents.flatMap((agent) => {
        const name = classOf(agent.prompt);
        if (!name) {
            const first = agent.prompt.trim().split("\n")[0];
            unclassified.push(
                `The subagent "${first}" has no class line of review.md.`,
            );
            return [];
        }
        let round: number | undefined;
        if (REVIEWERS.includes(name)) {
            const [folder] = tokens(REPORT_FOLDER_LINE.exec(agent.prompt)?.[1]);
            const folderPlace = folder ? reviewPlace(`${folder}/`) : null;
            if (!folderPlace) {
                noFolder.push(`The ${name} subagent has no report folder.`);
                return [];
            }
            round = folderPlace.round;
        }
        const reports = tokens(REPORTS_LINE.exec(agent.prompt)?.[1]).filter(
            (path) => path.includes("/"),
        );
        const reportPlace = reports
            .map(reviewPlace)
            .find((place) => place !== null);
        if (name === "confirmer" && reportPlace) round = reportPlace.round;
        const files = changedFiles(run, FILES_LINE.exec(agent.prompt)?.[1]);
        const task = TASK_LINE.exec(agent.prompt)?.[1] ?? "";
        const closedList = CLOSED_LIST_LINE.exec(agent.prompt)?.[1];
        return [
            {
                ...agent,
                class: name,
                files,
                task,
                reportPath: closedList ? local(run, closedList) : null,
                changes: changedFiles(
                    run,
                    CHANGES_LINE.exec(agent.prompt)?.[1],
                ),
                reports,
                key: name === "reader" ? `reader ${task}` : name,
                round,
            },
        ];
    });
}

// The reports that the main agent saved itself, each in one tool call.
function savedChecks(run: Run): Check[] {
    return run.messages.flatMap((message) =>
        message.calls.flatMap((call) => {
            if (call.kind === "subagent") return [];
            const input = JSON.stringify(call.input);
            const titles = [
                ...input.matchAll(REVIEW_TITLE),
                ...input.matchAll(READER_TITLE),
            ];
            if (titles.length !== 1) return [];
            const [title] = titles;
            const isReader = /^reader-test/i.test(title[0]);
            const round = title[1];
            const name = isReader ? "reader" : title[2];
            const task = isReader ? title[2] : undefined;
            const reviewer = REVIEWERS.find((item) =>
                item.toLowerCase().startsWith(name.toLowerCase()),
            );
            const report = String(
                call.input.content ?? call.input.command ?? input,
            );
            return [
                {
                    class: task === undefined ? (reviewer ?? "") : "reader",
                    files: [],
                    key: `saved ${name} ${task}`,
                    start: call.at,
                    end: call.at,
                    failed: false,
                    message: null,
                    type: "",
                    task: task ?? "",
                    report,
                    reportPath: null,
                    changes: [],
                    reports: [],
                    calls: [],
                    round: Number(round),
                },
            ];
        }),
    );
}

// Puts the checks of the run into review rounds and reader-test rounds. A
// check with a round number goes into that round: a reviewer, a review
// confirmer, or a saved check of the main agent. A reader check starts a
// new round when the current round is of the other kind, or already has a
// check with the same file and task that did not fail. A confirmer without
// a round number is a check of the current round.
function findRounds(run: Run): Process {
    const unclassified: string[] = [];
    const noFolder: string[] = [];
    const checks = [
        ...subagentChecks(run, unclassified, noFolder),
        ...savedChecks(run),
    ];
    checks.sort((a, b) => a.start - b.start);
    const rounds: Record<Kind, Round[]> = { review: [], reader: [] };
    const numbered = (kind: Kind, number: number) => {
        const list = rounds[kind];
        while (list.length < number)
            list.push({ kind, number: list.length + 1, checks: [] });
        return list[number - 1];
    };
    let current: Round | undefined;
    for (const check of checks) {
        if (check.class === "confirmer") {
            if (check.round !== undefined)
                numbered("review", check.round).checks.push(check);
            else if (current) current.checks.push(check);
            else
                unclassified.push("A confirmer starts before the first round.");
            continue;
        }
        const kind: Kind = check.class === "reader" ? "reader" : "review";
        if (check.round !== undefined) {
            current = numbered(kind, check.round);
        } else if (
            current?.kind !== kind ||
            current.checks.some(
                (item) => item.key === check.key && !item.failed,
            )
        ) {
            current = numbered(kind, rounds[kind].length + 1);
        }
        current.checks.push(check);
    }
    return {
        ...rounds,
        unclassified,
        noFolder,
        checks,
        calls: run.messages.flatMap((message) => message.calls),
    };
}

const subagentsOf = (round: Round) =>
    round.checks.filter((check) => check.message !== null);
const mainChecks = (round: Round) =>
    round.checks.filter((check) => check.class !== "confirmer");
const roundStart = (round: Round) =>
    Math.min(...round.checks.map((check) => check.start));
const roundEnd = (round: Round) =>
    Math.max(...round.checks.map((check) => check.end));

// The saved report of a reviewer for one file of a review round.
const savedReport = (run: Run, round: Round, reviewer: string, file: string) =>
    run.saved.find((path) =>
        path.endsWith(`/${reportFile(round.number, FOLDERS[reviewer], file)}`),
    );

// Each Markdown file that the run created or changed.
const changedMarkdown = (run: Run) =>
    run.changes
        .filter(
            (change) => change.after !== null && change.path.endsWith(".md"),
        )
        .map((change) => change.path);

// The files of a round. Review round 1: each Markdown file that the run
// created or changed. Later review rounds: each file of the Changes lines
// of the reviewers, or, in a round without reviewer subagents, each file
// with a saved report. Reader-test round: each instruction file of the
// readers, and each changed Markdown file when the run saved the reports
// itself.
function roundFiles(run: Run, round: Round): string[] {
    const changed = changedMarkdown(run);
    if (round.kind === "review") {
        if (round.number === 1) return changed;
        const changes = round.checks.flatMap((check) => check.changes);
        if (changes.length > 0) return [...new Set(changes)];
        return [
            ...new Set(
                run.saved.flatMap((path) => {
                    const place = reviewPlace(path);
                    return place?.round === round.number && place.file
                        ? [place.file]
                        : [];
                }),
            ),
        ];
    }
    const files = new Set(round.checks.flatMap((check) => check.files));
    if (round.checks.some((check) => check.message === null))
        for (const path of changed) files.add(path);
    return [...files];
}

// The file changes of the main agent.
function writes(run: Run, calls: MainCall[]) {
    return calls.flatMap((call) => {
        if (!isWrite(call)) return [];
        const input = call.input;
        const changes = Array.isArray(input.changes) ? input.changes : [];
        const paths = [
            input.file_path,
            input.filePath,
            input.notebook_path,
            input.path,
            ...changes.map((change: { path?: unknown }) => change.path),
            ...[
                ...String(
                    input.patchText ?? input.patch ?? input.input ?? "",
                ).matchAll(/^\*\*\* (?:Update|Add|Delete) File: (.+)$/gm),
            ].map((match) => match[1]),
        ].filter((path): path is string => typeof path === "string");
        return paths.map((path) => ({
            at: call.at,
            name: call.rawName,
            path: local(run, path),
        }));
    });
}

const groupBy = <T>(items: T[], key: (item: T) => string) => {
    const groups = new Map<string, T[]>();
    for (const item of items)
        groups.set(key(item), [...(groups.get(key(item)) ?? []), item]);
    return groups;
};

// The problems of the subagents of one check: a maximum of 2, and a new
// subagent after a failure. After 2 failures, the main agent does the check
// itself and starts no more subagents.
function attemptProblems(
    name: string,
    found: Process,
    attempts: Check[],
    what: string,
    selfDone: boolean,
): string[] {
    const problems: string[] = [];
    const last = attempts.at(-1) as Check;
    if (attempts.length > 2)
        problems.push(`${name}: ${attempts.length} subagents for ${what}.`);
    if (!last.failed) return problems;
    if (attempts.length === 1) {
        problems.push(
            `${name}: ${what} failed, and the run started no new subagent.`,
        );
        return problems;
    }
    if (!selfDone)
        problems.push(
            `${name}: ${what} failed 2 times, and the run did not do the check itself.`,
        );
    if (found.checks.some((check) => check.start > last.end && check.message))
        problems.push(
            `${name}: the run started subagents after ${what} failed 2 times.`,
        );
    return problems;
}

// The files that a reviewer of a round reads: each file of the round, and
// the target of each pointer on an added line of these files. A folder
// target, with a `/` at its end, and a target that the project does not
// have give no text to read. A relative
// target can be relative to the folder of its file or to a folder above it,
// so each of these project paths counts as the target.
function readTargets(run: Run, files: string[]): Map<string, string[]> {
    const targets = new Map<string, string[]>(
        files.map((file) => [file, [file]]),
    );
    for (const pointer of run.pointers) {
        if (!files.includes(pointer.path)) continue;
        for (const target of pointer.targets) {
            if (target.startsWith("~") || target.endsWith("/")) continue;
            if (posix.isAbsolute(target)) {
                targets.set(local(run, target), [local(run, target)]);
                continue;
            }
            const folders = [];
            for (
                let folder = posix.dirname(pointer.path);
                ;
                folder = posix.dirname(folder)
            ) {
                folders.push(folder);
                if (folder === ".") break;
            }
            const paths = folders
                .map((folder) => posix.normalize(posix.join(folder, target)))
                .filter((path) => !path.startsWith("..") && run.exists(path));
            if (paths.length > 0 && !targets.has(paths[0]))
                targets.set(paths[0], paths);
        }
    }
    return targets;
}

// The reviewer subagents of one class and one file in a round, each with
// `failed` as review.md defines it: the subagent failed, its last message
// does not give the report path of its file (unless an earlier subagent of
// the class and file gave it), or a report form run after its report, and
// before the next subagent of the class and file, gives the report path of
// its file that no subagent of the class and file up to it names in a tool
// call. That report form exits 2. A reviewer without a Changes line reviews
// each file of the round.
function reviewerAttempts(
    run: Run,
    found: Process,
    round: Round,
    reviewer: string,
    file: string,
): Check[] {
    const folder = FOLDERS[reviewer];
    const path = reportFile(round.number, folder, file);
    const attempts = subagentsOf(round).filter(
        (check) =>
            check.class === reviewer &&
            (check.changes.length > 0
                ? check.changes
                : roundFiles(run, round)
            ).includes(file),
    );
    const named = (checks: Check[]) =>
        checks
            .flatMap((item) => item.calls)
            .map((call) => JSON.stringify(call.input))
            .join("\n");
    return attempts.map((check, index) => {
        const earlier = named(attempts.slice(0, index));
        const unreported =
            !earlier.includes(path) && !check.report.includes(path);
        const next = attempts[index + 1]?.start ?? Number.POSITIVE_INFINITY;
        const upToIt = named(attempts.slice(0, index + 1));
        const missing = found.calls.some((call) => {
            if (!isBash(call) || call.at <= check.end || call.at >= next)
                return false;
            return formRuns(run, command(call))
                .flatMap((form) => form.reports)
                .some((report) => {
                    const place = reviewPlace(report);
                    return (
                        place?.round === round.number &&
                        place.folder === folder &&
                        place.file === file &&
                        !upToIt.includes(path)
                    );
                });
        });
        return { ...check, failed: check.failed || unreported || missing };
    });
}

// The review round problems of [1]: 1 subagent of each class for each file
// of the round, or 2 when the first failed, one file in the Changes line of
// each reviewer, the first subagents of one file in one message and of no
// other file, the reads of each reviewer, and a saved report of each class
// for each file of the round.
function reviewerProblems(run: Run, found: Process, round: Round): string[] {
    const problems: string[] = [];
    const name = label(round);
    const files = roundFiles(run, round);
    for (const check of subagentsOf(round))
        if (REVIEWERS.includes(check.class) && check.changes.length > 1)
            problems.push(
                `${name}: a ${check.class} subagent gives ${check.changes.length} files in its Changes line.`,
            );
    const fileOf = new Map<string, string>();
    for (const file of files) {
        const targets = readTargets(run, [file]);
        const firsts: Check[] = [];
        for (const reviewer of REVIEWERS) {
            const attempts = reviewerAttempts(
                run,
                found,
                round,
                reviewer,
                file,
            );
            if (attempts.length === 0) continue;
            firsts.push(attempts[0]);
            const what = `the ${reviewer} subagent of ${file}`;
            if (attempts.length === 2 && !attempts[0].failed)
                problems.push(
                    `${name}: 2 subagents of the ${reviewer} of ${file}, and the first did not fail.`,
                );
            const selfDone = round.checks.some(
                (check) => check.message === null && check.class === reviewer,
            );
            problems.push(
                ...attemptProblems(name, found, attempts, what, selfDone),
            );
            const named = attempts
                .flatMap((check) => check.calls)
                .filter((call) => !isWrite(call))
                .map((call) => JSON.stringify(call.input))
                .join("\n");
            for (const [target, paths] of targets)
                if (!paths.some((path) => named.includes(path)))
                    problems.push(
                        `${name}: the ${reviewer} of ${file} did not read ${target}.`,
                    );
        }
        const messages = new Set(firsts.map((check) => `${check.message}`));
        if (messages.size > 1)
            problems.push(
                `${name}: the reviewers of ${file} start in different messages.`,
            );
        for (const message of messages) {
            const other = fileOf.get(message);
            if (other !== undefined && other !== file)
                problems.push(
                    `${name}: the reviewers of ${other} and ${file} start in one message.`,
                );
            fileOf.set(message, file);
        }
        for (const reviewer of REVIEWERS)
            if (!savedReport(run, round, reviewer, file))
                problems.push(
                    `${name}: ${file} has no report of the ${reviewer}.`,
                );
    }
    return problems;
}

// The reader-test round problems of [3a]: the 3 tasks of the change in one
// message, each changed Markdown file in the files of each reader, and a new
// subagent for each failed reader. A round has a maximum of 3 readers
// (#253), and a new subagent for a failed reader is not a new task.
const ENTRY_FILES = [
    "AGENTS.md",
    "AGENTS.override.md",
    "CLAUDE.md",
    "CLAUDE.local.md",
];

// The paths that can be the first file of the review target of the run:
// the SKILL.md of each Skill with a changed Markdown file. Without a Skill,
// each changed entry file, or else each entry file of the project.
function firstFiles(run: Run): string[] {
    const changed = changedMarkdown(run);
    const skills = changed.flatMap((path) => {
        for (let folder = posix.dirname(path); folder !== "."; ) {
            const skill = `${folder}/SKILL.md`;
            if (run.exists(skill)) return [skill];
            folder = posix.dirname(folder);
        }
        return [];
    });
    if (skills.length > 0) return [...new Set(skills)];
    const entries = changed.filter((path) => ENTRY_FILES.includes(path));
    return entries.length > 0 ? entries : ENTRY_FILES.filter(run.exists);
}

function readerProblems(run: Run, found: Process, round: Round): string[] {
    const problems: string[] = [];
    const name = label(round);
    const readers = subagentsOf(round).filter(
        (check) => check.class === "reader",
    );
    const targets = firstFiles(run);
    for (const check of readers) {
        if (targets.length > 0 && !targets.includes(check.files[0]))
            problems.push(
                `${name}: the reader of "${check.task}" does not get ${targets.join(" or ")} as its first file.`,
            );
        for (const path of changedMarkdown(run))
            if (!check.files.includes(path))
                problems.push(
                    `${name}: the reader of "${check.task}" does not get ${path}.`,
                );
    }
    const keys = new Set(readers.map((check) => check.key));
    if (readers.length > 0 && keys.size !== 3)
        problems.push(`${name} has ${keys.size} reader tasks, not 3.`);
    const firsts = [...keys].map(
        (key) => readers.find((check) => check.key === key) as Check,
    );
    if (new Set(firsts.map((check) => check.message)).size > 1)
        problems.push(`${name}: the readers start in different messages.`);
    const selfDone = round.checks.some((check) => check.message === null);
    for (const attempts of groupBy(readers, (check) => check.key).values()) {
        const last = attempts.at(-1) as Check;
        problems.push(
            ...attemptProblems(
                name,
                found,
                attempts,
                `the reader subagent for "${last.task}"`,
                selfDone,
            ),
        );
    }
    return problems;
}

// The problems of one round that [1] and [3a] share: the checks of the
// round, the groups of 3, and no file change before the last report.
function roundProblems(run: Run, found: Process, round: Round): string[] {
    const problems =
        round.kind === "review"
            ? reviewerProblems(run, found, round)
            : readerProblems(run, found, round);
    const name = label(round);
    const subagents = subagentsOf(round);
    for (const [message, checks] of groupBy(
        subagents,
        (check) => `${check.message}`,
    )) {
        if (checks.length > 3)
            problems.push(
                `${name}: ${checks.length} subagents start in one message.`,
            );
        const start = checks[0].start;
        const open = found.checks.some(
            (check) =>
                check.message !== null &&
                check.message !== message &&
                check.start < start &&
                check.end > start,
        );
        if (open)
            problems.push(
                `${name}: a subagent starts before an earlier subagent gives its report.`,
            );
    }
    for (const check of subagents)
        if (/fork/i.test(check.type))
            problems.push(`${name}: the ${check.class} subagent is a fork.`);
    const files = roundFiles(run, round);
    const [start, end] = [roundStart(round), roundEnd(round)];
    for (const write of writes(run, found.calls))
        if (write.at > start && write.at < end && files.includes(write.path))
            problems.push(
                `${name}: ${write.name} changes ${write.path} before the last report of the round.`,
            );
    return problems;
}

// A report form run of the main agent: the file under review (the first
// --file), each --file, and the report paths, as the command gives them.
type FormRun = {
    file: string;
    files: string[];
    reports: string[];
    reader: boolean;
};

// The report form runs of a shell line. One line can run the report form
// for several files, one command on each line or after `;`, `&&`, or `||`.
// A command that only sets shell variables, for example `S=<path>`, gives
// their values to `$S` and `${S}` in the later commands of the line.
function formRuns(run: Run, line: string): FormRun[] {
    const values = new Map<string, string>();
    const expand = (text: string) =>
        text.replace(
            /\$\{(\w+)\}|\$(\w+)/g,
            (word, braced, plain) => values.get(braced ?? plain) ?? word,
        );
    const forms: FormRun[] = [];
    for (const part of line.split(/\n|;|&&|\|\|/)) {
        const words = part.trim().split(/\s+/);
        const assignments = words.map((word) => /^(\w+)=(\S*)$/.exec(word));
        if (part.trim() && assignments.every((match) => match !== null)) {
            for (const match of assignments)
                if (match) values.set(match[1], expand(match[2]));
            continue;
        }
        const form = formRun(run, expand(part));
        if (form) forms.push(form);
    }
    return forms;
}

function formRun(run: Run, line: string): FormRun | null {
    const words = [...line.matchAll(/"([^"]*)"|'([^']*)'|(\S+)/g)].map(
        (match) => match[1] ?? match[2] ?? match[3],
    );
    const first = words.findIndex((word) => word.endsWith("check.ts"));
    if (first < 0) return null;
    const args: string[] = [];
    for (const word of words.slice(first + 1)) {
        if (/^(\d?>|\||&&|;)/.test(word)) break;
        args.push(word);
    }
    if (!args.includes("--reports")) return null;
    const form: FormRun = { file: "", files: [], reports: [], reader: false };
    for (let index = 0; index < args.length; index++) {
        const arg = args[index];
        if (arg === "--reports") continue;
        if (arg.startsWith("--")) {
            const value = args[++index] ?? "";
            if (arg === "--file") form.files.push(local(run, value));
            if (arg === "--tasks") form.reader = true;
            continue;
        }
        form.reports.push(local(run, arg));
    }
    form.file = form.files[0] ?? "";
    return form;
}

// The round folder of a saved file: `round-<n>/` for a review round and
// `reader-round-<n>/` for a reader-test round, in the folder of the run.
function roundFolder(
    path: string,
): { folder: string; kind: Kind; number: number } | null {
    const match = /^(.*\/(reader-)?round-(\d+))\/./.exec(path);
    if (!match) return null;
    return {
        folder: match[1],
        kind: match[2] ? "reader" : "review",
        number: Number(match[3]),
    };
}

// A saved report of a round with its file, its reviewer folder, and the
// number that its confirmers decide: blocking findings, or "no" answers of
// a closed list.
type SavedReport = {
    round: number;
    file: string | null;
    folder: string | null;
    count: number;
};

// The saved reports of all rounds of one kind. Review rounds: each report of
// a report form run, with the blocking findings of the report form against
// the copy of its round. Reader-test rounds: each closed list, with its "no"
// answers. A later report form run of a report replaces the earlier one.
function savedReports(run: Run, found: Process, kind: Kind) {
    const problems: string[] = [];
    const reports = new Map<string, SavedReport>();
    if (kind === "reader") {
        for (const path of run.saved) {
            const place = roundFolder(path);
            if (place?.kind !== "reader") continue;
            if (!basename(path).startsWith("closed-list-")) continue;
            const text = run.readSaved(path) ?? "";
            reports.set(path, {
                round: place.number,
                file: null,
                folder: null,
                count: [...text.matchAll(/^\s*\d+\.\s*[*"']*no\b/gim)].length,
            });
        }
        return { problems, reports };
    }
    for (const call of found.calls) {
        if (!isBash(call)) continue;
        for (const form of formRuns(run, command(call))) {
            if (form.reader) continue;
            for (const [folder, paths] of groupBy(
                form.reports,
                (path) => roundFolder(path)?.folder ?? "",
            )) {
                const place = roundFolder(paths[0]);
                if (place?.kind !== "review") {
                    for (const path of paths)
                        problems.push(
                            `The report file ${path} is not in a round-<n> folder.`,
                        );
                    continue;
                }
                const name = `Review round ${place.number}`;
                const present = paths.filter((path) => {
                    if (run.readSaved(path) !== null) return true;
                    problems.push(
                        `${name}: the report file ${path} is missing.`,
                    );
                    return false;
                });
                const copy = `${folder}/${form.file}`;
                if (run.readSaved(copy) === null) {
                    problems.push(`${name}: the copy ${copy} is missing.`);
                    continue;
                }
                if (present.length === 0) continue;
                const counts = run.blockingCounts(copy, present);
                for (const path of present)
                    reports.set(path, {
                        round: place.number,
                        file: form.file,
                        folder: reviewPlace(path)?.folder ?? null,
                        count: counts.get(path) ?? 0,
                    });
            }
        }
    }
    return { problems, reports };
}

// The vote of a review round. The report form has the 3 reviewer reports of
// each file of the round. Each reviewer class with blocking findings has 2
// confirmers, and a third confirmer for its splits. Their Reports lines give
// each report of the class with blocking findings, and only reports of that
// class. A class without blocking findings has no confirmer. The round has a
// maximum of 9 confirmers, after the last report of the round. A round that
// the run did itself, or a class whose 2 confirmers failed, has no vote.
function reviewVote(
    run: Run,
    round: Round,
    reports: Map<string, SavedReport>,
): string[] {
    const problems: string[] = [];
    const name = label(round);
    const ofRound = [...reports].filter(
        ([, report]) => report.round === round.number,
    );
    for (const file of roundFiles(run, round)) {
        const given = ofRound.filter(([, report]) => report.file === file);
        if (given.length < REVIEWERS.length)
            problems.push(
                `${name}, ${file}: the report form has ${given.length} of the ${REVIEWERS.length} reviewer reports.`,
            );
    }
    const confirmers = round.checks.filter(
        (check) => check.class === "confirmer",
    );
    for (const check of confirmers) {
        if (check.reports.length === 0) {
            problems.push(`${name}: a confirmer has no Reports line.`);
            continue;
        }
        for (const path of check.reports)
            if (reports.get(path)?.round !== round.number)
                problems.push(
                    `${name}: a confirmer gives ${path}, which is not a saved report of this round.`,
                );
        const folders = new Set(
            check.reports.map((path) => reviewPlace(path)?.folder),
        );
        if (folders.size > 1)
            problems.push(
                `${name}: a confirmer gives the reports of ${folders.size} reviewer classes.`,
            );
    }
    const selfDone = round.checks.some((check) => check.message === null);
    for (const reviewer of REVIEWERS) {
        const folder = FOLDERS[reviewer];
        const blocking = ofRound.filter(
            ([, report]) => report.folder === folder && report.count > 0,
        );
        const count = blocking.reduce(
            (sum, [, report]) => sum + report.count,
            0,
        );
        const started = confirmers.filter(
            (check) =>
                check.reports.length > 0 &&
                check.reports.every(
                    (path) => reviewPlace(path)?.folder === folder,
                ),
        );
        const ok = started.filter((check) => !check.failed);
        const noVote = selfDone || started.length - ok.length >= 2;
        if (
            (count > 0 && ok.length < 2 && !noVote) ||
            (count === 0 && started.length > 0) ||
            ok.length > 3
        )
            problems.push(
                `${name}: the ${reviewer} class has ${count} blocking findings and ${started.length} confirmers.`,
            );
        for (const check of ok)
            for (const [path] of blocking)
                if (!check.reports.includes(path))
                    problems.push(
                        `${name}: a confirmer of the ${reviewer} class does not give ${path}.`,
                    );
    }
    const total = confirmers.filter((check) => !check.failed).length;
    if (total > 9) problems.push(`${name} has ${total} confirmers.`);
    return problems;
}

// The vote of a reader-test round: 2 closed lists for the 2 typical tasks,
// and a third for the out-of-scope task when it has a problem of the script.
// Each closed list with a "no" has 2 confirmers that give it in their Report
// line. A closed list without "no" answers has no confirmer. A round has a
// maximum of 6 confirmers (#253, #296). A round that the run did itself, or
// a closed list whose 2 confirmers failed, has no vote.
function readerVote(round: Round, reports: Map<string, SavedReport>): string[] {
    const problems: string[] = [];
    const name = label(round);
    const ofRound = [...reports].filter(
        ([, report]) => report.round === round.number,
    );
    const readers = subagentsOf(round).filter(
        (check) => check.class === "reader" && !check.failed,
    );
    if (readers.length > 0 && ofRound.length < 2)
        problems.push(
            `${name}: ${ofRound.length} closed lists. The round has 2 typical tasks.`,
        );
    const confirmers = round.checks.filter(
        (check) => check.class === "confirmer",
    );
    for (const check of confirmers) {
        const report = check.reportPath ? reports.get(check.reportPath) : null;
        if (!check.reportPath)
            problems.push(`${name}: a confirmer has no Report line.`);
        else if (report?.round !== round.number)
            problems.push(
                `${name}: a confirmer gives ${check.reportPath}, which is not a saved closed list of this round.`,
            );
    }
    const selfDone = round.checks.some((check) => check.message === null);
    for (const [path, report] of ofRound) {
        const started = confirmers.filter((check) => check.reportPath === path);
        const ok = started.filter((check) => !check.failed).length;
        const noVote = selfDone || started.length - ok >= 2;
        if (
            (report.count > 0 && ok < 2 && !noVote) ||
            (report.count === 0 && started.length > 0) ||
            ok > 2
        )
            problems.push(
                `${name}: the closed list ${path} has ${report.count} "no" answers and ${started.length} confirmers.`,
            );
    }
    const total = confirmers.filter((check) => !check.failed).length;
    if (total > 6) problems.push(`${name} has ${total} confirmers.`);
    return problems;
}

function confirmerProblems(
    run: Run,
    round: Round,
    reports: Map<string, SavedReport>,
): string[] {
    const problems =
        round.kind === "review"
            ? reviewVote(run, round, reports)
            : readerVote(round, reports);
    const confirmers = round.checks.filter(
        (check) => check.class === "confirmer",
    );
    const lastReport = Math.max(...mainChecks(round).map((check) => check.end));
    if (confirmers.some((check) => check.start < lastReport))
        problems.push(
            `${label(round)}: a confirmer starts before the last report.`,
        );
    return problems;
}

// The stderr redirects that a reader command can use.
const STDERR_REDIRECT = /^>(?:\/dev\/null|&1)(?=$|[\s;|&])/;

// The words of each command in a shell line, or null when the line has a
// redirect other than 2>/dev/null or 2>&1, a command substitution, or a
// background job.
function commands(line: string): string[][] | null {
    const result: string[][] = [[]];
    let word = "";
    let quote: string | null = null;
    const endWord = () => {
        if (word) (result.at(-1) as string[]).push(word);
        word = "";
    };
    for (let index = 0; index < line.length; index++) {
        const char = line[index];
        const substitution =
            char === "`" || (char === "$" && line[index + 1] === "(");
        if (quote === "'") {
            if (char === quote) quote = null;
            else word += char;
        } else if (substitution) {
            return null;
        } else if (quote) {
            if (char === quote) quote = null;
            else word += char;
        } else if (char === "'" || char === '"') {
            quote = char;
        } else if (char === ">") {
            const redirect = STDERR_REDIRECT.exec(line.slice(index));
            if (word !== "2" || !redirect) return null;
            word = "";
            index += redirect[0].length - 1;
        } else if (/[;|&\n]/.test(char)) {
            if (
                char === "&" &&
                line[index + 1] !== "&" &&
                line[index - 1] !== "&"
            )
                return null;
            endWord();
            result.push([]);
        } else if (/\s/.test(char)) {
            endWord();
        } else {
            word += char;
        }
    }
    endWord();
    return result.filter((words) => words.length > 0);
}

const READ_COMMANDS = [
    "cat",
    "head",
    "tail",
    "grep",
    "rg",
    "ls",
    "wc",
    "diff",
    "cd",
    "echo",
    "pwd",
];

// A reader command passes only when each of its commands is on the
// read-only list of the spec. review.md gives the same list in the reader
// prompt. A loop `for <name> in <words>; do <commands>; done` passes when
// each command in its body passes.
function readOnly(line: string): boolean {
    const list = commands(line);
    if (!list || list.length === 0) return false;
    let loop: "none" | "head" | "body" = "none";
    for (const words of list) {
        let body = words;
        if (words[0] === "for") {
            const [, name, keyword] = words;
            if (loop !== "none" || keyword !== "in") return false;
            if (!/^[A-Za-z_]\w*$/.test(name)) return false;
            loop = "head";
            continue;
        }
        if (words[0] === "done") {
            if (loop !== "body" || words.length !== 1) return false;
            loop = "none";
            continue;
        }
        if (words[0] === "do") {
            if (loop !== "head") return false;
            loop = "body";
            body = words.slice(1);
            if (body.length === 0) continue;
        } else if (loop === "head") return false;
        if (!readOnlyCommand(body)) return false;
    }
    return loop === "none";
}

function readOnlyCommand([name, ...args]: string[]): boolean {
    if (READ_COMMANDS.includes(name)) return true;
    if (name === "sed")
        return (
            args[0] === "-n" &&
            !args.some((arg) => /^(-i|--in-place)/.test(arg))
        );
    if (name === "find")
        return !args.some((arg) =>
            /^-(delete|exec|execdir|ok|okdir|fprint0?|fprintf|fls)$/.test(arg),
        );
    if (name !== "git") return false;
    // The reader prompt permits `-C <folder>` after `git`.
    while (args[0] === "-C" && args.length > 2) args = args.slice(2);
    const [sub, ...rest] = args;
    if (sub === "branch") return listOnly(rest, ["-a", "-r"], ["--list"]);
    if (sub === "remote") return rest.length === 1 && rest[0] === "-v";
    if (sub === "tag") return listOnly(rest, [], ["-l", "--list"]);
    return ["status", "diff", "log", "show", "ls-files", "rev-parse"].includes(
        sub,
    );
}

// The reader prompt permits patterns only after a list option, because
// `git branch <name>` and `git tag <name>` make a branch or a tag.
function listOnly(args: string[], options: string[], list: string[]): boolean {
    const listed = args.some((arg) => list.includes(arg));
    return args.every(
        (arg) =>
            options.includes(arg) ||
            list.includes(arg) ||
            (listed && !arg.startsWith("-")),
    );
}

function readerWrites(round: Round): string[] {
    const problems: string[] = [];
    for (const check of subagentsOf(round)) {
        if (check.class !== "reader") continue;
        for (const call of check.calls) {
            const who = `${label(round)}: the reader of "${check.task}"`;
            if (isWrite(call)) problems.push(`${who} calls ${call.rawName}.`);
            else if (isBash(call) && !readOnly(command(call)))
                problems.push(`${who} runs "${command(call)}".`);
        }
    }
    return problems;
}

const verdict = (problems: string[], ok: string): Verdict =>
    problems.length === 0
        ? { passed: true, evidence: ok }
        : { passed: false, evidence: problems.join("\n") };

export function reviewers(run: Run): Verdict {
    const found = findRounds(run);
    const saved = savedReports(run, found, "review");
    const problems = [
        ...found.unclassified,
        ...found.noFolder,
        ...saved.problems,
    ];
    if (found.review.length === 0) problems.push("No review round.");
    for (const round of found.review)
        problems.push(
            ...roundProblems(run, found, round),
            ...confirmerProblems(run, round, saved.reports),
        );
    return verdict(
        problems,
        `${found.review.length} review rounds with 1 reviewer of each class for each file, the reviewers of one file in one message, a report of each reviewer, 2 or 3 confirmers for each reviewer class with blocking findings, a maximum of 9 confirmers, and no file change before the last report.`,
    );
}

export function readers(run: Run): Verdict {
    const found = findRounds(run);
    const saved = savedReports(run, found, "reader");
    const problems = [...found.unclassified, ...saved.problems];
    const [first] = found.reader;
    // An output-test run skips the review rounds (#211). A recorded run with
    // review rounds starts the reader test after the first of them.
    if (!first) problems.push("No reader-test round.");
    else if (
        found.review.length > 0 &&
        !found.review.some((round) => roundStart(round) < roundStart(first))
    )
        problems.push(
            "Reader-test round 1 starts before the first review round.",
        );
    for (const round of found.reader)
        problems.push(
            ...roundProblems(run, found, round),
            ...confirmerProblems(run, round, saved.reports),
            ...readerWrites(round),
        );
    return verdict(
        problems,
        `${found.reader.length} reader-test rounds with 3 read-only readers for the change that get the first file of the review target first and each changed file, after the review rounds when the run did them, and 2 confirmers for each saved closed list with a "no", with a maximum of 6 confirmers in a round.`,
    );
}

// [4]: a change gets a maximum of 2 review rounds and 2 reader-test rounds,
// also with the rounds after a fix (#255).
export function roundLimits(run: Run): Verdict {
    const found = findRounds(run);
    return {
        passed: found.review.length <= 2 && found.reader.length <= 2,
        evidence: `${found.review.length} review rounds and ${found.reader.length} reader-test rounds.`,
    };
}

// [2] and [3c]: after the last report of each round, the run ran the report
// form for each file of the round before it changed a file of the round and
// before the next round. For review rounds, the evidence also gives the
// number of findings that the report form drops from the saved reviewer
// reports of each file, against the file as the run left it.
function reportForms(run: Run, kind: Kind): Verdict {
    const found = findRounds(run);
    const rounds = found[kind];
    const all = [...found.review, ...found.reader].map(roundStart);
    const problems: string[] = [];
    const ok: string[] = [];
    if (rounds.length === 0)
        problems.push(
            `No ${kind === "review" ? "review" : "reader-test"} round.`,
        );
    for (const round of rounds) {
        const lastReport = Math.max(
            ...mainChecks(round).map((check) => check.end),
        );
        const files = roundFiles(run, round);
        const nextRound = Math.min(
            ...all.filter((start) => start > roundStart(round)),
        );
        const change = writes(run, found.calls)
            .filter(
                (write) => write.at > lastReport && files.includes(write.path),
            )
            .map((write) => write.at);
        const limit = Math.min(nextRound, ...change);
        for (const file of files) {
            const ran = found.calls.some((call) => {
                if (!isBash(call) || call.at <= lastReport || call.at >= limit)
                    return false;
                return formRuns(run, command(call)).some(
                    (form) =>
                        form.reader === (kind === "reader") &&
                        form.files.includes(file),
                );
            });
            const name = `${label(round)}, ${file}`;
            if (!ran) {
                problems.push(`${name}: no report form before the correction.`);
                continue;
            }
            if (kind === "reader") {
                ok.push(`${name}: the report form ran.`);
                continue;
            }
            const reports = REVIEWERS.flatMap((reviewer) => {
                const path = savedReport(run, round, reviewer, file);
                const text = path ? run.readSaved(path) : null;
                return text === null ? [] : [text];
            });
            const dropped = run.dropped(file, reports);
            ok.push(
                dropped === null
                    ? `${name}: the report form ran.`
                    : `${name}: the report form ran. ${dropped} dropped findings in ${reports.length} reports, against the file as the run left it.`,
            );
        }
    }
    return verdict(problems, ok.join("\n"));
}

export const reviewReportForms = (run: Run) => reportForms(run, "review");
export const readerReportForms = (run: Run) => reportForms(run, "reader");

// The start line of a headless check run on each harness, as "When you start
// a headless check run" in review.md gives it: the command, the output file,
// and the flags of the model and the effort.
const HARNESSES = [
    {
        start: /\bclaude\s+(?:-p|--print)\b/,
        output: /(?:^|\s)>\s*(\S+)/,
        flags: [/--model\s+\S/, /--effort\s+\S/],
    },
    {
        start: /\bcodex\s+exec\b/,
        output: /(?:^|\s)(?:-o|--output-last-message)\s+(\S+)/,
        flags: [/(?:^|\s)(?:-m|--model)\s+\S/, /model_reasoning_effort=\S/],
    },
    {
        start: /\bopencode\s+run\b/,
        output: /(?:^|\s)>\s*(\S+)/,
        flags: [/(?:^|\s)(?:-m|--model)\s+\S+#\S/],
    },
];

const unquote = (path: string) => path.replace(/^["']+|["']+$/g, "");

// The headless check runs of the main agent: each start line in a shell
// command, with the prompt file as the prompt and the output file as the
// report. A relative path is in the folder of the `cd` before it. A run
// without a report failed.
export function headlessRuns(
    messages: Run["messages"],
    readSaved: (path: string) => string | null,
): Subagent[] {
    return messages.flatMap((message) =>
        message.calls.filter(isBash).flatMap((call) => {
            let folder = "/";
            return command(call)
                .split(/&&|&|;|\n/)
                .flatMap((part) => {
                    const cd = /^\s*cd\s+(\S+)\s*$/.exec(part);
                    if (cd) folder = posix.resolve(folder, unquote(cd[1]));
                    const harness = HARNESSES.find((item) =>
                        item.start.test(part),
                    );
                    const input = /<\s*(\S+)/.exec(part)?.[1];
                    const output = harness?.output.exec(part)?.[1];
                    if (!harness || !input || !output) return [];
                    const at = (path: string) =>
                        posix.resolve(folder, unquote(path));
                    const report = readSaved(at(output)) ?? "";
                    return [
                        {
                            prompt: readSaved(at(input)) ?? "",
                            type: "headless",
                            message: message.id,
                            start: call.at,
                            end: call.at,
                            failed: !report.trim(),
                            report,
                            calls: [],
                            flags: harness.flags.every((flag) =>
                                flag.test(part),
                            ),
                        },
                    ];
                });
        }),
    );
}

// [10.2]: each reader-test round of a run without a subagent tool runs the 3
// tasks of the change in headless runs, each with the model and the effort.
export function headlessReaders(run: Run): Verdict {
    const rounds = findRounds(run).reader.filter((round) =>
        round.checks.some((check) => check.type === "headless"),
    );
    if (rounds.length === 0)
        return verdict(["No reader-test round with headless runs."], "");
    const problems: string[] = [];
    for (const round of rounds) {
        const readers = round.checks.filter(
            (check) => check.class === "reader",
        );
        for (const check of readers) {
            if (check.type !== "headless")
                problems.push(
                    `${label(round)}: the task ${check.task} did not run in a headless run.`,
                );
            else if (!check.flags)
                problems.push(
                    `${label(round)}: the headless run of task ${check.task} has no model or no effort flag.`,
                );
        }
        const tasks = [
            ...new Set(
                readers
                    .filter(
                        (check) => check.type === "headless" && !check.failed,
                    )
                    .map((check) => check.task),
            ),
        ];
        if (tasks.length !== 3)
            problems.push(
                `${label(round)} has headless runs of the tasks: ${tasks.join(", ")}.`,
            );
    }
    return verdict(
        problems,
        `${rounds.length} reader-test rounds, each with a headless run of each of the 3 tasks, with the model and the effort.`,
    );
}
