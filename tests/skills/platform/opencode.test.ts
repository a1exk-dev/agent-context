// The OpenCode 2 parser and reader. skill-tool.json, read.json, and
// call.json are exports of real OpenCode 2.3.0 runs of the wtf load test,
// copied from tests/skills/writing/wtf/fixtures/load/. The other fixtures
// are synthetic, because no OpenCode install was available. Each synthetic
// fixture says so in its `synthetic` field.
// cspell:ignore openrouter

import { Database } from "bun:sqlite";
import {
    mkdirSync,
    mkdtempSync,
    readFileSync,
    rmSync,
    writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, describe, expect, it } from "vitest";
import {
    answerForm,
    type OpenCodeExport,
    parseOpenCode,
    promptPayload,
    promptSessionPayload,
    readOpenCodeSession,
    runEnv,
    sessionPayload,
    turnExport,
} from "./opencode.ts";
import { renderTranscript, type Step } from "./run-record.ts";

const FIXTURES = join(import.meta.dirname, "fixtures/opencode");

function exported(name: string): OpenCodeExport {
    return JSON.parse(readFileSync(join(FIXTURES, name), "utf8"));
}

const kinds = (steps: Step[]) => steps.map((step) => step.kind);
const rawNames = (steps: Step[]) =>
    steps.flatMap((step) => (step.kind === "text" ? [] : [step.rawName]));

describe("parseOpenCode", () => {
    it("records a load with the skill tool, the model, and the last message", () => {
        const record = parseOpenCode(exported("skill-tool.json"), [], {
            skill: "wtf",
        });
        expect(record.platform).toBe("opencode");
        expect(record.model).toBe("anthropic/claude-haiku-4-5");
        expect(record.effort).toBe("default");
        expect(kinds(record.steps)).toEqual(["text", "skill-load", "text"]);
        expect(record.lastMessage).toBe("Done.");
        expect(record.outcome).toBe("completed");
    });

    it("records a read of SKILL.md as a load, and a different Skill as other", () => {
        const read = parseOpenCode(exported("read.json"), [], { skill: "wtf" });
        expect(kinds(read.steps)).toEqual(["text", "skill-load", "text"]);
        const other = parseOpenCode(exported("skill-tool.json"), [], {
            skill: "git-commit",
        });
        expect(kinds(other.steps)).toEqual(["text", "other", "text"]);
    });

    it("records a Skill on the user message as the first step", () => {
        const record = parseOpenCode(exported("call.json"), [], {
            skill: "wtf",
        });
        expect(record.steps[0]).toMatchObject({
            kind: "skill-load",
            input: { id: "wtf" },
        });
    });

    // The export has no times. The calls of one message run at the same time,
    // and each ends before the next message starts.
    it("gives the message, the start, and the end of each tool step", () => {
        const record = parseOpenCode(
            exported("forced-subagent.json"),
            [exported("forced-subagent-child.json")],
            { skill: "git-commit" },
        );
        const calls = record.steps.flatMap((step) =>
            step.kind === "text" || step.kind === "skill-load" ? [] : [step],
        );
        const first = "msg_1f0a00000002Assistant000001";
        const second = "msg_1f0a00000004Assistant000002";
        expect(calls.map((step) => step.message)).toEqual([
            first,
            first,
            second,
            second,
            second,
        ]);
        const [shell, subagent, question, write] = calls;
        expect(shell?.at).toBeLessThan(subagent?.at as number);
        expect(subagent?.end).toBeGreaterThan(subagent?.at as number);
        expect(shell?.end).toBe(subagent?.end);
        expect(question?.at).toBeGreaterThan(subagent?.end as number);
        expect(write?.at).toBeGreaterThan(question?.at as number);
        expect(question?.end).toBe(write?.end);
    });

    it("records each step, the subagent from its child session, and the tokens", () => {
        const record = parseOpenCode(
            exported("forced-subagent.json"),
            [exported("forced-subagent-child.json")],
            { skill: "git-commit" },
        );
        expect(record.model).toBe("anthropic/claude-opus-5-5");
        expect(record.effort).toBe("high");
        expect(kinds(record.steps)).toEqual([
            "skill-load",
            "text",
            "shell",
            "subagent",
            "question",
            "edit",
            "shell",
            "text",
        ]);
        expect(rawNames(record.steps)).toEqual([
            "skills",
            "shell",
            "subagent",
            "question",
            "write",
            "shell",
        ]);
        expect(record.steps[2]).toMatchObject({
            input: { command: "git status --porcelain" },
            output: " M src/strings.ts\n",
            error: false,
        });
        expect(record.steps[4]).toMatchObject({
            output: "No human answers questions in this run.",
            error: true,
        });
        expect(record.subagents).toEqual([
            {
                id: "toolu_01Subagent",
                description: "Report exports of strings.ts",
                model: "anthropic/claude-opus-5-5",
                effort: "high",
                steps: [
                    expect.objectContaining({ kind: "read" }),
                    { kind: "text", text: "src/strings.ts exports slugify." },
                ],
                lastMessage: "src/strings.ts exports slugify.",
            },
        ]);
        expect(record.tokens).toEqual({
            input: 1200,
            output: 900,
            cacheRead: 50000,
            cacheWrite: 9000,
        });
        expect(record.lastMessage).toBe(
            "I committed the change to `src/strings.ts`.",
        );
        expect(record.outcome).toBe("completed");
        expect(renderTranscript(record)).toContain(
            "[subagent Report exports of strings.ts] TOOL CALL read read",
        );
    });

    it("gives error for a failed or unfinished session, and limit for a usage limit", () => {
        const base = exported("skill-tool.json");
        const failed = (message: string): OpenCodeExport => ({
            info: { ...base.info, outcome: "failed" },
            messages: [
                ...base.messages.slice(0, 2),
                {
                    id: "msg_idle",
                    type: "idle",
                    outcome: "failed",
                    error: { type: "ProviderError", message },
                },
            ],
        });
        const options = { skill: "wtf" };
        expect(parseOpenCode(failed("overloaded"), [], options).outcome).toBe(
            "error",
        );
        expect(
            parseOpenCode(failed("You've hit your session limit"), [], options)
                .outcome,
        ).toBe("limit");
        const running = { ...base, messages: base.messages.slice(0, 2) };
        expect(parseOpenCode(running, [], options).outcome).toBe("error");
    });
});

