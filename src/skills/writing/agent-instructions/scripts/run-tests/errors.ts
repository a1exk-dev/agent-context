// The stop of the engine before or during the runs: exit code 2 with one
// JSON object `error` on stdout.

export type Cause = "usage" | "case-file" | "no-cli" | "login" | "permissions";

export type ErrorBody = { cause: Cause; message: string; fix: string };

export class EngineError extends Error {
    body: ErrorBody;

    constructor(body: ErrorBody) {
        super(body.message);
        this.body = body;
    }
}
