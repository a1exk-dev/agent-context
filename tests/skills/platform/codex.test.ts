// The Codex parser and the reader of the main session.
//
// SYNTHETIC FIXTURES: each file in fixtures/codex/ is synthetic. The test
// container has no Codex install and no Codex login, so no real `codex exec`
// run made these files. They follow the Codex source schema of openai/codex
// at ba6b138: `codex-rs/exec/src/exec_events.rs` for the `--json` events, and
// `codex-rs/history/src/rollout_payload.rs` with
// `codex-rs/protocol/src/protocol.rs` for the rollout files. Line 1 of each
// fixture says that it is synthetic. Replace them with real runs when a real
// install is available.
// cspell:ignore xhigh

import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import {
    codexCommand,
    codexPromptCommand,
    codexRecord,
    codexResumeCommand,
    codexTurnCommand,
    parseCodexEvents,
    readCodexSession,
    runEnv,
    turnRolloutFiles,
} from "./codex.ts";
import { renderTranscript, type Step, toolSteps } from "./run-record.ts";

const FIXTURES = join(import.meta.dirname, "fixtures/codex");
const MAIN = "019ae5f2-7c3a-7d41-9b8e-3f2a1c0d4e5f";
const CHILD = "019ae5f3-1b2c-7e4d-8f5a-6b7c8d9e0f1a";
const GRANDCHILD = "019ae5f3-9999-7e4d-8f5a-000000000002";

function lines(path: string): string[] {
    return readFileSync(join(FIXTURES, path), "utf8").split("\n");
}

function rollouts(dir: string): string[][] {
    const folder = join(FIXTURES, dir);
    return readdirSync(folder).map((name) => lines(join(dir, name)));
}

const kinds = (steps: Step[]) => steps.map((step) => step.kind);
const rawNames = (steps: Step[]) =>
    steps.flatMap((step) => (step.kind === "text" ? [] : [step.rawName]));
const forced = { skill: "git-commit", forced: true };
const unforced = { skill: "git-commit", forced: false };

