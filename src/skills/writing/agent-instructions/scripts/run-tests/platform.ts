// The contract between the engine and a platform file in `../platforms/`,
// and the form of `run.json`.

import type { ErrorBody } from "./errors.ts";

export type Env = Record<string, string | undefined>;

// The Git state of the project copy: HEAD (null before the first commit)
// and the `git status --porcelain` lines.
export type GitState = { head: string | null; status: string[] };

export type Question = {
    via: "tool" | "turn";
    text: string;
    answer: string;
    git: GitState | null;
};

export type Status = "ended" | "timeout" | "failed";

// What a platform file reads from the output of one run.
export type RunResult = {
    status: Status;
    questions: Question[];
    // Each other text of the main agent to the user, except the last
    // message, in run sequence. The text of a subagent stays out.
    progress: string[];
    lastMessage: string;
    // True when the run loaded the edited Skill.
    loaded: boolean;
};

// The parser of a platform file gives a run result, or the error that stops
// all runs.
export type Parsed = RunResult | { error: ErrorBody };

// The content of `run.json`. `git` is the state at the end of the run, and
// null when the project copy is not a Git repository.
export type RunRecord = RunResult & { git: GitState | null; project: string };

export type Job = {
    prompt: string;
    // The answers to the question tool, in order.
    answers: string[];
    // The name of the edited Skill.
    skill: string;
    // True when the run stops at the first load of the Skill.
    stopAtLoad: boolean;
    // The project copy, with the edited Skill in the Skill path.
    project: string;
    // An empty folder for the files of the run, outside the project copy.
    output: string;
    model: string | undefined;
    effort: string | undefined;
    timeoutSeconds: number;
    env: Env;
    signal: AbortSignal;
};

export type Platform = {
    // The harness CLI that must be on the PATH.
    cli: string;
    // The Skill path in a project, for example `.claude/skills`.
    skills: string;
    // True when the first run can stop all runs, for example with a
    // permission refusal. The engine then starts the other runs only after
    // the first run.
    firstRunAlone?: boolean;
    // Throws an EngineError with the cause `login` when a run cannot log in.
    // Makes no model call.
    checkLogin(env: Env): void;
    // Throws an EngineError with the cause `case-file` when a run below the
    // folder `dir` can read Skills from outside the project copy.
    checkFolder?(dir: string): void;
    run(job: Job): Promise<Parsed>;
};
