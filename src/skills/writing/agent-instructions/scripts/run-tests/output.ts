// The parts that the parsers of the platform files share: the read of the
// saved output of a run, and the status of a run.

import { existsSync, readFileSync } from "node:fs";
import type { Status } from "./platform.ts";

// The text of the file `path`, or "" when the file is not there.
export function readOrEmpty(path: string): string {
    return existsSync(path) ? readFileSync(path, "utf8") : "";
}

// The JSON value of each line of `text`. A line that is not JSON gives no
// value.
export function readJsonLines<T>(text: string): T[] {
    return text.split("\n").flatMap((line) => {
        try {
            return [JSON.parse(line) as T];
        } catch {
            return [];
        }
    });
}

// The status of a run that stopped at the run time (`timedOut`), at the
// first load of the Skill (`stopped`), or with a result of the harness that
// tells if the run ended (`ended`).
export function statusOf(output: {
    timedOut: boolean;
    stopped?: boolean;
    ended: boolean;
}): Status {
    if (output.timedOut) return "timeout";
    return output.stopped || output.ended ? "ended" : "failed";
}