describe("parseCodexEvents (synthetic fixtures)", () => {
    // Lines 5 and 6 start and end the spawn_agent call, and line 7 ends its
    // wait call with the report of the child thread. Line 8 starts a shell
    // call, and line 9 ends it. Each call starts after a result, so each
    // call has its own message.
    it("gives the message, the start, and the end of each tool step", () => {
        const record = parseCodexEvents(
            lines("forced-subagent/events.jsonl"),
            forced,
        );
        const [spawn, wait, shell] = toolSteps(record.steps).slice(1);
        expect(spawn).toMatchObject({ rawName: "spawn_agent", at: 5, end: 7 });
        expect(wait).toMatchObject({ rawName: "wait", at: 7, end: 7 });
        expect(shell).toMatchObject({ at: 8, end: 9 });
        const messages = toolSteps(record.steps)
            .slice(1)
            .map((step) => step.message);
        expect(new Set(messages).size).toBe(messages.length);
    });

    it("records a forced Skill, the steps, the tokens, and the last message", () => {
        const record = parseCodexEvents(
            lines("forced-subagent/events.jsonl"),
            forced,
        );
        expect(record.platform).toBe("codex");
        expect(kinds(record.steps)).toEqual([
            "skill-load",
            "text",
            "subagent",
            "other",
            "shell",
            "edit",
            "shell",
            "shell",
            "text",
        ]);
        expect(rawNames(record.steps)).toEqual([
            "$git-commit",
            "spawn_agent",
            "wait",
            "command_execution",
            "file_change",
            "command_execution",
            "command_execution",
        ]);
        expect(record.tokens).toEqual({
            input: 8018,
            output: 1312,
            cacheRead: 40192,
            cacheWrite: 0,
        });
        expect(record.outcome).toBe("completed");
        expect(record.lastMessage).toBe(
            "I committed the change to `src/strings.ts`: 1a2b3c4 feat: add capitalize.",
        );
    });

    // The `turn.completed` event gives only tokens, and the rollout files
    // have no cost field either.
    it("gives no cost, because the Codex events have no cost field", () => {
        const record = parseCodexEvents(
            lines("forced-subagent/events.jsonl"),
            forced,
        );
        expect(record.costUsd).toBeNull();
    });

    it("gives the shell command without its shell, its output, and the error flag", () => {
        const record = parseCodexEvents(
            lines("forced-subagent/events.jsonl"),
            forced,
        );
        const shells = toolSteps(record.steps).filter(
            (step) => step.kind === "shell",
        );
        expect(shells.map((step) => step.input.command)).toEqual([
            "git status --porcelain",
            "git add src/strings.ts && git commit -q -m 'feat: add capitalize'",
            "git push",
        ]);
        expect(shells.map((step) => step.error)).toEqual([false, false, true]);
        expect(shells[0]?.output).toBe(" M src/strings.ts\n");
    });

    it("counts a read of SKILL.md as skill-load only for the Skill under test", () => {
        const record = parseCodexEvents(lines("load-read.jsonl"), unforced);
        expect(kinds(record.steps)).toEqual(["shell", "shell", "skill-load"]);
        expect(record.steps[2]).toMatchObject({
            rawName: "command_execution",
            input: { command: "cat .agents/skills/git-commit/SKILL.md" },
        });
    });

    it("gives the steps so far and the error outcome of a turn that did not end", () => {
        const record = parseCodexEvents(lines("load-read.jsonl"), unforced);
        expect(record.steps).toHaveLength(3);
        expect(record.outcome).toBe("error");
        expect(record.lastMessage).toBe("");
    });

    it("gives the limit outcome for a run that hit the usage limit", () => {
        const record = parseCodexEvents(lines("limit.jsonl"), unforced);
        expect(record.outcome).toBe("limit");
    });

    it("keeps the steps of each turn of a resumed thread", () => {
        const record = parseCodexEvents(lines("answer-resume.jsonl"), unforced);
        expect(kinds(record.steps)).toEqual(["shell", "text", "shell", "text"]);
        const ids = record.steps.flatMap((step) =>
            step.kind === "text" ? [] : [step.id],
        );
        expect(new Set(ids).size).toBe(2);
        expect(record.lastMessage).toBe(
            "I committed 1a2b3c4 feat: add capitalize.",
        );
        expect(record.tokens.input).toBe(8000);
        expect(record.outcome).toBe("completed");
    });
});

describe("codexRecord (synthetic fixtures)", () => {
    const record = codexRecord(
        lines("forced-subagent/events.jsonl"),
        rollouts("forced-subagent/rollouts"),
        forced,
    );

    it("reads the model and the effort of the run from its rollout file", () => {
        expect(record.model).toBe("gpt-6.2-sol");
        expect(record.effort).toBe("high");
    });

    it("makes a subagent record for each child thread of the run", () => {
        expect(record.subagents.map((subagent) => subagent.id)).toEqual([
            "item_2",
            GRANDCHILD,
        ]);
        const [child, grandchild] = record.subagents;
        expect(child).toMatchObject({
            description: "Ada",
            model: "gpt-6.2-sol-mini",
            effort: "medium",
            lastMessage: "src/strings.ts exports slugify.",
        });
        expect(kinds(child?.steps ?? [])).toEqual([
            "shell",
            "edit",
            "subagent",
            "text",
        ]);
        expect(child?.steps[0]).toMatchObject({
            rawName: "exec_command",
            input: { command: "sed -n '1,80p' src/strings.ts" },
            output: "Process exited with code 0\nOutput:\nexport function slugify(text: string): string {\n",
        });
        expect(grandchild).toMatchObject({
            description: "Grace",
            model: "gpt-6.2-sol-mini",
            effort: "default",
            lastMessage: "12 lines.",
        });
        expect(grandchild?.steps[0]).toMatchObject({
            output: "12 src/strings.ts",
        });
    });

    it("gives a transcript with the subagent steps after the subagent call", () => {
        const text = renderTranscript(record);
        expect(text).toContain("TOOL CALL subagent spawn_agent (id item_2):");
        expect(text).toContain(
            "[subagent Ada] TOOL CALL shell exec_command (id call_A1):",
        );
        expect(text.indexOf("[subagent Ada]")).toBeLessThan(
            text.indexOf("TOOL CALL other wait"),
        );
    });

    it("gives no model and the effort unknown without the rollout file of the run", () => {
        const none = codexRecord(
            lines("forced-subagent/events.jsonl"),
            [],
            forced,
        );
        expect(none.model).toBeNull();
        expect(none.effort).toBe("unknown");
        expect(none.subagents).toEqual([]);
    });
});