describe("the cost of an OpenCode run", () => {
    it("adds the cost of the root session and of each child session", () => {
        const record = parseOpenCode(
            exported("forced-subagent.json"),
            [exported("forced-subagent-child.json")],
            { skill: "git-commit" },
        );
        expect(record.costUsd).toBeCloseTo(0.45);
    });

    it("gives no cost for an export with no cost field", () => {
        const record = parseOpenCode(exported("read.json"), [], {
            skill: "wtf",
        });
        expect(record.costUsd).toBeNull();
    });

    it("gives no cost when a child session has no cost field", () => {
        const record = parseOpenCode(
            exported("forced-subagent.json"),
            [exported("read.json")],
            { skill: "git-commit" },
        );
        expect(record.costUsd).toBeNull();
    });

    // The cost of the session info counts each turn so far.
    it("keeps the cost of the first turn, and gives no cost for a later turn", () => {
        const session = exported("forced-subagent.json");
        const options = { skill: "git-commit" };
        expect(parseOpenCode(turnExport(session, 0), [], options).costUsd).toBe(
            0.42,
        );
        expect(
            parseOpenCode(turnExport(session, 2), [], options).costUsd,
        ).toBeNull();
    });
});

describe("the record of a one-prompt call (synthetic fixture)", () => {
    // A grader on a different model than the graded run gives a model
    // warning, so the record must give the model of the call.
    it("gives the model of the grader, the reply, the cost, and no tool step", () => {
        const record = parseOpenCode(exported("one-prompt.json"), [], {
            skill: "",
        });
        expect(record.model).toBe("openai/gpt-6-astra-mini");
        expect(record.effort).toBe("high");
        expect(kinds(record.steps)).toEqual(["text"]);
        expect(JSON.parse(record.lastMessage).statements[0].id).toBe("V6");
        expect(record.costUsd).toBe(0.0412);
        expect(record.outcome).toBe("completed");
    });
});

describe("turnExport", () => {
    it("gives the run record of the last turn only, with the tokens of its messages", () => {
        const first = exported("call.json");
        const second = exported("skill-tool.json");
        const session: OpenCodeExport = {
            info: {
                ...second.info,
                tokens: { input: 999, output: 999 } as never,
            },
            messages: [...first.messages, ...second.messages],
        };
        const turn = parseOpenCode(
            turnExport(session, first.messages.length),
            [],
            { skill: "wtf" },
        );
        const alone = parseOpenCode(second, [], { skill: "wtf" });
        expect(kinds(turn.steps)).toEqual(["text", "skill-load", "text"]);
        expect(turn.lastMessage).toBe("Done.");
        expect(turn.tokens).toEqual(alone.tokens);
    });
});

