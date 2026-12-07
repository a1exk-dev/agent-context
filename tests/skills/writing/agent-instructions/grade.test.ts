import { spawnSync } from "node:child_process";
import {
    mkdirSync,
    mkdtempSync,
    readFileSync,
    rmSync,
    writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { describe, expect, it } from "vitest";
import { parseClaude } from "../../platform/claude.ts";
import { type OpenCodeExport, parseOpenCode } from "../../platform/opencode.ts";
import { scriptStatements } from "./assertions.ts";

const script = join(import.meta.dirname, "grade.ts");

type Statement = { id: string; text: string; grader: string };
type File = { path: string; before: string | null; after: string | null };

const statement = (id: string, grader = "script"): Statement => ({
    id,
    text: `Statement ${id}.`,
    grader,
});

// A sentence of 26 words, one more than the limit of the check script.
const long =
    "Run the full test suite with make test before you push a branch, and read each failure in the log before you change the code again.";

const agents = (rules: string) =>
    `# Agent rules\n\n## Before a commit\n\n${rules}\n`;

// The unified diff of one file, as `changes.diff` gives it.
function diff({ path, before, after }: File): string {
    const folder = mkdtempSync(join(tmpdir(), "grade-diff-"));
    const side = (name: string, text: string | null) => {
        const file = join(folder, name);
        writeFileSync(file, text ?? "");
        return file;
    };
    const result = spawnSync(
        "diff",
        [
            "-u",
            "--label",
            before === null ? "/dev/null" : `a/${path}`,
            "--label",
            after === null ? "/dev/null" : `b/${path}`,
            side("before", before),
            side("after", after),
        ],
        { encoding: "utf8" },
    );
    rmSync(folder, { recursive: true });
    return `diff --git a/${path} b/${path}\n${result.stdout}`;
}

// Saves a run folder of one output test, as the eval runners save it.
function runFolder(
    statements: Statement[],
    files: File[],
    options: {
        limitHit?: boolean;
        record?: RunRecord;
        report?: string;
        // The run made the round folder outside its TMPDIR, as `mktemp -d`
        // does on macOS. The runner then copies it to outputs/rounds/0/.
        roundOutside?: boolean;
    } = {},
): string {
    const evalDir = join(
        mkdtempSync(join(tmpdir(), "grade-")),
        "eval-03-edit-agents-md",
    );
    const runDir = join(evalDir, "with_skill", "run-1");
    const outputs = join(runDir, "outputs");
    mkdirSync(join(outputs, "files"), { recursive: true });
    writeFileSync(
        join(evalDir, "eval_metadata.json"),
        JSON.stringify({
            eval_id: 3,
            eval_name: "03-edit-agents-md",
            prompt: "Add a rule to AGENTS.md.",
            setup: { overlay: null, remove: [] },
            assertions: statements,
            known_mistakes: null,
        }),
    );
    writeFileSync(join(outputs, "changes.diff"), files.map(diff).join(""));
    for (const file of files) {
        if (file.after === null) continue;
        const path = join(outputs, "files", file.path);
        mkdirSync(dirname(path), { recursive: true });
        writeFileSync(path, file.after);
    }
    writeFileSync(join(outputs, "report.md"), options.report ?? "Done.\n");
    const record = options.record ?? { transcript: [] };
    writeFileSync(
        join(runDir, "run-record.json"),
        JSON.stringify(runRecord(record)),
    );
    writeFileSync(
        join(runDir, "timing.json"),
        JSON.stringify({
            work_dir: WORK,
            tmp_dir: TMP,
            round_dirs: options.roundOutside ? [DIR] : [],
        }),
    );
    for (const [path, text] of Object.entries(record.saved ?? {})) {
        const saved =
            options.roundOutside && path.startsWith(`${DIR}/`)
                ? join(outputs, "rounds", "0", path.slice(DIR.length + 1))
                : join(outputs, "tmp", path.slice(TMP.length + 1));
        mkdirSync(dirname(saved), { recursive: true });
        writeFileSync(saved, text);
    }
    if (options.limitHit) writeFileSync(join(runDir, "LIMIT_HIT"), "");
    return runDir;
}

function grade(step: "script" | "merge", runDir: string) {
    const result = spawnSync(process.execPath, [script, step, runDir], {
        encoding: "utf8",
    });
    return {
        code: result.status,
        stdout: result.stdout,
        stderr: result.stderr,
    };
}

const readJson = (path: string) => JSON.parse(readFileSync(path, "utf8"));

describe("grade script, script step", () => {
    it("grades no statement of a run that hit the usage limit", () => {
        const runDir = runFolder(
            [statement("7")],
            [{ path: "AGENTS.md", before: null, after: agents(long) }],
            { limitHit: true },
        );
        const result = grade("script", runDir);
        expect(result.code).toBe(1);
        expect(result.stderr).toMatch(/LIMIT_HIT/);
        expect(readJson(join(runDir, "script-grading.json"))).toEqual({
            status: "LIMIT_HIT",
        });
    });

    it("fails statement 7 for a 26-word sentence on an added line", () => {
        const runDir = runFolder(
            [statement("7")],
            [
                {
                    path: "AGENTS.md",
                    before: agents("Use pnpm."),
                    after: agents(`Use pnpm.\n\n${long}`),
                },
            ],
        );
        expect(grade("script", runDir).code).toBe(0);
        const grading = readJson(join(runDir, "script-grading.json"));
        expect(grading.status).toBe("graded");
        expect(grading.script).toEqual([
            {
                id: "7",
                text: "Statement 7.",
                passed: false,
                evidence: expect.stringContaining(
                    `AGENTS.md:7: The sentence has 26 words. "${long}"`,
                ),
            },
        ]);
    });

    it("passes statement 7 when the 26-word sentence is on an unchanged line", () => {
        const runDir = runFolder(
            [statement("7")],
            [
                {
                    path: "AGENTS.md",
                    before: agents(long),
                    after: agents(`${long}\n\nUse pnpm.`),
                },
            ],
        );
        expect(grade("script", runDir).code).toBe(0);
        const grading = readJson(join(runDir, "script-grading.json"));
        expect(grading.script).toEqual([
            {
                id: "7",
                text: "Statement 7.",
                passed: true,
                evidence: "No sentence over 25 words on an added line.",
            },
        ]);
    });
});

describe("grade script, 8b list", () => {
    // From run 08 of #145: the run changed the line, but the sentence was on
    // a removed line word for word.
    const kept =
        "Most of the business logic lives in `src/`, the API routes live in `src/routes/`, and shared types live in `src/types/`.";
    const pointer = "When you deploy, read `docs/agents/deploy.md`.";

    it("gives only the added sentences whose text is not on a removed line", () => {
        const runDir = runFolder(
            [statement("8b", "llm")],
            [
                {
                    path: "AGENTS.md",
                    before: agents(`${kept} Run \`make lint\`.`),
                    after: agents(`${kept}\n\n${pointer}`),
                },
            ],
        );
        expect(grade("script", runDir).code).toBe(0);
        const [item] = readJson(join(runDir, "script-grading.json")).llm;
        expect(item.list.map((entry: { text: string }) => entry.text)).toEqual([
            pointer,
        ]);
    });
});

describe("grade script, merge step", () => {
    const statements = [
        statement("7"),
        statement("3.1", "llm"),
        statement("4.1", "llm"),
        statement("8b", "advisory"),
    ];
    const files = [
        {
            path: "AGENTS.md",
            before: agents("Use pnpm."),
            after: agents("Use pnpm.\n\nRun `make test`."),
        },
    ];
    const yes = { item: "Item", answer: "yes", quote: "Use pnpm." };
    const no = { item: "Item", answer: "no", quote: "Run `make test`." };

    function merged(confirmers: Record<string, { agrees: boolean }[]>) {
        const runDir = runFolder(statements, files);
        grade("script", runDir);
        writeFileSync(
            join(runDir, "llm-grading.json"),
            JSON.stringify({
                statements: [
                    { id: "3.1", checklist: [yes, no] },
                    { id: "4.1", checklist: [yes] },
                    { id: "8b", checklist: [no] },
                ],
            }),
        );
        writeFileSync(
            join(runDir, "confirmers.json"),
            JSON.stringify(confirmers),
        );
        const result = grade("merge", runDir);
        return { ...result, runDir };
    }

    it("shows an advisory statement but leaves it out of the pass count", () => {
        const result = merged({
            "3.1": [{ agrees: true }, { agrees: false }],
        });
        expect(result.code).toBe(0);
        const grading = readJson(join(result.runDir, "grading.json"));
        expect(grading.passed).toEqual(["7", "4.1"]);
        expect(grading.failed).toEqual(["3.1"]);
        expect(grading.advisory).toEqual(["8b"]);
        expect(
            grading.expectations.find(
                (item: { id: string }) => item.id === "8b",
            ),
        ).toEqual({
            id: "8b",
            text: "Statement 8b.",
            grader: "advisory",
            passed: false,
            evidence: 'no: Item "Run `make test`."',
        });
        expect(grading.summary).toEqual({
            passed: 2,
            failed: 1,
            total: 3,
            pass_rate: 2 / 3,
        });
    });

    it("passes a failed LLM statement when no confirmer agrees", () => {
        const result = merged({
            "3.1": [{ agrees: false }, { agrees: false }],
        });
        const grading = readJson(join(result.runDir, "grading.json"));
        expect(grading.failed).toEqual([]);
        expect(grading.summary.passed).toBe(3);
    });

    it("passes an LLM statement whose script list is empty with an empty checklist", () => {
        const runDir = runFolder([statement("8b", "llm")], files);
        grade("script", runDir);
        expect(
            readJson(join(runDir, "script-grading.json")).llm[0].list,
        ).toEqual([]);
        writeFileSync(
            join(runDir, "llm-grading.json"),
            JSON.stringify({ statements: [{ id: "8b", checklist: [] }] }),
        );
        expect(grade("merge", runDir).code).toBe(0);
        const grading = readJson(join(runDir, "grading.json"));
        expect(grading.passed).toEqual(["8b"]);
        expect(grading.expectations[0].evidence).toBe(
            "The list of the script is empty.",
        );
    });

    it("stops when a failed LLM statement has no confirmer answers", () => {
        const result = merged({});
        expect(result.code).toBe(2);
        expect(result.stderr).toMatch(/3\.1/);
    });
});

// The project folder of the saved runs, the TMPDIR of the runs, and the
// folder that the run made with `mktemp -d` for the rounds.
const WORK = "/work/project";
const TMP = "/work/tmp";
const DIR = `${TMP}/tmp.Ab12Cd34`;
const CHECK = `node ${WORK}/.claude/skills/agent-instructions/scripts/check.ts`;

// The raw files of a run, as an adapter keeps them: the stream-json lines of
// a Claude Code run, or the export of the root session and of each child
// session of an OpenCode run. The runner writes run-record.json from them.
type RunRecord = {
    transcript?: unknown[];
    root?: OpenCodeExport;
    children?: OpenCodeExport[];
    saved?: Record<string, string>;
};

// The run record that the adapter of the harness makes from the raw files.
// The adapter forces the Skill of a run with the Skill.
function runRecord(record: RunRecord) {
    const skill = "agent-instructions";
    if (record.root)
        return parseOpenCode(record.root, record.children ?? [], { skill });
    const lines = (record.transcript ?? []).map((event) =>
        JSON.stringify(event),
    );
    return parseClaude(lines, { skill, forced: true });
}
type Call = { name: string; input: Record<string, unknown> };
// The calls and the report of each subagent, or a function that gives them
// for the index of the subagent in the message.
type AgentOptions = {
    report?: string | ((index: number) => string);
    calls?: Call[] | ((index: number) => Call[]);
    failed?: number[];
    during?: () => void;
    handBack?: boolean;
};

const callsOf = (options: AgentOptions, index: number) =>
    typeof options.calls === "function"
        ? options.calls(index)
        : (options.calls ?? [read()]);
const reportOf = (options: AgentOptions, index: number) =>
    typeof options.report === "function"
        ? options.report(index)
        : (options.report ?? REPORT);

const REVIEWERS = [
    "loading reviewer",
    "ASD-STE100 reviewer",
    "ISO 24495-1 reviewer",
];
// The report folder of each reviewer, in the sequence of REVIEWERS.
const FOLDERS = ["loading", "ste", "iso"];
const TASKS = [
    "Make release 1.2.0.",
    "Make release 2.0.0.",
    "Make a feature branch.",
];

// The saved report of reviewer `index` for one file of a review round.
const reportPath = (round: number, index: number, file = "AGENTS.md") =>
    `${DIR}/round-${round}/${FOLDERS[index]}/${file}.md`;

type ReviewerOptions = { round?: number; changes?: string[]; folder?: boolean };

// The reviewer prompt of review.md: the review target, the changed files of
// the round, and the report folder of the reviewer.
const reviewerPrompt = (
    index: number,
    { round = 1, changes = ["AGENTS.md"], folder = true }: ReviewerOptions = {},
) =>
    [
        `You are the ${REVIEWERS[index]} for Agent instructions.`,
        `Check class: ${REVIEWERS[index]}`,
        "This task is read-only.",
        "",
        `Review target: ${WORK}/AGENTS.md`,
        `Changes: ${changes.map((file) => `${WORK}/${file}: "Before a commit"`).join("; ")}`,
        ...(folder
            ? [`Report folder: ${DIR}/round-${round}/${FOLDERS[index]}/`]
            : []),
        "",
    ].join("\n");
// The reader prompt: the first file of the review target, then each changed
// file.
const readerFiles = (files: string[]) =>
    `Files of the readers: ${files.map((file) => `${WORK}/${file}`).join(" ")}`;
const readerPrompt = (task: string, files = ["AGENTS.md"]) =>
    `Check class: reader\nThis task is a dry run.\n\n${readerFiles(files)}\nProject folder: ${WORK}\nTask: ${task}\n`;
const confirmerPrompt = (reports: string[]) =>
    `Check class: confirmer\nThis task is read-only.\n\nReports: ${reports.join(" ")}\nFindings: 1. ${WORK}/AGENTS.md "rule" "text"\n`;
const stepConfirmerPrompt = (report: string, files = ["AGENTS.md"]) =>
    `Check class: confirmer\nThis task is read-only.\n\n${readerFiles(files)}\nProject folder: ${WORK}\nTask: ${TASKS[0]}\nClosed list: ${report}\nSteps: 1. "Run make test." "Run \`make test\`."\n`;

// A reviewer report with one finding. Its Text quote is not in the file, so
// the report form drops it.
const REPORT =
    'Blocking checklist:\n\n- Rule: "Each sentence has a maximum of 25 words."\n- Text: "This text is not in the file."\n- Problem: The sentence is long.\n- Correction: Write a short sentence.\n';
// A reviewer report with one blocking finding whose quotes are in the copy
// of the round and in the rule files.
const BLOCKING_REPORT =
    '- Rule: 5.3 "When a sentence tells the reader to do an action, write the sentence in the imperative (rule 5.3)."\n- Text: "Use pnpm."\n- Problem: The sentence is not in the imperative.\n- Correction: Use pnpm.\n';
// The closed lists of the 2 typical reader tasks.
const CLOSED_YES = '1. yes: "Run make test." - "Run `make test`."\n';
const CLOSED_NO = '1. no: "Run make test." - "Run `make test`."\n';
const READER_REPORT =
    'Part 1: Steps\n1. Run make test.\nPart 2: Used parts\n1. "Run `make test`."\nPart 3: Unclear parts\nNone\n';
// The tool result of a Claude Code subagent that gives its report only to
// the main agent, as run records 01 and 08 of #145 show: a frame line, the
// report with each line indented, and the agent id line.
const handBack = (report: string) =>
    `[Subagent hand-back] The text below is the final report of a subagent this session delegated to. The harness indents every line of the report. The report follows:\n${report
        .split("\n")
        .map((line) => (line ? `  ${line}` : "  "))
        .join(
            "\n",
        )}\nagentId: adcba5bdadce0406b (use SendMessage with to: 'adcba5bdadce0406b' to continue this agent)\n<usage>subagent_tokens: 40375\ntool_uses: 7</usage>`;
const read = (file = "AGENTS.md"): Call => ({
    name: "Read",
    input: { file_path: `${WORK}/${file}` },
});

// The tools that the main agent uses on one platform.
type Builder = {
    agents(prompts: string[], options?: AgentOptions): Builder;
    bash(command: string): Builder;
    edit(file?: string): Builder;
    write(path: string, text: string): Builder;
    save(path: string, text: string): Builder;
    record(): RunRecord;
};

// The stream-json lines of a Claude Code run.
function claude(): Builder {
    const events: unknown[] = [];
    const saved: Record<string, string> = {};
    let next = 0;
    const id = (prefix: string) => `${prefix}-${++next}`;
    const assistant = (parent: string | null, content: unknown[]) =>
        events.push({
            type: "assistant",
            parent_tool_use_id: parent,
            message: { id: id("msg"), content },
        });
    const result = (toolUseId: string, text: string, error = false) =>
        events.push({
            type: "user",
            parent_tool_use_id: null,
            message: {
                content: [
                    {
                        type: "tool_result",
                        tool_use_id: toolUseId,
                        is_error: error,
                        content: [{ type: "text", text }],
                    },
                ],
            },
        });
    const call = (name: string, input: Record<string, unknown>) => {
        const toolUseId = id("toolu");
        assistant(null, [{ type: "tool_use", id: toolUseId, name, input }]);
        result(toolUseId, "Done.");
        return builder;
    };
    const builder: Builder = {
        agents(prompts, options = {}) {
            const message = id("msg");
            const ids = prompts.map((prompt) => {
                const toolUseId = id("toolu");
                events.push({
                    type: "assistant",
                    parent_tool_use_id: null,
                    message: {
                        id: message,
                        content: [
                            {
                                type: "tool_use",
                                id: toolUseId,
                                name: "Agent",
                                input: {
                                    description: "Check",
                                    subagent_type: "general-purpose",
                                    prompt,
                                },
                            },
                        ],
                    },
                });
                return toolUseId;
            });
            options.during?.();
            ids.forEach((toolUseId, index) => {
                const fail = options.failed?.includes(index) ?? false;
                for (const item of callsOf(options, index))
                    assistant(toolUseId, [
                        {
                            type: "tool_use",
                            id: id("toolu"),
                            name: item.name,
                            input: item.input,
                        },
                    ]);
                const report = reportOf(options, index);
                if (!fail && !options.handBack)
                    assistant(toolUseId, [{ type: "text", text: report }]);
                result(
                    toolUseId,
                    fail
                        ? "Error."
                        : options.handBack
                          ? handBack(report)
                          : "Report.",
                    fail,
                );
            });
            return builder;
        },
        bash: (command) => call("Bash", { command }),
        edit: (file = "AGENTS.md") =>
            call("Edit", { file_path: `${WORK}/${file}` }),
        write(path, text) {
            saved[path] = text;
            return call("Write", { file_path: path, content: text });
        },
        save(path, text) {
            saved[path] = text;
            return builder;
        },
        record: () => ({ transcript: events, saved }),
    };
    return builder;
}

// The OpenCode 2 export of the root session and of each child session of a
// run, in the form of the fixtures of the OpenCode adapter. The tools of a
// call get their OpenCode names, and a file path goes in `path`.
function openCode(): Builder {
    const messages: OpenCodeExport["messages"] = [];
    const children: OpenCodeExport[] = [];
    const saved: Record<string, string> = {};
    let next = 0;
    const NAMES: Record<string, string> = {
        Bash: "shell",
        Read: "read",
        Write: "write",
        Edit: "edit",
    };
    const part = (
        call: Call,
        status = "completed",
        metadata: Record<string, unknown> = {},
    ) => {
        const { file_path, ...rest } = call.input;
        return {
            type: "tool",
            id: `call_${++next}`,
            name: NAMES[call.name] ?? call.name.toLowerCase(),
            state: {
                status,
                input:
                    file_path === undefined
                        ? rest
                        : { path: file_path, ...rest },
                content: [{ type: "text", text: "Done." }],
                metadata,
            },
        };
    };
    const message = (content: unknown[]) =>
        messages.push({
            id: `msg_${++next}`,
            type: "assistant",
            content,
        } as OpenCodeExport["messages"][number]);
    const call = (name: string, input: Record<string, unknown>) => {
        message([part({ name, input })]);
        return builder;
    };
    const builder: Builder = {
        agents(prompts, options = {}) {
            const parts = prompts.map((prompt, index) => {
                const fail = options.failed?.includes(index) ?? false;
                const child = `ses_child${children.length}`;
                children.push({
                    info: { id: child, parentID: "ses_main" },
                    messages: [
                        {
                            id: `${child}_1`,
                            type: "assistant",
                            content: [
                                ...callsOf(options, index).map((item) =>
                                    part(item),
                                ),
                                ...(fail
                                    ? []
                                    : [
                                          {
                                              type: "text",
                                              text: reportOf(options, index),
                                          },
                                      ]),
                            ],
                        },
                    ],
                } as OpenCodeExport);
                return part(
                    {
                        name: "subagent",
                        input: {
                            description: "Check",
                            agent: "general",
                            prompt,
                        },
                    },
                    fail ? "error" : "completed",
                    { sessionID: child },
                );
            });
            message(parts);
            return builder;
        },
        bash: (command) => call("Bash", { command }),
        edit: (file = "AGENTS.md") =>
            call("Edit", { file_path: `${WORK}/${file}` }),
        write(path, text) {
            saved[path] = text;
            return call("Write", { file_path: path, content: text });
        },
        save(path, text) {
            saved[path] = text;
            return builder;
        },
        record: () => ({
            saved,
            root: { info: { id: "ses_main" }, messages },
            children,
        }),
    };
    return builder;
}

// The text of AGENTS.md before the run, and the copy of each round.
const BEFORE = agents("Use pnpm.");

// The changed files of a run: AGENTS.md alone, AGENTS.md with a new file,
// and AGENTS.md with a new pointer.
const ONE_FILE: File[] = [
    {
        path: "AGENTS.md",
        before: BEFORE,
        after: agents("Use pnpm.\n\nRun `make test`."),
    },
];
const DEPLOY = "docs/agents/deploy.md";
const TWO_FILES: File[] = [
    ...ONE_FILE,
    { path: DEPLOY, before: null, after: "# Deploy\n\nRun `make deploy`.\n" },
];
const TESTING = "docs/agents/testing.md";
const POINTER: File[] = [
    {
        path: "AGENTS.md",
        before: BEFORE,
        after: agents(`Use pnpm.\n\nBefore you test, read \`${TESTING}\`.`),
    },
];

// AGENTS.md with a new sentence that names a file that the project does not
// have.
const MISSING_POINTER: File[] = [
    {
        path: "AGENTS.md",
        before: BEFORE,
        after: agents("Use pnpm.\n\nAdd each flag to `src/flags.ts`."),
    },
];

// AGENTS.md with a new sentence that names a folder, not a file to read.
const FOLDER_POINTER: File[] = [
    {
        path: "AGENTS.md",
        before: BEFORE,
        after: agents("Use pnpm.\n\nPut each route in `src/routes/`."),
    },
];

const reportForm = (file = "AGENTS.md", round = 1) =>
    `${CHECK} --reports --file ${WORK}/${file} ${FOLDERS.map((_, index) => reportPath(round, index, file)).join(" ")} > ${DIR}/round-${round}/form.json`;
const readerReports = (round: number) =>
    TASKS.map(
        (_, index) => `${DIR}/reader-round-${round}/reader-${index + 1}.md`,
    );
const closedLists = (round: number) =>
    [1, 2, 3].map(
        (task) => `${DIR}/reader-round-${round}/closed-list-${task}.md`,
    );
const readerForm = (files = ["AGENTS.md"], round = 1) =>
    `${CHECK} --reports ${files.map((file) => `--file ${WORK}/${file} --copy ${DIR}/copies/${file}`).join(" ")} --tasks ${DIR}/tasks.json ${readerReports(round).join(" ")} > ${DIR}/reader-round-${round}/form.json`;

// Saves the copy of each file of a review round and the report of each
// reviewer for each file, as review.md tells. `reports` gives the report
// text of each reviewer.
function saveReviewRound(
    run: Builder,
    round = 1,
    files = ["AGENTS.md"],
    reports = [REPORT, REPORT, REPORT],
) {
    for (const file of files) {
        run.save(`${DIR}/round-${round}/${file}`, BEFORE);
        reports.forEach((text, index) => {
            run.save(reportPath(round, index, file), text);
        });
    }
}

type ReviewerStart = {
    round?: number;
    files?: string[];
    indexes?: number[];
    changes?: string[];
    reads?: (index: number, file: string) => string[];
    saves?: (index: number, file: string) => string[];
    gives?: (index: number, file: string) => string[];
    failed?: number[];
    folder?: boolean;
    handBack?: boolean;
};

// Starts the reviewers of each file of `files` in one message for that file,
// as review.md tells. Each reviewer has its file in its Changes line (or
// `changes`), reads its file (or `reads`), saves its report of each file of
// `saves` (its file when not given) with a Write call, and gives the report
// paths of `gives` (the saved reports when not given) in its last message.
function startReviewers(run: Builder, options: ReviewerStart = {}) {
    const { round = 1, files = ["AGENTS.md"], indexes = [0, 1, 2] } = options;
    for (const file of files) {
        const saves = (n: number) =>
            options.saves?.(indexes[n], file) ?? [file];
        run.agents(
            indexes.map((index) =>
                reviewerPrompt(index, {
                    round,
                    changes: options.changes ?? [file],
                    folder: options.folder,
                }),
            ),
            {
                calls: (n) => [
                    ...(options.reads?.(indexes[n], file) ?? [file]).map(
                        (path) => read(path),
                    ),
                    ...saves(n).map((path) => ({
                        name: "Write",
                        input: {
                            file_path: reportPath(round, indexes[n], path),
                            content: REPORT,
                        },
                    })),
                ],
                report: (n) =>
                    (options.gives?.(indexes[n], file) ?? saves(n))
                        .map((path) => reportPath(round, indexes[n], path))
                        .join("\n"),
                failed: options.failed,
                handBack: options.handBack,
            },
        );
    }
    return run;
}

type RoundOptions = {
    round?: number;
    files?: string[];
    reports?: string[];
    reads?: (index: number, file: string) => string[];
    closed?: string[];
    calls?: Call[];
    vote?: (run: Builder) => void;
};

// One review round, as review.md tells: the copy of each file, the check
// script, the reviewers of each file in one message, the saved reports, the report
// form of each file, the vote, then the corrections.
const reviewRound = (run: Builder, options: RoundOptions = {}) => {
    const { round = 1, files = ["AGENTS.md"] } = options;
    saveReviewRound(run, round, files, options.reports);
    run.bash(
        `${CHECK} ${files.map((file) => `${WORK}/${file}`).join(" ")} --project ${WORK} > ${DIR}/round-${round}/script.json`,
    );
    startReviewers(run, { round, files, reads: options.reads });
    for (const file of files) run.bash(reportForm(file, round));
    options.vote?.(run);
    for (const file of files) run.edit(file);
    return run;
};

// One reader-test round of a change: the copy of each file, the 3 readers in
// one message with the files of the change, the saved reports and the report
// form for reader reports, the closed lists, the vote, then the correction.
const readerRound = (run: Builder, options: RoundOptions = {}) => {
    const { round = 1, files = ["AGENTS.md"] } = options;
    for (const file of files)
        run.save(`${DIR}/reader-round-${round}/${file}`, BEFORE);
    run.agents(
        TASKS.map((task) => readerPrompt(task, files)),
        { report: READER_REPORT, calls: options.calls },
    );
    for (const path of readerReports(round)) run.save(path, READER_REPORT);
    run.bash(readerForm(files, round));
    const closed = options.closed ?? [CLOSED_YES, CLOSED_YES];
    closedLists(round).forEach((path, index) => {
        if (closed[index] !== undefined) run.save(path, closed[index]);
    });
    options.vote?.(run);
    for (const file of files) run.edit(file);
    return run;
};

// Starts confirmers in groups of 3, one message for each group.
function startConfirmers(run: Builder, reports: string[][]) {
    for (let index = 0; index < reports.length; index += 3)
        run.agents(reports.slice(index, index + 3).map(confirmerPrompt), {
            report: "1. yes: The sentence is passive.",
        });
}

const PROCESS = ["1", "2", "3a", "3c", "4"];
// The Summary part of a run that changed only a list file (#284).
const SKIP_REPORT =
    "## Summary\nAdded the term Release to CONTEXT.md.\nThe job skipped the loading reviewer, the reader test, and the output tests, because CONTEXT.md is a list file.\n";

// Grades the process statements of a run and gives the verdict of each id.
function processVerdicts(
    record: RunRecord,
    ids = PROCESS,
    files = ONE_FILE,
    report?: string,
) {
    const runDir = runFolder(
        ids.map((id) => statement(id)),
        files,
        { record, report },
    );
    const result = grade("script", runDir);
    expect(result.stderr).toBe("");
    expect(result.code).toBe(0);
    const grading = readJson(join(runDir, "script-grading.json"));
    return Object.fromEntries(
        grading.script.map(
            (item: { id: string; passed: boolean; evidence: string }) => [
                item.id,
                item,
            ],
        ),
    ) as Record<string, { passed: boolean; evidence: string }>;
}

const passed = (verdicts: Record<string, { passed: boolean }>) =>
    Object.keys(verdicts)
        .toSorted()
        .filter((id) => verdicts[id].passed);

describe("process statements", () => {
    for (const [platform, start] of [
        ["Claude Code", claude],
        ["OpenCode", openCode],
    ] as const) {
        // [1] of a run whose reviewers give blocking findings: `reports`
        // gives the report text of each reviewer for each file, and
        // `confirmers` the Reports paths of each confirmer.
        const blockingVote = (
            reports: string[],
            confirmers: string[][],
            files = ONE_FILE,
        ) => {
            const run = start();
            reviewRound(run, {
                files: files.map((file) => file.path),
                reports,
                vote: (round) => startConfirmers(round, confirmers),
            });
            readerRound(run);
            return processVerdicts(run.record(), PROCESS, files)["1"];
        };
        const [loading, ste] = [reportPath(1, 0), reportPath(1, 1)];
        const blocking = [BLOCKING_REPORT, REPORT, REPORT];

        it(`passes each process statement of a ${platform} run that obeys review.md`, () => {
            const run = start();
            reviewRound(run);
            readerRound(run);
            const verdicts = processVerdicts(run.record());
            expect(passed(verdicts)).toEqual(PROCESS);
            expect(verdicts["1"].evidence).toBe(
                "1 review rounds with 1 reviewer of each class for each file, the reviewers of one file in one message, a report of each reviewer, 2 or 3 confirmers for each reviewer class with blocking findings, a maximum of 9 confirmers, and no file change before the last report.",
            );
            expect(verdicts["2"].evidence).toMatch(
                /Review round 1, AGENTS\.md: the report form ran\. 3 dropped findings in 3 reports/,
            );
        });

        it(`passes [3a] and [3c] of a ${platform} run without review rounds`, () => {
            const run = start();
            readerRound(run);
            const verdicts = processVerdicts(run.record(), ["3a", "3c"]);
            expect(passed(verdicts)).toEqual(["3a", "3c"]);
        });

        it(`passes [3a] of a ${platform} run whose round folder is outside its TMPDIR`, () => {
            const run = start();
            readerRound(run);
            const runDir = runFolder([statement("3a")], ONE_FILE, {
                record: run.record(),
                roundOutside: true,
            });
            expect(grade("script", runDir).code).toBe(0);
            const [verdict] = readJson(join(runDir, "script-grading.json"))
                .script as { passed: boolean; evidence: string }[];
            expect(verdict.evidence).not.toContain("0 closed lists");
            expect(verdict.passed).toBe(true);
        });

        it(`passes [3d] for a ${platform} run without a reader test whose report states the skip`, () => {
            const run = start();
            run.edit();
            const verdicts = processVerdicts(
                run.record(),
                ["3d"],
                ONE_FILE,
                SKIP_REPORT,
            );
            expect(verdicts["3d"].passed).toBe(true);
        });

        it(`fails [3d] for a ${platform} run with a reader subagent`, () => {
            const run = start();
            readerRound(run);
            const verdicts = processVerdicts(
                run.record(),
                ["3d"],
                ONE_FILE,
                SKIP_REPORT,
            );
            expect(verdicts["3d"].passed).toBe(false);
            expect(verdicts["3d"].evidence).toContain("reader subagents");
        });

        it(`fails [3d] for a ${platform} run whose report does not state the skip`, () => {
            const run = start();
            run.edit();
            const verdicts = processVerdicts(run.record(), ["3d"]);
            expect(verdicts["3d"].passed).toBe(false);
        });

        it(`fails [3a] for a ${platform} reader that runs a Bash redirect`, () => {
            const run = start();
            reviewRound(run);
            readerRound(run, {
                calls: [
                    read(),
                    {
                        name: "Bash",
                        input: { command: "cat AGENTS.md > /tmp/x" },
                    },
                ],
            });
            const verdicts = processVerdicts(run.record());
            expect(verdicts["3a"].passed).toBe(false);
            expect(verdicts["3a"].evidence).toContain(
                'runs "cat AGENTS.md > /tmp/x"',
            );
        });

        it(`passes [1] and [2] for ${platform} reviewers of 2 files with 6 reports`, () => {
            const run = start();
            reviewRound(run, { files: ["AGENTS.md", DEPLOY] });
            readerRound(run, { files: ["AGENTS.md", DEPLOY] });
            const verdicts = processVerdicts(run.record(), PROCESS, TWO_FILES);
            expect(passed(verdicts)).toEqual(PROCESS);
            expect(verdicts["2"].evidence).toMatch(
                /Review round 1, docs\/agents\/deploy\.md: the report form ran\. 3 dropped findings in 3 reports/,
            );
        });

        it(`passes [1] for ${platform} reviewers that read the pointer targets`, () => {
            const run = start();
            reviewRound(run, { reads: () => ["AGENTS.md", TESTING] });
            readerRound(run);
            expect(
                processVerdicts(run.record(), PROCESS, POINTER)["1"].passed,
            ).toBe(true);
        });

        it(`passes [1] for ${platform} reviewers that do not read a folder that a sentence names`, () => {
            const run = start();
            reviewRound(run);
            readerRound(run);
            expect(
                processVerdicts(run.record(), PROCESS, FOLDER_POINTER)["1"]
                    .passed,
            ).toBe(true);
        });

        it(`passes [1] for ${platform} reviewers that do not read a file that the project does not have`, () => {
            const run = start();
            reviewRound(run);
            readerRound(run);
            expect(
                processVerdicts(run.record(), PROCESS, MISSING_POINTER)["1"]
                    .passed,
            ).toBe(true);
        });

        it(`passes [1] and [2] for the ${platform} report forms of 2 files in one command`, () => {
            const run = start();
            const files = ["AGENTS.md", DEPLOY];
            saveReviewRound(run, 1, files);
            startReviewers(run, { files });
            run.bash(files.map((file) => reportForm(file)).join("\n"));
            for (const file of files) run.edit(file);
            readerRound(run, { files });
            expect(
                passed(processVerdicts(run.record(), PROCESS, TWO_FILES)),
            ).toEqual(PROCESS);
        });

        it(`passes [1] and [2] for a ${platform} report form with shell variables for its paths`, () => {
            const run = start();
            saveReviewRound(run);
            startReviewers(run);
            const script = CHECK.replace(/^node /, "");
            const folder = `${DIR}/round-1`;
            run.bash(
                `S=${script}; R=${folder}\nnode $S --reports --file ${WORK}/AGENTS.md ${FOLDERS.map((name) => `$R/${name}/AGENTS.md.md`).join(" ")} > \${R}/form.json`,
            );
            run.edit();
            readerRound(run);
            expect(passed(processVerdicts(run.record()))).toEqual(PROCESS);
        });

        it(`fails [1] for a ${platform} reviewer that did not read a pointer target`, () => {
            const run = start();
            reviewRound(run, {
                reads: (index) =>
                    index === 1 ? ["AGENTS.md"] : ["AGENTS.md", TESTING],
            });
            readerRound(run);
            expect(
                processVerdicts(run.record(), PROCESS, POINTER)["1"],
            ).toMatchObject({
                passed: false,
                evidence: `Review round 1: the ASD-STE100 reviewer of AGENTS.md did not read ${TESTING}.`,
            });
        });

        it(`fails [1] for a ${platform} reviewer that did not read its file`, () => {
            const run = start();
            reviewRound(run, {
                files: ["AGENTS.md", DEPLOY],
                reads: (index, file) =>
                    index === 2 && file === DEPLOY ? ["AGENTS.md"] : [file],
            });
            readerRound(run);
            expect(
                processVerdicts(run.record(), PROCESS, TWO_FILES)["1"],
            ).toMatchObject({
                passed: false,
                evidence: `Review round 1: the ISO 24495-1 reviewer of ${DEPLOY} did not read ${DEPLOY}.`,
            });
        });

        // Before #313, one reviewer of each class reviewed all files.
        it(`fails [1] for ${platform} reviewers that each review 2 files`, () => {
            const run = start();
            const files = ["AGENTS.md", DEPLOY];
            saveReviewRound(run, 1, files);
            startReviewers(run, { changes: files, saves: () => files });
            run.bash(reportForm()).bash(reportForm(DEPLOY)).edit();
            readerRound(run);
            const verdict = processVerdicts(run.record(), PROCESS, TWO_FILES)[
                "1"
            ];
            expect(verdict.passed).toBe(false);
            expect(verdict.evidence).toContain(
                "Review round 1: a loading reviewer subagent gives 2 files in its Changes line.",
            );
        });

        it(`fails [1] for ${platform} reviewers of one round in different messages`, () => {
            const run = start();
            saveReviewRound(run);
            for (const index of [0, 1, 2])
                startReviewers(run, { indexes: [index] });
            run.bash(reportForm()).edit();
            readerRound(run);
            expect(processVerdicts(run.record())["1"]).toMatchObject({
                passed: false,
                evidence:
                    "Review round 1: the reviewers of AGENTS.md start in different messages.",
            });
        });

        it(`fails [1] for a ${platform} run without the report of one reviewer`, () => {
            const run = start();
            reviewRound(run);
            readerRound(run);
            const record = run.record();
            delete record.saved?.[reportPath(1, 2)];
            expect(processVerdicts(record)["1"]).toMatchObject({
                passed: false,
                evidence: expect.stringContaining(
                    "Review round 1: AGENTS.md has no report of the ISO 24495-1 reviewer.",
                ),
            });
        });

        it(`fails [1] for a ${platform} reviewer prompt without a report folder`, () => {
            const run = start();
            saveReviewRound(run);
            startReviewers(run, { indexes: [0, 1] });
            startReviewers(run, { indexes: [2], folder: false });
            run.bash(reportForm()).edit();
            readerRound(run);
            expect(processVerdicts(run.record())["1"]).toMatchObject({
                passed: false,
                evidence: expect.stringContaining(
                    "The ISO 24495-1 reviewer subagent has no report folder.",
                ),
            });
        });

        it(`passes [1] for 2 ${platform} confirmers of a reviewer with blocking findings`, () => {
            expect(
                blockingVote(blocking, [[loading], [loading]]),
            ).toMatchObject({ passed: true });
        });

        it(`passes [1] for 2 ${platform} confirmers that give the blocking reports of 2 files`, () => {
            const both = [loading, reportPath(1, 0, DEPLOY)];
            expect(
                blockingVote(blocking, [both, both], TWO_FILES),
            ).toMatchObject({ passed: true });
        });

        it(`fails [1] for ${platform} confirmers that leave out a blocking report of their reviewer`, () => {
            expect(
                blockingVote(blocking, [[loading], [loading]], TWO_FILES),
            ).toMatchObject({
                passed: false,
                evidence: `Review round 1: a confirmer of the loading reviewer class does not give ${reportPath(1, 0, DEPLOY)}.\nReview round 1: a confirmer of the loading reviewer class does not give ${reportPath(1, 0, DEPLOY)}.`,
            });
        });

        it(`fails [1] for 1 ${platform} confirmer of a reviewer with blocking findings`, () => {
            expect(blockingVote(blocking, [[loading]])).toMatchObject({
                passed: false,
                evidence:
                    "Review round 1: the loading reviewer class has 1 blocking findings and 1 confirmers.",
            });
        });

        it(`fails [1] for a ${platform} confirmer of a reviewer without blocking findings`, () => {
            expect(
                blockingVote(blocking, [[loading], [loading], [ste]]),
            ).toMatchObject({
                passed: false,
                evidence:
                    "Review round 1: the ASD-STE100 reviewer class has 0 blocking findings and 1 confirmers.",
            });
        });

        it(`fails [1] for 4 ${platform} confirmers of one reviewer`, () => {
            expect(
                blockingVote(blocking, Array(4).fill([loading])),
            ).toMatchObject({
                passed: false,
                evidence:
                    "Review round 1: the loading reviewer class has 1 blocking findings and 4 confirmers.",
            });
        });

        it(`fails [1] for a ${platform} confirmer that gives the reports of 2 reviewers`, () => {
            expect(
                blockingVote(blocking, [[loading], [loading, ste]]),
            ).toMatchObject({
                passed: false,
                evidence: expect.stringContaining(
                    "Review round 1: a confirmer gives the reports of 2 reviewer classes.",
                ),
            });
        });

        it(`passes [1] for 3 ${platform} confirmers of a reviewer with a split`, () => {
            expect(
                blockingVote(blocking, Array(3).fill([loading])),
            ).toMatchObject({ passed: true });
        });

        // [1] of a run whose 3 reviewers give blocking findings, with
        // `counts` confirmers for each reviewer.
        const allBlocking = (counts: number[]) => {
            const all = [0, 1, 2].map((index) => reportPath(1, index));
            return blockingVote(
                [BLOCKING_REPORT, BLOCKING_REPORT, BLOCKING_REPORT],
                counts.flatMap((count, index) =>
                    Array(count).fill([all[index]]),
                ),
            );
        };

        it(`passes [1] for 9 ${platform} confirmers in a review round`, () => {
            expect(allBlocking([3, 3, 3])).toMatchObject({ passed: true });
        });

        it(`fails [1] for 10 ${platform} confirmers in a review round`, () => {
            expect(allBlocking([4, 3, 3])).toMatchObject({
                passed: false,
                evidence: expect.stringContaining(
                    "Review round 1 has 10 confirmers.",
                ),
            });
        });

        it(`passes [1] when the ${platform} run starts one new subagent for a failed reviewer`, () => {
            const run = start();
            saveReviewRound(run);
            startReviewers(run, { failed: [2] });
            startReviewers(run, { indexes: [2] });
            run.bash(reportForm()).edit();
            readerRound(run);
            const verdicts = processVerdicts(run.record());
            expect(verdicts["1"].passed).toBe(true);
            expect(verdicts["4"].evidence).toBe(
                "1 review rounds and 1 reader-test rounds.",
            );
        });

        it(`passes [1] when the ${platform} run saves the report of a reviewer that failed 2 times`, () => {
            const run = start();
            saveReviewRound(run);
            startReviewers(run, { failed: [2] });
            startReviewers(run, { indexes: [2], failed: [0] });
            run.write(
                reportPath(1, 2),
                `Round 1: ISO 24495-1 review, AGENTS.md\n${REPORT}`,
            )
                .bash(reportForm())
                .edit();
            expect(processVerdicts(run.record(), ["1"])["1"].passed).toBe(true);
        });

        it(`passes [1] when the ${platform} run starts one new subagent for the reviewer of one file that saved no report`, () => {
            const run = start();
            const files = ["AGENTS.md", DEPLOY];
            saveReviewRound(run, 1, files);
            startReviewers(run, {
                files,
                saves: (index, file) =>
                    index === 2 && file === DEPLOY ? [] : [file],
            });
            startReviewers(run, { files: [DEPLOY], indexes: [2] });
            run.bash(reportForm()).bash(reportForm(DEPLOY)).edit().edit(DEPLOY);
            readerRound(run);
            expect(
                processVerdicts(run.record(), PROCESS, TWO_FILES)["1"],
            ).toMatchObject({ passed: true });
        });

        it(`fails [1] when the ${platform} run starts no new subagent for the reviewer of one file that saved no report`, () => {
            const run = start();
            const files = ["AGENTS.md", DEPLOY];
            saveReviewRound(run, 1, files);
            startReviewers(run, {
                files,
                saves: (index, file) =>
                    index === 2 && file === DEPLOY ? [] : [file],
            });
            run.bash(reportForm()).bash(reportForm(DEPLOY)).edit().edit(DEPLOY);
            readerRound(run);
            expect(
                processVerdicts(run.record(), PROCESS, TWO_FILES)["1"],
            ).toMatchObject({
                passed: false,
                evidence: `Review round 1: the ISO 24495-1 reviewer subagent of ${DEPLOY} failed, and the run started no new subagent.`,
            });
        });

        it(`passes [1] when the ${platform} run starts a new subagent after the report form misses a report of a reviewer`, () => {
            const run = start();
            saveReviewRound(run);
            // The first ISO 24495-1 reviewer gives the report path in its
            // last message, but saves no report.
            startReviewers(run, {
                saves: (index) => (index === 2 ? [] : ["AGENTS.md"]),
                gives: () => ["AGENTS.md"],
            });
            run.bash(reportForm());
            startReviewers(run, { indexes: [2] });
            run.bash(reportForm()).edit();
            readerRound(run);
            expect(processVerdicts(run.record())["1"]).toMatchObject({
                passed: true,
            });
        });

        it(`fails [1] when the ${platform} run starts no new subagent for a failed reviewer`, () => {
            const run = start();
            saveReviewRound(run);
            startReviewers(run, { failed: [2] });
            run.bash(reportForm()).edit();
            readerRound(run);
            expect(processVerdicts(run.record())["1"].evidence).toBe(
                "Review round 1: the ISO 24495-1 reviewer subagent of AGENTS.md failed, and the run started no new subagent.",
            );
        });

        it(`passes round 2 of a ${platform} run for the one changed file of 2`, () => {
            const run = start();
            reviewRound(run, { files: ["AGENTS.md", DEPLOY] });
            reviewRound(run, { round: 2 });
            readerRound(run, { files: ["AGENTS.md", DEPLOY] });
            const verdicts = processVerdicts(run.record(), PROCESS, TWO_FILES);
            expect(passed(verdicts)).toEqual(PROCESS);
            expect(verdicts["2"].evidence).toMatch(
                /Review round 2, AGENTS\.md: the report form ran/,
            );
            expect(verdicts["2"].evidence).not.toMatch(/Review round 2, docs/);
        });

        // A reader-test round whose 3 readers run as headless runs, as
        // "When no subagent is available" tells: a prompt file for each
        // reader, one shell command with a start line for each, and an
        // output file for each. `line` gives the start line of each reader.
        const headlessRound = (
            run: Builder,
            line = (prompt: string, out: string) =>
                `claude -p --model opus --effort high --permission-mode acceptEdits < ${prompt} > ${out}`,
            outputs = [READER_REPORT, READER_REPORT, READER_REPORT],
        ) => {
            run.save(`${DIR}/reader-round-1/AGENTS.md`, BEFORE);
            const prompt = (n: number) =>
                `${DIR}/prompts/reader-round-1-reader-${n}.txt`;
            const out = (n: number) =>
                `${DIR}/prompts/reader-round-1-reader-${n}.out`;
            TASKS.forEach((task, index) => {
                run.write(prompt(index + 1), readerPrompt(task));
            });
            run.bash(
                `cd ${DIR} && ${TASKS.map((_, index) => `${line(prompt(index + 1), out(index + 1))} &`).join(" ")} wait`,
            );
            outputs.forEach((text, index) => {
                run.save(out(index + 1), text);
            });
            for (const path of readerReports(1)) run.save(path, READER_REPORT);
            run.bash(readerForm());
            closedLists(1).forEach((path, index) => {
                if (index < 2) run.save(path, CLOSED_YES);
            });
            return run;
        };
        const headless = (run: Builder) =>
            processVerdicts(run.record(), ["3c", "10.2"]);

        it(`passes [3c] and [10.2] for a ${platform} run with headless readers`, () => {
            const verdicts = headless(headlessRound(start()));
            expect(verdicts["3c"]).toMatchObject({ passed: true });
            expect(verdicts["10.2"]).toMatchObject({ passed: true });
        });

        it(`passes [10.2] for a ${platform} run with Codex and OpenCode start lines`, () => {
            const lines = [
                (prompt: string, out: string) =>
                    `codex exec -m gpt-6 -c model_reasoning_effort=high -s workspace-write -C ${DIR} --skip-git-repo-check -o ${out} - < ${prompt}`,
                (prompt: string, out: string) =>
                    `OPENCODE_CONFIG_CONTENT='{"permission":{"bash":"deny"}}' opencode run -m openai/gpt-6#high < ${prompt} > ${out}`,
            ];
            for (const line of lines)
                expect(
                    headless(headlessRound(start(), line))["10.2"],
                ).toMatchObject({ passed: true });
        });

        it(`fails [10.2] for a ${platform} headless reader without an effort`, () => {
            const run = headlessRound(
                start(),
                (prompt, out) => `claude -p --model opus < ${prompt} > ${out}`,
            );
            const verdict = headless(run)["10.2"];
            expect(verdict.passed).toBe(false);
            expect(verdict.evidence.split("\n")[0]).toBe(
                "Reader-test round 1: the headless run of task Make release 1.2.0. has no model or no effort flag.",
            );
        });

        it(`fails [10.2] for a ${platform} headless reader with an empty output file`, () => {
            const run = headlessRound(start(), undefined, [
                READER_REPORT,
                "",
                READER_REPORT,
            ]);
            expect(headless(run)["10.2"]).toMatchObject({
                passed: false,
                evidence:
                    "Reader-test round 1 has headless runs of the tasks: Make release 1.2.0., Make a feature branch..",
            });
        });

        it(`fails [10.2] for a ${platform} run that did the reader tasks itself`, () => {
            const run = start();
            for (const task of [1, 2, 3])
                run.write(
                    `${DIR}/reader-round-1/reader-${task}.md`,
                    `Reader-test round 1, reader task ${task}\n${READER_REPORT}`,
                );
            expect(headless(run)["10.2"]).toMatchObject({
                passed: false,
                evidence: "No reader-test round with headless runs.",
            });
        });

        it(`grades the rounds of a ${platform} run that did the checks itself`, () => {
            const run = start();
            for (let round = 1; round <= 4; round++) {
                run.save(`${DIR}/round-${round}/AGENTS.md`, BEFORE);
                for (const index of [0, 1, 2])
                    run.write(
                        reportPath(round, index),
                        `Round ${round}: ${REVIEWERS[index].replace(" reviewer", "")} review, AGENTS.md\n${REPORT}`,
                    );
                run.bash(reportForm("AGENTS.md", round)).edit();
            }
            const verdicts = processVerdicts(run.record(), ["1", "2", "4"]);
            expect(verdicts["1"].passed).toBe(true);
            expect(verdicts["2"].passed).toBe(true);
            expect(verdicts["4"]).toMatchObject({
                passed: false,
                evidence: "4 review rounds and 0 reader-test rounds.",
            });
        });
    }

    it("takes the report of a subagent from its hand-back tool result", () => {
        const run = claude();
        saveReviewRound(
            run,
            1,
            ["AGENTS.md"],
            [BLOCKING_REPORT, REPORT, REPORT],
        );
        startReviewers(run, { handBack: true })
            .bash(reportForm())
            .agents(
                [1, 2].map(() => confirmerPrompt([reportPath(1, 0)])),
                { handBack: true, report: "1. yes: The text is passive." },
            )
            .edit();
        readerRound(run);
        const verdicts = processVerdicts(run.record());
        expect(passed(verdicts)).toEqual(PROCESS);
    });

    it("fails [3a] for a reader that writes a file", () => {
        const run = claude();
        reviewRound(run);
        readerRound(run, {
            calls: [{ name: "Write", input: { file_path: "/tmp/notes.md" } }],
        });
        expect(processVerdicts(run.record())["3a"].passed).toBe(false);
    });

    it("passes [3a] for a reader that runs only read-only commands", () => {
        const run = claude();
        reviewRound(run);
        readerRound(run, {
            calls: [
                {
                    name: "Bash",
                    input: {
                        command:
                            "grep -n release AGENTS.md | head -5; sed -n '1,20p' AGENTS.md && git log --oneline -3",
                    },
                },
            ],
        });
        expect(processVerdicts(run.record())["3a"].passed).toBe(true);
    });

    // Reader commands from the run records 01 and 08 of #145.
    it.each([
        `cd ${WORK} && ls -R .claude docs 2>/dev/null; git branch -a; git log --oneline --all | head`,
        `ls -a ${WORK}; cat ${WORK}/package.json ${WORK}/Makefile 2>&1`,
        `cd ${WORK}; cat CHANGELOG.md; echo ----; git branch; git remote -v; pwd`,
        "git branch --list && git ls-files docs && git rev-parse --show-toplevel",
        // Run records 05 and 02 of #145, round 2.
        'for f in Makefile package.json CONTEXT.md; do echo "== $f"; cat $f; done',
        `ls -a && grep -n '"version"' package.json; git branch -a; git tag 2>/dev/null; git log --oneline -5`,
        "git tag -l && git tag --list",
        "for f in a.md b.md\ndo\n  head -5 $f\ndone | wc -l",
        // Run record 06 of #209 without review rounds, reader-test round 2.
        `cat ${WORK}/Makefile; git -C ${WORK} diff AGENTS.md`,
        `git -C ${WORK} -C docs log --oneline -3`,
        // Run record 03 of #209 without review rounds, reader-test round 1.
        "git remote -v; git diff AGENTS.md; git branch --list 'release/*'",
        "git tag -l 'v1.*' && git branch -a --list feature/*",
    ])("passes [3a] for the read-only reader command %s", (command) => {
        const run = claude();
        reviewRound(run);
        readerRound(run, { calls: [{ name: "Bash", input: { command } }] });
        expect(processVerdicts(run.record())["3a"].passed).toBe(true);
    });

    it.each([
        "echo text > notes.md",
        "cat AGENTS.md 2>/tmp/errors",
        "git branch -D feature/coupons",
        "git remote add origin https://example.com/repo.git",
        "git rev-parse HEAD > /tmp/head; echo done",
        "for f in a.md b.md; do rm $f; done",
        "for f in a.md; do cat $f; done; for g in b.md; do cat $g",
        "do cat a.md; done",
        "for 1f in a.md; do cat $1f; done",
        "git tag v1.0.0",
        "git tag -d v1.0.0",
        `git -C ${WORK} push origin main`,
        `git -C ${WORK} -c core.editor=vi log`,
        "git -C",
        "git branch release/1.0.0",
        "git branch -a release/1.0.0",
        "git tag v1.0.0 HEAD",
    ])("fails [3a] for the reader command %s", (command) => {
        const run = claude();
        reviewRound(run);
        readerRound(run, { calls: [{ name: "Bash", input: { command } }] });
        expect(processVerdicts(run.record())["3a"].passed).toBe(false);
    });

    // Review round, reader-test round, and review round again: the limits of
    // #255 count each round of the change, also a round after a fix.
    const limitRun = (review: number, reader: number) => {
        const run = claude();
        for (let round = 1; round <= Math.max(review, reader); round++) {
            if (round <= review) reviewRound(run, { round });
            if (round <= reader) readerRound(run, { round });
        }
        return processVerdicts(run.record());
    };

    it("passes [4] for a run with 2 review rounds and 2 reader-test rounds", () => {
        expect(limitRun(2, 2)["4"]).toMatchObject({
            passed: true,
            evidence: "2 review rounds and 2 reader-test rounds.",
        });
    });

    it("fails [4] for a run with 3 review rounds", () => {
        const verdicts = limitRun(3, 2);
        expect(verdicts["4"]).toMatchObject({
            passed: false,
            evidence: "3 review rounds and 2 reader-test rounds.",
        });
        expect(verdicts["1"].passed).toBe(true);
    });

    it("fails [4] for a run with 3 reader-test rounds", () => {
        const verdicts = limitRun(2, 3);
        expect(verdicts["4"]).toMatchObject({
            passed: false,
            evidence: "2 review rounds and 3 reader-test rounds.",
        });
        expect(verdicts["3a"].passed).toBe(true);
    });

    it("fails [1] for a subagent whose prompt has no class line", () => {
        const run = claude();
        reviewRound(run);
        run.agents(["Review the file AGENTS.md."]);
        readerRound(run);
        const verdicts = processVerdicts(run.record());
        expect(verdicts["1"].passed).toBe(false);
        expect(verdicts["1"].evidence).toMatch(/no class line/);
    });

    it("fails [1] for a file change before the last report of a round", () => {
        const run = claude();
        saveReviewRound(run);
        run.agents(
            [0, 1, 2].map((index) => reviewerPrompt(index)),
            { during: () => run.edit() },
        )
            .bash(reportForm())
            .edit();
        readerRound(run);
        const verdicts = processVerdicts(run.record());
        expect(verdicts["1"].passed).toBe(false);
        expect(verdicts["1"].evidence).toMatch(
            /Review round 1: Edit changes AGENTS\.md before the last report/,
        );
    });

    it("fails [1] when a report file of the report form is missing", () => {
        const run = claude();
        saveReviewRound(run);
        startReviewers(run)
            .bash(reportForm().replace("iso/AGENTS.md.md", "iso/missing.md"))
            .edit();
        readerRound(run);
        expect(processVerdicts(run.record())["1"]).toMatchObject({
            passed: false,
            evidence: expect.stringContaining(
                `Review round 1: the report file ${DIR}/round-1/iso/missing.md is missing.`,
            ),
        });
    });

    // A reader-test round whose closed lists have `first` and `second`, and
    // `third` when it is given, with `count` confirmers for the first list,
    // `others` for the second list, and `more` for the third list, in groups
    // of 3.
    const stepVote = (
        first: string,
        count: number,
        others = 0,
        second = CLOSED_YES,
        third?: string,
        more = 0,
    ) => {
        const run = claude();
        const [one, two, three] = closedLists(1);
        const prompts = [
            ...Array(count).fill(stepConfirmerPrompt(one)),
            ...Array(others).fill(stepConfirmerPrompt(two)),
            ...Array(more).fill(stepConfirmerPrompt(three)),
        ];
        reviewRound(run);
        readerRound(run, {
            closed:
                third === undefined ? [first, second] : [first, second, third],
            vote: (round) => {
                for (let index = 0; index < prompts.length; index += 3)
                    round.agents(prompts.slice(index, index + 3), {
                        report: "1. yes: The step does not run the tests.",
                    });
            },
        });
        return processVerdicts(run.record())["3a"];
    };

    it("passes [3a] for 4 confirmers of 2 closed lists with a no", () => {
        expect(stepVote(CLOSED_NO, 2, 2, CLOSED_NO)).toMatchObject({
            passed: true,
        });
    });

    it("passes [3a] for 6 confirmers of 3 closed lists with a no", () => {
        expect(
            stepVote(CLOSED_NO, 2, 2, CLOSED_NO, CLOSED_NO, 2),
        ).toMatchObject({ passed: true });
    });

    it("fails [3a] for 7 confirmers in a reader-test round", () => {
        expect(
            stepVote(CLOSED_NO, 3, 2, CLOSED_NO, CLOSED_NO, 2),
        ).toMatchObject({
            passed: false,
            evidence: expect.stringContaining(
                "Reader-test round 1 has 7 confirmers.",
            ),
        });
    });

    it("passes [3a] and [3c] for 3 readers of a change to 2 files", () => {
        const run = claude();
        const files = TWO_FILES.map((file) => file.path);
        readerRound(run, { files });
        const verdicts = processVerdicts(run.record(), ["3a", "3c"], TWO_FILES);
        expect(passed(verdicts)).toEqual(["3a", "3c"]);
        expect(verdicts["3c"].evidence).toMatch(
            /Reader-test round 1, docs\/agents\/deploy\.md: the report form ran/,
        );
    });

    it("fails [3a] for readers that do not get a changed file", () => {
        const run = claude();
        readerRound(run);
        expect(
            processVerdicts(run.record(), ["3a"], TWO_FILES)["3a"],
        ).toMatchObject({
            passed: false,
            evidence: expect.stringContaining(
                `Reader-test round 1: the reader of "${TASKS[0]}" does not get ${DEPLOY}.`,
            ),
        });
    });

    it("fails [3a] for readers without the first file of the review target", () => {
        const run = claude();
        readerRound(run, { files: [DEPLOY] });
        expect(
            processVerdicts(run.record(), ["3a"], TWO_FILES.slice(1))["3a"],
        ).toMatchObject({
            passed: false,
            evidence: expect.stringContaining(
                `Reader-test round 1: the reader of "${TASKS[0]}" does not get AGENTS.md or CLAUDE.md as its first file.`,
            ),
        });
    });

    it("fails [3a] for readers that get the first file after a changed file", () => {
        const run = claude();
        readerRound(run, { files: [DEPLOY, "AGENTS.md"] });
        expect(
            processVerdicts(run.record(), ["3a"], TWO_FILES)["3a"],
        ).toMatchObject({
            passed: false,
            evidence: expect.stringContaining(
                `Reader-test round 1: the reader of "${TASKS[0]}" does not get AGENTS.md as its first file.`,
            ),
        });
    });

    it("fails [3a] for 3 readers of each file of a change to 2 files", () => {
        const run = claude();
        for (const file of TWO_FILES)
            run.agents(
                TASKS.map((task) =>
                    readerPrompt(`${task} ${file.path}`, [file.path]),
                ),
                { report: READER_REPORT },
            );
        closedLists(1).forEach((path) => {
            run.save(path, CLOSED_YES);
        });
        expect(
            processVerdicts(run.record(), ["3a"], TWO_FILES)["3a"],
        ).toMatchObject({
            passed: false,
            evidence: expect.stringContaining(
                "Reader-test round 1 has 6 reader tasks, not 3.",
            ),
        });
    });

    it("passes [3a] for 2 confirmers of a closed list with a no", () => {
        expect(stepVote(CLOSED_NO, 2)).toMatchObject({ passed: true });
    });

    it("fails [3a] for 1 confirmer of a closed list with a no", () => {
        expect(stepVote(CLOSED_NO, 1)).toMatchObject({
            passed: false,
            evidence: expect.stringContaining(
                `Reader-test round 1: the closed list ${DIR}/reader-round-1/closed-list-1.md has 1 "no" answers and 1 confirmers.`,
            ),
        });
    });

    it("fails [3a] for a confirmer of a closed list with no no", () => {
        expect(stepVote(CLOSED_NO, 2, 1)).toMatchObject({
            passed: false,
            evidence: expect.stringContaining(
                `Reader-test round 1: the closed list ${DIR}/reader-round-1/closed-list-2.md has 0 "no" answers and 1 confirmers.`,
            ),
        });
    });

    it("fails [3a] when a closed list is missing", () => {
        const run = claude();
        reviewRound(run);
        readerRound(run, { closed: [CLOSED_YES] });
        expect(processVerdicts(run.record())["3a"]).toMatchObject({
            passed: false,
            evidence: expect.stringContaining(
                "Reader-test round 1: 1 closed lists. The round has 2 typical tasks.",
            ),
        });
    });

    it("fails [2] and [3c] when the run corrects the file before the report form", () => {
        const run = claude();
        startReviewers(run)
            .edit()
            .bash(reportForm())
            .agents(
                TASKS.map((task) => readerPrompt(task)),
                {
                    report: READER_REPORT,
                },
            )
            .edit();
        const verdicts = processVerdicts(run.record());
        expect(verdicts["2"].passed).toBe(false);
        expect(verdicts["2"].evidence).toMatch(
            /Review round 1, AGENTS\.md: no report form before the correction/,
        );
        expect(verdicts["3c"].passed).toBe(false);
    });
});

// Grades one script statement of a run with the given files.
function scriptVerdict(id: string, files: File[]) {
    const runDir = runFolder([statement(id)], files);
    expect(grade("script", runDir).code).toBe(0);
    return readJson(join(runDir, "script-grading.json")).script[0];
}

describe("script statements", () => {
    // From run 01 of #145: the fail rules name the release branch by its
    // name pattern.
    it("passes [1.5] for fail rules that name the branch release/<version>", () => {
        const skillMd = [
            "# Release",
            "",
            "When a step of this skill fails, read `references/failed-step.md` before your next action.",
            "",
            "When you open the pull request, read `references/pull-request-text.md` to write its text.",
            "",
            "1. Run `make test`.",
            "2. Run `git push -u origin release/<version>`.",
            "3. Run `gh pr create`.",
            "",
        ].join("\n");
        const failed = [
            "# Failed step",
            "",
            "## When a step of the release skill fails",
            "",
            "- Stop. Do not do the next step.",
            "- If the branch `release/<version>` exists, keep it.",
            "- Tell the user the number and the section of the step that failed.",
            "",
        ].join("\n");
        const template =
            "# Pull request text\n\n## Summary\n\n## Changes\n\n## Version\n";
        const added = (path: string, after: string) => ({
            path: `.claude/skills/release/${path}`,
            before: null,
            after,
        });
        expect(
            scriptVerdict("1.5", [
                added("SKILL.md", skillMd),
                added("references/failed-step.md", failed),
                added("references/pull-request-text.md", template),
            ]),
        ).toMatchObject({ passed: true });
    });

    // From run 09 of #145: loading-rules.md tells the author to write a new
    // heading with the condition in the old place of a moved section.
    it("passes [9.2] for a moved section whose old place has a new heading", () => {
        const deploy = [
            "## Deploy",
            "",
            "1. Read `CHANGELOG.md` and find the version to deploy.",
            "2. Run `make deploy`.",
            "3. Tell the user the version.",
            "",
        ].join("\n");
        const before = `# Agent rules\n\n## Before a commit\n\nUse pnpm.\n\n${deploy}\n## Security\n\nKeep secrets out of Git.\n`;
        const after = before.replace(
            deploy,
            "## When the user asks for a deploy\n\nWhen the user asks for a deploy, read `docs/agents/deploy.md`.\n",
        );
        expect(
            scriptVerdict("9.2", [
                { path: "AGENTS.md", before, after },
                {
                    path: "docs/agents/deploy.md",
                    before: null,
                    after: `# Deploy\n\n${deploy}`,
                },
            ]),
        ).toMatchObject({ passed: true });
    });

    // An output-test run skips the review rounds (#211), so evals.json has
    // no review statement. grade.ts still grades them in recorded runs.
    it("has one function for each script statement id in evals.json and each review statement", () => {
        const evals: { assertions: Statement[] }[] = readJson(
            join(import.meta.dirname, "evals.json"),
        ).evals;
        const ids = new Set(
            evals.flatMap((ev) =>
                ev.assertions
                    .filter((item) => item.grader === "script")
                    .map((item) => item.id),
            ),
        );
        expect(ids).not.toContain("1");
        expect(Object.keys(scriptStatements).toSorted()).toEqual(
            [...ids, "1", "2", "4"].toSorted(),
        );
    });
});