describe("the record of a one-prompt call (synthetic fixtures)", () => {
    // A grader on a different model than the graded run gives a model
    // warning, so the record must give the model of the call.
    it("gives the model of the grader from its rollout file, the reply, and no tool step", () => {
        const record = codexRecord(
            lines("one-prompt/events.jsonl"),
            rollouts("one-prompt/rollouts"),
            { skill: "", forced: false },
        );
        expect(record.model).toBe("gpt-6.2-sol-mini");
        expect(record.effort).toBe("high");
        expect(toolSteps(record.steps)).toEqual([]);
        expect(JSON.parse(record.lastMessage).statements[0].id).toBe("V6");
        expect(record.outcome).toBe("completed");
    });
});

describe("turnRolloutFiles (synthetic fixtures)", () => {
    const names = readdirSync(join(FIXTURES, "forced-subagent/rollouts"));
    const main = names.filter((name) => name.includes(MAIN));

    it("keeps each rollout file in the first turn of a session", () => {
        expect(turnRolloutFiles(names, [], MAIN)).toEqual(names);
    });

    // The first turn made the child threads. The second turn resumes the main
    // thread, so that its rollout file has the lines of both turns.
    it("keeps only the main thread and the new files in a later turn", () => {
        const later = turnRolloutFiles(names, names, MAIN);
        expect(later).toEqual(main);
        const record = codexRecord(
            lines("answer-resume.jsonl"),
            later.map((name) => lines(join("forced-subagent/rollouts", name))),
            unforced,
        );
        expect(record.model).toBe("gpt-6.2-sol");
        expect(record.subagents).toEqual([]);
        expect(turnRolloutFiles(names, main, MAIN)).toEqual(names);
    });
});

describe("readCodexSession (synthetic fixtures)", () => {
    const env = (id: string | undefined) => ({
        CODEX_THREAD_ID: id,
        CODEX_HOME: join(FIXTURES, "session"),
    });

    it("reads the model and the effort of the last turn_context line", () => {
        expect(
            readCodexSession(env("019ae600-0000-7000-8000-000000000001")),
        ).toEqual({ model: "gpt-6.2-sol-pro", effort: "xhigh" });
    });

    it("gives the effort default for a turn_context without effort", () => {
        expect(
            readCodexSession(env("019ae600-0000-7000-8000-000000000002")),
        ).toEqual({ model: "gpt-6.2-sol", effort: "default" });
    });

    it("gives no value for a turn_context that does not parse", () => {
        const none = { model: null, effort: null };
        expect(
            readCodexSession(env("019ae600-0000-7000-8000-000000000003")),
        ).toEqual(none);
        expect(
            readCodexSession(env("019ae600-0000-7000-8000-000000000004")),
        ).toEqual(none);
    });

    it("gives no value with no rollout file of the thread or no thread", () => {
        const none = { model: null, effort: null };
        expect(readCodexSession(env("019ae600-ffff"))).toEqual(none);
        expect(readCodexSession(env(undefined))).toEqual(none);
        expect(
            readCodexSession({
                CODEX_THREAD_ID: "019ae600-0000-7000-8000-000000000001",
                CODEX_HOME: join(FIXTURES, "missing"),
            }),
        ).toEqual(none);
    });
});