describe("readOpenCodeSession", () => {
    let home = "";
    afterEach(() => rmSync(home, { recursive: true, force: true }));

    // The session_message table of OpenCode v2.4.5
    // (packages/core/src/database/schema.gen.ts), without its foreign key.
    function writeDatabase(path: string): void {
        const fixture = JSON.parse(
            readFileSync(join(FIXTURES, "session-messages.json"), "utf8"),
        ) as {
            rows: {
                id: string;
                session_id: string;
                type: string;
                seq: number;
                data: unknown;
            }[];
        };
        const db = new Database(path, { create: true });
        db.run(`CREATE TABLE session_message (
            id text PRIMARY KEY,
            session_id text NOT NULL,
            type text NOT NULL,
            seq integer NOT NULL,
            time_created integer NOT NULL,
            time_updated integer NOT NULL,
            data text NOT NULL
        )`);
        const insert = db.prepare(
            "INSERT INTO session_message VALUES (?, ?, ?, ?, 0, 0, ?)",
        );
        for (const row of fixture.rows) {
            const data =
                typeof row.data === "string"
                    ? row.data
                    : JSON.stringify(row.data);
            insert.run(row.id, row.session_id, row.type, row.seq, data);
        }
        db.close();
    }

    function setUp(): string {
        home = mkdtempSync(join(tmpdir(), "opencode-reader-"));
        const data = join(home, "data");
        mkdirSync(join(data, "opencode"), { recursive: true });
        writeDatabase(join(data, "opencode", "opencode.db"));
        return data;
    }

    it("reads the model and the variant of the last assistant message of the session", () => {
        const data = setUp();
        expect(
            readOpenCodeSession({
                XDG_DATA_HOME: data,
                OPENCODE_SESSION_ID: "ses_main",
            }),
        ).toEqual({ model: "openai/gpt-6-astra", effort: "max" });
    });

    it("gives the effort default for no variant or the variant default", () => {
        const data = setUp();
        for (const id of ["ses_plain", "ses_default"]) {
            expect(
                readOpenCodeSession({
                    XDG_DATA_HOME: data,
                    OPENCODE_SESSION_ID: id,
                }),
            ).toEqual({
                model: "anthropic/claude-opus-5-5",
                effort: "default",
            });
        }
    });

    it("reads the database of OPENCODE_DB", () => {
        home = mkdtempSync(join(tmpdir(), "opencode-reader-"));
        const path = join(home, "opencode-beta.db");
        writeDatabase(path);
        expect(
            readOpenCodeSession({
                XDG_DATA_HOME: join(home, "none"),
                OPENCODE_DB: path,
                OPENCODE_SESSION_ID: "ses_main",
            }),
        ).toEqual({ model: "openai/gpt-6-astra", effort: "max" });
    });

    it("gives no value for a source that it cannot read or parse", () => {
        const data = setUp();
        const none = { model: null, effort: null };
        const read = (env: Record<string, string>) =>
            readOpenCodeSession({ XDG_DATA_HOME: data, ...env });
        expect(read({})).toEqual(none);
        expect(read({ OPENCODE_SESSION_ID: "ses_broken" })).toEqual(none);
        expect(read({ OPENCODE_SESSION_ID: "ses_missing" })).toEqual(none);
        expect(
            read({
                OPENCODE_SESSION_ID: "ses_main",
                OPENCODE_DB: join(home, "missing.db"),
            }),
        ).toEqual(none);
        const garbage = join(home, "garbage.db");
        writeFileSync(garbage, "not a database");
        expect(
            read({ OPENCODE_SESSION_ID: "ses_main", OPENCODE_DB: garbage }),
        ).toEqual(none);
    });
});

describe("runEnv", () => {
    // Saved from a shell of an OpenCode session (values cut), with the
    // markers of the other harnesses.
    const session = {
        PATH: "/usr/bin",
        AGENT: "1",
        OPENCODE: "1",
        OPENCODE_SESSION_ID: "ses_e13f",
        OPENCODE_CONFIG_CONTENT: "{}",
        OPENCODE_DB: "/home/u/.local/share/opencode/opencode.db",
        CLAUDECODE: "1",
        CODEX_THREAD_ID: "019a",
        ANTHROPIC_API_KEY: "sk-ant-x",
    };
    const home = "/tmp/opencode-home-x";

    it("drops the OpenCode variables of the parent session and the markers, and sets the temporary home", () => {
        expect(runEnv(session, home, "secret")).toEqual({
            PATH: "/usr/bin",
            AGENT: "1",
            ANTHROPIC_API_KEY: "sk-ant-x",
            HOME: home,
            XDG_CONFIG_HOME: `${home}/.config`,
            XDG_DATA_HOME: `${home}/.local/share`,
            XDG_STATE_HOME: `${home}/.local/state`,
            XDG_CACHE_HOME: `${home}/.cache`,
            OPENCODE_SERVER_PASSWORD: "secret",
        });
    });
});

