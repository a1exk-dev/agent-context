// The adapter of a harness: it checks the login, installs the Skill in the
// test project, starts one run, keeps its raw files, and gives the run
// record.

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
    // Denies the subagent tool, for a test of a harness with no subagents.
    noSubagents?: boolean;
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
    // The question host of the run. With `answers`, the host answers the
    // questions of the run in sequence, and then with the first option of
    // each question. With `hostError`, the host refuses each question with
    // this error, as a harness with no human does. With neither, the run has
    // no question host. `codex exec` cannot ask with a tool: the Codex
    // adapter sends the next answer in the same session when a turn ends and
    // answers are left, and does not read `hostError`.
    answers?: string[];
    hostError?: string;
};

// A one-prompt call: one turn with no tools in a new empty folder, for
// example a grader or a Confirmer. The prompt holds each input file.
export type PromptRequest = {
    prompt: string;
    env: Env;
    // The model and the effort in the form of the harness, as in RunRequest.
    model: string;
    effort: string;
    timeoutSeconds: number;
    // The folder for the raw files of the call, for example the stream.
    rawDir: string;
};

// A session of more than one turn, for example a wtf test. Each run of the
// session continues the conversation of the earlier runs, in the same
// temporary home. Each run gives the run record of its own turn only.
export type Session = {
    run(request: RunRequest): Promise<RunRecord>;
    // Ends the session and deletes its temporary home.
    close(): Promise<void>;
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
    // Starts one run in a session of one turn.
    run(request: RunRequest): Promise<RunRecord>;
    // Starts a session of more than one turn.
    session(): Session;
    // Starts one one-prompt call. The run record gives the reply in
    // `lastMessage`, the actual model, and the cost. An adapter with no
    // one-prompt call yet gives no grader.
    onePrompt?(request: PromptRequest): Promise<RunRecord>;
};
