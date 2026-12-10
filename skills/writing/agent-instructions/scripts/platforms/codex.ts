// The Codex platform file: `codex exec --json` in a temporary home with its
// own CODEX_HOME.
//
// `codex exec` cannot answer `request_user_input`: the model asks in plain
// text, and the turn ends. So after each completed turn, while answers are
// left, the run logs the Git state of the project copy to
// `<output>/turns.jsonl` and sends the next answer with
// `codex exec resume`. The engine detects no question in the turn text.

import { spawnSync } from "node:child_process";
import {
    appendFileSync,
    copyFileSync,
    existsSync,
    mkdirSync,
    mkdtempSync,
    readFileSync,
    rmSync,
    writeFileSync,
} from "node:fs";
import { homedir, tmpdir } from "node:os";
import { join } from "node:path";
import { EngineError } from "../run-tests/errors.ts";
import type {
    Env,
    GitState,
    Job,
    Parsed,
    Platform,
    Question,
} from "../run-tests/platform.ts";
import { gitState, runTimed } from "../run-tests/process.ts";

// One `--json` event of `codex exec` (codex-rs/exec/src/exec_events.rs).
type CodexEvent = {
    type?: string;
    thread_id?: string;
    item?: { type?: string; text?: string; command?: string };
};

// One line of `turns.jsonl`: the Git state before one answer.
type Turn = { git: GitState | null };

function readLines<T>(text: string): T[] {
    return text.split("\n").flatMap((line) => {
        try {
            return [JSON.parse(line) as T];
        } catch {
            return [];
        }
    });
}

// True when an event is a shell command that reads the SKILL.md of the
// Skill `skill`. Codex has no Skill tool, so a run loads a Skill in this
// way.
function loads(event: CodexEvent, skill: string): boolean {
    const name = skill.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    return (
        event.item?.type === "command_execution" &&
        new RegExp(`(^|[^\\w-])${name}/SKILL\\.md`).test(
            event.item.command ?? "",
        )
    );
}

// The turns of the events: the last agent message of each turn, and
// whether the turn completed.
function turnsOf(events: CodexEvent[]) {
    const turns: { text: string; completed: boolean }[] = [];
    for (const event of events) {
        const turn = turns.at(-1);
        if (event.type === "turn.started") {
            turns.push({ text: "", completed: false });
        } else if (event.type === "turn.completed" && turn) {
            turn.completed = true;
        } else if (
            event.type === "item.completed" &&
            event.item?.type === "agent_message" &&
            turn
        ) {
            turn.text = event.item.text ?? "";
        }
    }
    return turns;
}

// The run result of the saved output of one run: the events of all turns,
// the log of the Git state before each answer, and whether the run stopped
// at the run time or at the first load of the Skill. `answers` are the
// answers of the case, and `skill` is the name of the edited Skill. Turn
// number n of the log gets answer number n.
export function parseCodex(
    output: {
        events: string;
        turns: string;
        timedOut: boolean;
        stopped?: boolean;
    },
    answers: string[],
    skill: string,
): Parsed {
    const events = readLines<CodexEvent>(output.events);
    const turns = turnsOf(events);
    const questions: Question[] = readLines<Turn>(output.turns).map(
        (turn, index) => ({
            via: "turn",
            text: turns[index]?.text ?? "",
            answer: answers[index] ?? "",
            git: turn.git,
        }),
    );
    const status = output.timedOut
        ? "timeout"
        : output.stopped || turns.at(-1)?.completed
          ? "ended"
          : "failed";
    return {
        status,
        questions,
        lastMessage: turns.findLast((turn) => turn.text)?.text ?? "",
        loaded: events.some((event) => loads(event, skill)),
    };
}

const codexHome = (env: Env) => env.CODEX_HOME || join(homedir(), ".codex");

// The environment of a run: the temporary home `home` with its CODEX_HOME,
// so that no user-level Skill or configuration reaches the run. It drops
// the markers of the other harnesses and each CODEX_* variable of the
// session, except CODEX_API_KEY.
function runEnv(env: Env, home: string): Env {
    const result: Env = {};
    for (const [name, value] of Object.entries(env)) {
        const session = name.startsWith("CODEX_") && name !== "CODEX_API_KEY";
        const marker = name === "CLAUDECODE" || name === "OPENCODE";
        if (!session && !marker) result[name] = value;
    }
    return {
        ...result,
        HOME: home,
        CODEX_HOME: join(home, ".codex"),
        XDG_CONFIG_HOME: join(home, ".config"),
        XDG_DATA_HOME: join(home, ".local", "share"),
        XDG_STATE_HOME: join(home, ".local", "state"),
        XDG_CACHE_HOME: join(home, ".cache"),
    };
}