describe("codexCommand", () => {
    const request = {
        prompt: "Commit the change.",
        work: "/tmp/w/project",
        skill: "git-commit",
        force: true,
        model: "gpt-6.2-sol",
        effort: "high",
    };

    it("starts the run with --json, full permission, and the Skill link", () => {
        expect(codexCommand(request)).toEqual([
            "codex",
            "exec",
            "--json",
            "--dangerously-bypass-approvals-and-sandbox",
            "--skip-git-repo-check",
            "-m",
            "gpt-6.2-sol",
            "-c",
            "model_reasoning_effort=high",
            "[$git-commit](/tmp/w/project/.agents/skills/git-commit/SKILL.md) Commit the change.",
        ]);
    });

    it("passes no effort for the effort default and no link without force", () => {
        const cmd = codexCommand({
            ...request,
            force: false,
            effort: "default",
        });
        expect(cmd).not.toContain("-c");
        expect(cmd.at(-1)).toBe("Commit the change.");
    });

    it("turns off the subagent tools for a run with no subagents", () => {
        const cmd = codexCommand({ ...request, noSubagents: true });
        expect(cmd.slice(-3, -1)).toEqual(["-c", "features.multi_agent=false"]);
        expect(codexCommand(request)).not.toContain(
            "features.multi_agent=false",
        );
    });

    it("resumes the thread with the sandbox flag before resume", () => {
        expect(codexResumeCommand(request, MAIN, "Commit")).toEqual([
            "codex",
            "exec",
            "--json",
            "-s",
            "danger-full-access",
            "--skip-git-repo-check",
            "-m",
            "gpt-6.2-sol",
            "-c",
            "model_reasoning_effort=high",
            "resume",
            MAIN,
            "Commit",
        ]);
    });

    it("starts the first turn of a session, and resumes the thread later with the Skill link", () => {
        expect(codexTurnCommand(request, null)).toEqual(codexCommand(request));
        const later = codexTurnCommand(request, MAIN);
        expect(later.slice(-3)).toEqual([
            "resume",
            MAIN,
            "[$git-commit](/tmp/w/project/.agents/skills/git-commit/SKILL.md) Commit the change.",
        ]);
        expect(
            codexTurnCommand({ ...request, force: false }, MAIN).at(-1),
        ).toBe("Commit the change.");
    });
});

describe("codexPromptCommand", () => {
    // The one-prompt call of a grader or a Confirmer. Codex has no flag that
    // turns off all tools, so the command turns off each tool that can read
    // or change a file or start a subagent, and gives a read-only sandbox.
    it("gives one turn with no tools, the model, the effort, and the prompt on stdin", () => {
        expect(
            codexPromptCommand({ model: "gpt-6.2-sol", effort: "high" }),
        ).toEqual([
            "codex",
            "exec",
            "--json",
            "-s",
            "read-only",
            "--skip-git-repo-check",
            "-c",
            "features.shell_tool=false",
            "-c",
            "features.view_image=false",
            "-c",
            'web_search="disabled"',
            "-m",
            "gpt-6.2-sol",
            "-c",
            "model_reasoning_effort=high",
            "-c",
            "features.multi_agent=false",
            "-",
        ]);
    });

    it("passes no effort for the effort default", () => {
        const cmd = codexPromptCommand({
            model: "gpt-6.2-sol",
            effort: "default",
        });
        expect(cmd.join(" ")).not.toContain("model_reasoning_effort");
    });
});

describe("runEnv", () => {
    const home = "/tmp/codex-home-x";

    it("drops the session variables and the other markers, and sets the homes", () => {
        expect(
            runEnv(
                {
                    PATH: "/usr/bin",
                    CODEX_THREAD_ID: CHILD,
                    CODEX_HOME: "/root/.codex",
                    CODEX_MANAGED_BY_NPM: "1",
                    CODEX_API_KEY: "sk-x",
                    OPENAI_BASE_URL: "https://api.openai.com/v1",
                    CLAUDECODE: "1",
                    OPENCODE: "1",
                },
                home,
            ),
        ).toEqual({
            PATH: "/usr/bin",
            CODEX_API_KEY: "sk-x",
            OPENAI_BASE_URL: "https://api.openai.com/v1",
            HOME: home,
            CODEX_HOME: `${home}/.codex`,
            XDG_CONFIG_HOME: `${home}/.config`,
            XDG_DATA_HOME: `${home}/.local/share`,
            XDG_STATE_HOME: `${home}/.local/state`,
            XDG_CACHE_HOME: `${home}/.cache`,
        });
    });
});
