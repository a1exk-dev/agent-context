// The adapter of a harness: it checks the login, installs the Skill in the
// test project, starts one run, keeps its raw files, and gives the run
// record. The adapters of Codex and OpenCode 2 come with their tickets.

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
    model: string;
    timeoutSeconds: number;
    // The folder for the raw files of the run, or null to keep none.
    rawDir: string | null;
    // Stops the run early when it gives true for the record so far.
    stop?: (record: RunRecord) => boolean;
};

export type Adapter = {
    platform: Platform;
    // Throws a message for the Operator when a run in a temporary home cannot
    // log in. The runner calls it before the first run.
    checkLogin(env: Env): Promise<void>;
    // Copies the Skill folder `source` into the Skill folder of the harness
    // in the test project `work`.
    installSkill(work: string, source: string): void;
    run(request: RunRequest): Promise<RunRecord>;
};
