// The adapter of a harness: it checks the login, installs the Skill in the
// test project, starts one run, keeps its raw files, and gives the run
// record. The adapter of OpenCode 2 comes with its ticket.

import type { Env, Platform } from "./detect.ts";
import type { RunRecord } from "./run-record.ts";

export type RunRequest = {
    prompt: string;
    // The test project, the working folder of the run.
    work: string;
    // The name of the Skill under test. Its loads are `skill-load` steps.
    skill: string;
    // Forces the Skill under test, for a test that needs the Skill.
    force: boolean;
    // The environment of the test, for example a PATH with stub commands.
    // The adapter removes the markers of the other harnesses and sets the
    // temporary home.
    env: Env;
    // The model and the effort in the form of the harness. With the effort
    // `default`, the adapter passes no effort, so that the run uses the
    // default of the model.
    model: string;
    effort: string;
    timeoutSeconds: number;
    // The folder for the raw files of the run, or null to keep none.
    rawDir: string | null;
    // Stops the run early when it gives true for the record so far.
    stop?: (record: RunRecord) => boolean;
    // The answers of the question host, in sequence. The `codex` adapter
    // sends the next answer in the same session when a turn ends and answers
    // are left. The `claude` adapter does not use them yet.
    answers?: string[];
    // The prompts of the next turns, for a run with more than one turn. The
    // `codex` adapter sends each prompt in the same session when the turn
    // before ends and no answers are left. The `claude` adapter does not use
    // them yet.
    turns?: string[];
};

// The model and the effort of the main session in the form of its harness.
// A value that the adapter cannot read is null. A main session with no
// effort gives the effort `default`.
export type SessionValues = { model: string | null; effort: string | null };

export type Adapter = {
    platform: Platform;
    // Throws a message for the Operator when a run in a temporary home cannot
    // log in. The runner calls it before the first run.
    checkLogin(env: Env): Promise<void>;
    // Copies the Skill folder `source` into the Skill folder of the harness
    // in the test project `work`.
    installSkill(work: string, source: string): void;
    // Reads the main session from `env`. The runner calls it only when the
    // main session runs on the harness of this adapter.
    readSession(env: Env): SessionValues;
    run(request: RunRequest): Promise<RunRecord>;
};
