// The general code of the runners: options, the job pool, timed process
// runs, Git, stream lines, and the result files. The functions without a Bun
// call work in vitest on Node.

import { writeFileSync } from "node:fs";
import { join } from "node:path";
import { parseArgs } from "node:util";
import type { SpawnOptions } from "bun";

const MAX_JOBS = 5;

type StringOptions = Record<string, { type: "string"; default?: string }>;

// Reads the string flags of a runner. `--help` prints the usage, and a bad or
// missing `--out` flag prints a usage error.
export function readOptions<const O extends StringOptions>(
    usage: string,
    options: O,
): {
    [K in keyof O]: O[K]["default"] extends string
        ? string
        : string | undefined;
} & { out: string } {
    let values: Record<string, string | boolean | undefined>;
    try {
        values = parseArgs({
            options: { ...options, help: { type: "boolean", short: "h" } },
        }).values;
    } catch (error) {
        usageError(usage, (error as Error).message);
    }
    if (values.help) {
        console.log(usage);
        process.exit(0);
    }
    if (typeof values.out !== "string") usageError(usage, "--out is required");
    return values as never;
}

// Prints a usage error and exits with code 2, as argparse did.
export function usageError(usage: string, message: string): never {
    console.error(`${usage}\nerror: ${message}`);
    process.exit(2);
}

export function integerOption(
    usage: string,
    name: string,
    value: string,
): number {
    if (!/^\d+$/.test(value)) {
        usageError(usage, `--${name} must be an integer, got '${value}'`);
    }
    return Number(value);
}

// More runs at the same time hit the operator's usage limit (MEMORY.md).
export function jobsOption(usage: string, value: string): number {
    const jobs = integerOption(usage, "jobs", value);
    if (jobs < 1 || jobs > MAX_JOBS) {
        usageError(usage, `--jobs must be 1 to ${MAX_JOBS}, got ${jobs}`);
    }
    return jobs;
}

// Runs task on each item, at most `jobs` at a time, and keeps the item order.
// After a failure it starts no new task, waits for the running ones, and throws.
export async function runPool<T, R>(
    items: T[],
    jobs: number,
    task: (item: T) => Promise<R>,
): Promise<R[]> {
    const results: R[] = [];
    let next = 0;
    let failure: { error: unknown } | undefined;
    async function worker() {
        while (!failure && next < items.length) {
            const index = next++;
            try {
                results[index] = await task(items[index] as T);
            } catch (error) {
                failure ??= { error };
            }
        }
    }
    await Promise.all(
        Array.from({ length: Math.min(jobs, items.length) }, worker),
    );
    if (failure) throw failure.error;
    return results;
}

// Runs cmd and kills it after timeoutSeconds. `exited` gives the exit code,
// whether the timeout killed the run, and the run time in seconds.
export function spawnTimed<
    const Out extends SpawnOptions.Readable,
    const Err extends SpawnOptions.Readable,
    const In extends SpawnOptions.Writable = "ignore",
>(
    cmd: string[],
    options: SpawnOptions.SpawnOptions<In, Out, Err>,
    timeoutSeconds: number,
) {
    const start = performance.now();
    const proc = Bun.spawn(cmd, options);
    let timedOut = false;
    const timer = setTimeout(() => {
        timedOut = true;
        proc.kill();
    }, timeoutSeconds * 1000);
    const exited = proc.exited.then((exitCode) => {
        clearTimeout(timer);
        const seconds = (performance.now() - start) / 1000;
        return { exitCode, timedOut, seconds };
    });
    return { proc, exited };
}

export async function git(cwd: string, args: string[]): Promise<string> {
    return await Bun.$`git ${args}`.cwd(cwd).quiet().text();
}

export function writeJson(path: string, value: unknown): void {
    writeFileSync(path, JSON.stringify(value, null, 2));
}

// Writes timing.json in runDir: the tokens and duration of a run, then extra.
export function writeTiming(
    runDir: string,
    tokens: number,
    seconds: number,
    extra: Record<string, unknown>,
): void {
    writeJson(join(runDir, "timing.json"), {
        total_tokens: tokens,
        duration_ms: Math.trunc(seconds * 1000),
        total_duration_seconds: Math.round(seconds * 10) / 10,
        ...extra,
    });
}

// Gives each line of a stream as soon as the line is complete.
export async function* lines(stream: ReadableStream<Uint8Array>) {
    let buffer = "";
    for await (const chunk of stream.pipeThrough(new TextDecoderStream())) {
        buffer += chunk;
        const parts = buffer.split("\n");
        buffer = parts.pop() ?? "";
        yield* parts;
    }
    if (buffer) yield buffer;
}

// Parses the JSON lines of a transcript and skips any other line.
export function parseJsonLines<T>(raw: string): T[] {
    return raw.split("\n").flatMap((line) => {
        try {
            return [JSON.parse(line) as T];
        } catch {
            return [];
        }
    });
}

export function resultText(content: unknown): string {
    if (Array.isArray(content)) {
        return content
            .filter((item) => typeof item === "object" && item !== null)
            .map((item: { text?: unknown }) => String(item.text ?? ""))
            .join("\n");
    }
    return String(content ?? "");
}

// A request is correct when its load rate is on the right side of 0.5.
export function loadVerdict(
    hits: boolean[],
    shouldTrigger: boolean,
): { load_rate: number; correct: boolean } {
    const rate = hits.filter(Boolean).length / hits.length;
    return {
        load_rate: rate,
        correct: shouldTrigger ? rate >= 0.5 : rate < 0.5,
    };
}