// A new temporary home with a copy of the login file of the session.
function makeHome(env: Env): string {
    const home = mkdtempSync(join(tmpdir(), "codex-home-"));
    mkdirSync(join(home, ".codex"));
    const auth = join(codexHome(env), "auth.json");
    if (existsSync(auth)) copyFileSync(auth, join(home, ".codex", "auth.json"));
    return home;
}

const LOGIN_ERROR = {
    cause: "login" as const,
    message:
        "Codex cannot log in with the copy of the session login in a temporary CODEX_HOME. A login in the keyring does not copy.",
    fix: 'The engine copies only $CODEX_HOME/auth.json, else ~/.codex/auth.json. A login in CODEX_API_KEY also works. The Operator can set cli_auth_credentials_store = "file" in ~/.codex/config.toml and log in again. Else finish the edit with the reader test only.',
};

function checkLogin(env: Env): void {
    if (env.CODEX_API_KEY) return;
    if (!existsSync(join(codexHome(env), "auth.json"))) {
        throw new EngineError(LOGIN_ERROR);
    }
    const home = makeHome(env);
    try {
        const status = spawnSync("codex", ["login", "status"], {
            cwd: home,
            env: runEnv(env, home),
            stdio: "ignore",
        });
        if (status.status !== 0) throw new EngineError(LOGIN_ERROR);
    } finally {
        rmSync(home, { recursive: true, force: true });
    }
}

// The command of one turn: the first turn, or with `thread` a resume of
// that thread with an answer. The sandbox flag must come before `resume`.
function command(job: Job, prompt: string, thread?: string): string[] {
    const args = ["exec", "--json", "--skip-git-repo-check"];
    args.push(
        ...(thread
            ? ["-s", "danger-full-access"]
            : ["--dangerously-bypass-approvals-and-sandbox"]),
    );
    if (job.model) args.push("-m", job.model);
    if (job.effort) args.push("-c", `model_reasoning_effort=${job.effort}`);
    if (thread) args.push("resume", thread);
    args.push(prompt);
    return args;
}

async function run(job: Job): Promise<Parsed> {
    const home = makeHome(job.env);
    const log = join(job.output, "turns.jsonl");
    const deadline = Date.now() + job.timeoutSeconds * 1000;
    let events = "";
    let stderr = "";
    let timedOut = false;
    let stopped = false;
    try {
        let args = command(job, job.prompt);
        for (const answer of [...job.answers, undefined]) {
            const ran = await runTimed("codex", args, {
                cwd: job.project,
                env: runEnv(job.env, home),
                timeoutSeconds: Math.max((deadline - Date.now()) / 1000, 1),
                signal: job.signal,
                stopAt: job.stopAtLoad
                    ? (line) =>
                          readLines<CodexEvent>(line).some((event) =>
                              loads(event, job.skill),
                          )
                    : undefined,
            });
            events += ran.stdout;
            stderr += ran.stderr;
            ({ timedOut, stopped } = ran);
            const parsed = readLines<CodexEvent>(events);
            const thread = parsed.find(
                (event) => event.type === "thread.started",
            )?.thread_id;
            if (answer === undefined || timedOut || stopped || !thread) break;
            if (!turnsOf(parsed).at(-1)?.completed) break;
            appendFileSync(
                log,
                `${JSON.stringify({ git: gitState(job.project) })}\n`,
            );
            args = command(job, answer, thread);
        }
    } finally {
        rmSync(home, { recursive: true, force: true });
    }
    writeFileSync(join(job.output, "events.jsonl"), events);
    writeFileSync(join(job.output, "stderr.txt"), stderr);
    const turns = existsSync(log) ? readFileSync(log, "utf8") : "";
    return parseCodex(
        { events, turns, timedOut, stopped },
        job.answers,
        job.skill,
    );
}

export const codex: Platform = {
    cli: "codex",
    skills: join(".agents", "skills"),
    checkLogin,
    run,
};
