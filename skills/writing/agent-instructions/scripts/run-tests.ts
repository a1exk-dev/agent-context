// The test engine of the agent-instructions Skill. It runs the temporary
// test cases of one edit on the harness of the session.
//
//   node run-tests.ts cases <folder> --platform claude
//       [--parallel-runs 5] [--run-time 300] [--model <m>] [--effort <e>]
//
// Exit code 0: all runs ended. Exit code 1: a run failed or stopped at the
// run time. Exit code 2: the engine did not run, and stdout holds one JSON
// object `error` with `cause`, `message`, and `fix`. Requires Node.js 22.18
// or later.

import { parseArgs } from "node:util";
import { claude } from "./platforms/claude.ts";
import { EngineError } from "./run-tests/errors.ts";
import type { Platform } from "./run-tests/platform.ts";
import { runCases } from "./run-tests/run-cases.ts";

const PLATFORMS: Record<string, Platform> = { claude };

const USAGE =
    "node run-tests.ts cases <folder> --platform claude [--parallel-runs 5] [--run-time 300] [--model <model>] [--effort <effort>]";

function usageError(message: string): EngineError {
    return new EngineError({
        cause: "usage",
        message,
        fix: `Give the command in this form: ${USAGE}`,
    });
}

function positive(name: string, value: string): number {
    if (!/^[1-9]\d*$/.test(value)) {
        throw usageError(
            `--${name} must be a positive integer, got '${value}'.`,
        );
    }
    return Number(value);
}

async function main(argv: string[]): Promise<number> {
    let parsed: ReturnType<typeof parseArgs>;
    try {
        parsed = parseArgs({
            args: argv,
            allowPositionals: true,
            options: {
                platform: { type: "string" },
                "parallel-runs": { type: "string", default: "5" },
                "run-time": { type: "string", default: "300" },
                model: { type: "string" },
                effort: { type: "string" },
            },
        });
    } catch (error) {
        throw usageError((error as Error).message);
    }
    const { positionals } = parsed;
    const values = parsed.values as Record<string, string | undefined>;
    const [command, folder, ...rest] = positionals;
    if (command !== "cases" || !folder || rest.length > 0) {
        throw usageError("Give the subcommand `cases` and one folder.");
    }
    if (values.platform === undefined) {
        throw usageError("Give the platform of the session with --platform.");
    }
    const platform = PLATFORMS[values.platform];
    if (!platform) {
        throw usageError(
            `--platform must be ${Object.keys(PLATFORMS).join(", ")}, got '${values.platform}'.`,
        );
    }
    const summary = await runCases({
        folder,
        platform,
        parallel: positive("parallel-runs", values["parallel-runs"] ?? ""),
        timeoutSeconds: positive("run-time", values["run-time"] ?? ""),
        model: values.model,
        effort: values.effort,
        env: process.env,
    });
    console.log(JSON.stringify(summary));
    return summary.cases.every((item) => item.status === "ended") ? 0 : 1;
}

if (import.meta.main) {
    try {
        process.exitCode = await main(process.argv.slice(2));
    } catch (error) {
        if (!(error instanceof EngineError)) throw error;
        console.log(JSON.stringify({ error: error.body }));
        process.exitCode = 2;
    }
}