describe("sessionPayload and promptPayload", () => {
    const request = {
        work: "/tmp/w/project",
        model: "openai/gpt-6-astra",
        effort: "high",
    };

    it("gives the model with the effort as the variant, and an allow rule for all actions", () => {
        expect(sessionPayload(request)).toEqual({
            location: { directory: "/tmp/w/project" },
            model: { providerID: "openai", id: "gpt-6-astra", variant: "high" },
            permissions: [{ action: "*", resource: "*", effect: "allow" }],
        });
    });

    it("adds a deny rule for the subagent tool for a run with no subagents", () => {
        expect(
            sessionPayload({ ...request, noSubagents: true }).permissions,
        ).toEqual([
            { action: "*", resource: "*", effect: "allow" },
            { action: "subagent", resource: "*", effect: "deny" },
        ]);
    });

    it("gives no variant for the effort default, and keeps a slash in the model id", () => {
        expect(
            sessionPayload({
                ...request,
                model: "openrouter/anthropic/claude-opus-5-5",
                effort: "default",
            }).model,
        ).toEqual({
            providerID: "openrouter",
            id: "anthropic/claude-opus-5-5",
        });
    });

    // A deny rule for all actions removes each tool from the tool list of
    // the model (Tool.snapshot in packages/core/src/tool.ts of v2.4.5).
    it("gives a one-prompt call the model, the effort, the empty folder, and a deny rule for all tools", () => {
        expect(
            promptSessionPayload(
                { model: "openai/gpt-6-astra", effort: "high" },
                "/tmp/opencode-prompt-x",
            ),
        ).toEqual({
            location: { directory: "/tmp/opencode-prompt-x" },
            model: { providerID: "openai", id: "gpt-6-astra", variant: "high" },
            permissions: [{ action: "*", resource: "*", effect: "deny" }],
        });
        expect(
            promptSessionPayload(
                { model: "openai/gpt-6-astra", effort: "default" },
                "/tmp/x",
            ).model,
        ).toEqual({ providerID: "openai", id: "gpt-6-astra" });
    });

    it("forces the Skill with skills on the prompt request", () => {
        const prompt = { prompt: "Commit it.", skill: "git-commit" };
        expect(promptPayload({ ...prompt, force: true })).toEqual({
            text: "Commit it.",
            skills: [{ id: "git-commit" }],
        });
        expect(promptPayload({ ...prompt, force: false })).toEqual({
            text: "Commit it.",
        });
    });
});

describe("answerForm", () => {
    // A form of the question tool of OpenCode v2.4.5
    // (packages/core/src/tool/plugin/question.ts) with 2 questions.
    const form = {
        id: "frm_1",
        sessionID: "ses_1",
        title: "Questions",
        metadata: { kind: "question" },
        fields: [
            {
                key: "q0",
                type: "string",
                options: [{ value: "Commit" }, { value: "Reject" }],
            },
            {
                key: "q1",
                type: "multiselect",
                options: [{ value: "src" }, { value: "docs" }],
            },
        ],
    };

    it("replies with the answers in sequence over the forms, then with the first option", () => {
        const host = { answers: ["Reject", "docs", "Commit"] };
        const first = answerForm(form, host, 0);
        expect(first).toEqual({
            reply: { answer: { q0: "Reject", q1: ["docs"] } },
            used: 2,
        });
        expect(answerForm(form, host, first.used)).toEqual({
            reply: { answer: { q0: "Commit", q1: ["src"] } },
            used: 4,
        });
    });

    it("cancels the form with the error text, or with no host", () => {
        expect(
            answerForm(
                form,
                { answers: ["Commit"], hostError: "No human." },
                0,
            ),
        ).toEqual({ reply: { cancel: "No human." }, used: 0 });
        expect(answerForm(form, {}, 0)).toEqual({
            reply: { cancel: "No human answers questions in this run." },
            used: 0,
        });
    });
});
