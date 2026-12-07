// The Claude Code loops of the test sets that do not use the adapters yet:
// common-changelog, human-communication, and wtf, and the parsers of raw
// Claude Code stream-json lines that these test sets and semver read. Their
// tickets move them to loops.ts and the run record and delete this file. New
// code uses loops.ts.

import { readFileSync, rmSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { claude, parseClaude } from "./claude.ts";
import {
    integerOption,
    jobsOption,
    lines,
    parseJsonLines,
    readOptions,
    resultText,
    runPool,
    spawnTimed,
    usageError,
    writeJson,
    writeTiming,
} from "./lib.ts";
import { type LoadRequest, type LoadRun, loadResults } from "./loops.ts";
import { hitUsageLimit } from "./run-record.ts";
import {
    actualValues,
    requestedValues,
    type ValueFlags,
    type Values,
    valueWarnings,
} from "./values.ts";

export {
    type LoadRequest,
    type LoadRun,
    loadResults,
    readEvalsIn,
} from "./loops.ts";

type Input = Record<string, unknown>;
type Block = {
    type?: string;
    text?: string;
    id?: string;
    name?: string;
    input?: Input;
    tool_use_id?: string;
    is_error?: boolean;
    content?: unknown;
};
// One line of a Claude Code stream-json transcript.
export type ClaudeEvent = {
    type?: string;
    subtype?: string;
    tool_use_id?: string;
    status?: string;
    parent_tool_use_id?: string | null;
    message?: { id?: string; content?: Block[] | string };
    result?: string;
    usage?: Record<string, number>;
    total_cost_usd?: number;
};

export type ToolCall = { name: string; input: Input };

// The tool calls in one Claude Code stream-json event.
export function toolCalls(event: ClaudeEvent): ToolCall[] {
    if (event.type !== "assistant") return [];
    const content = event.message?.content;
    return (Array.isArray(content) ? content : [])
        .filter((block) => block.type === "tool_use")
        .map((block) => ({ name: block.name ?? "", input: block.input ?? {} }));
}

// Turns Claude Code stream-json events into a readable transcript.
export function renderTranscript(events: ClaudeEvent[]): string {
    const lines: string[] = [];
    const names = new Map<string, string>();
    for (const event of events) {
        const parent = event.parent_tool_use_id;
        const who = parent ? `[subagent ${names.get(parent) ?? parent}] ` : "";
        const content = event.message?.content;
        const blocks = Array.isArray(content) ? content : [];
        if (event.type === "assistant") {
            for (const block of blocks) {
                if (block.type === "text" && block.text?.trim()) {
                    lines.push(`${who}TEXT:\n${block.text.trim()}\n`);
                } else if (block.type === "tool_use") {
                    const input = block.input ?? {};
                    if (block.name === "Agent" || block.name === "Task") {
                        names.set(
                            block.id ?? "",
                            String(input.description ?? block.id),
                        );
                    }
                    const body = JSON.stringify(input, null, 1);
                    lines.push(
                        `${who}TOOL CALL ${block.name} (id ${block.id}):\n${body.slice(0, 6000)}\n`,
                    );
                }
            }
        } else if (event.type === "user") {
            for (const block of blocks) {
                if (block.type !== "tool_result") continue;
                lines.push(
                    `${who}TOOL RESULT (for ${block.tool_use_id}):\n${resultText(block.content).slice(0, 4000)}\n`,
                );
            }
        } else if (event.type === "result") {
            lines.push(`FINAL RESULT:\n${event.result ?? ""}\n`);
        }
    }
    return lines.join("\n");
}

// Claude Code refuses to start inside another Claude Code session.
// cspell:ignore CLAUDECODE
export function claudeEnv(): Record<string, string | undefined> {
    const { CLAUDECODE: _, ...env } = process.env;
    return env;
}

export type LoadOptions = Values & { timeout: number };

// The requested model and effort of the runs, which run on Claude Code. A
// missing value stops the runner with a message that names the flag.
export function legacyValues(usage: string, flags: ValueFlags): Values {
    try {
        return requestedValues("claude", flags, process.env, claude);
    } catch (error) {
        usageError(usage, (error as Error).message);
    }
}

// The model and effort flags of `claude`. With the effort `default`, the
// run uses the default of the model.
const valueArgs = (values: Values) => [
    "--model",
    values.model,
    ...(values.effort === "default" ? [] : ["--effort", values.effort]),
];
type Decide = (calls: ToolCall[], events: ClaudeEvent[]) => boolean | null;

// Reads the stream-json lines of a run until `decide` gives a decision. Only
// the calls of the main agent count. `decide` also gets each event so far, for
// a decision that reads text blocks. A run that ends with no decision is no
// load. `hit` is null when the stream stops before its result.
export async function loadOutcome(
    stream: AsyncIterable<string>,
    decide: Decide,
): Promise<{ hit: boolean | null; limit: boolean; calls: ToolCall[] }> {
    const calls: ToolCall[] = [];
    const events: ClaudeEvent[] = [];
    let hit: boolean | null = null;
    let limit = false;
    for await (const line of stream) {
        let event: ClaudeEvent;
        try {
            event = JSON.parse(line);
        } catch {
            continue;
        }
        limit ||= hitUsageLimit(line);
        events.push(event);
        if (!event.parent_tool_use_id) calls.push(...toolCalls(event));
        hit = decide(calls, events);
        if (hit === null && event.type === "result") hit = false;
        if (hit !== null) break;
    }
    return { hit, limit, calls };
}

// The tool name, and for a shell command its first words.
export function summarize(call: ToolCall): string {
    const command = String(call.input.command ?? "");
    return command ? `${call.name}: ${command.slice(0, 60)}` : call.name;
}

// Runs one load-test request with `claude -p` in the test repository `work`,
// then deletes the temporary folder of `work`.
export async function loadRun(
    query: string,
    work: string,
    env: Record<string, string | undefined>,
    options: LoadOptions,
    decide: Decide,
): Promise<LoadRun> {
    const cmd = [
        "claude",
        "-p",
        query,
        "--output-format",
        "stream-json",
        "--verbose",
        "--setting-sources",
        "project,local",
        "--permission-mode",
        "bypassPermissions",
        ...valueArgs(options),
    ];
    const { proc, exited } = spawnTimed(
        cmd,
        { cwd: work, env, stdout: "pipe", stderr: "ignore" },
        options.timeout,
    );
    let seconds = 0;
    let outcome: Awaited<ReturnType<typeof loadOutcome>>;
    try {
        outcome = await loadOutcome(lines(proc.stdout), decide);
    } finally {
        proc.kill();
        ({ seconds } = await exited);
        rmSync(dirname(work), { recursive: true, force: true });
    }
    const { hit, limit, calls } = outcome;
    if (limit) throw new Error(`usage limit hit for: ${query}`);
    if (hit === null) {
        throw new Error(
            `incomplete load-test run after ${seconds.toFixed(0)}s: ${query}`,
        );
    }
    return { hit, calls: calls.map(summarize) };
}

// The command line of a load-test runner: reads the flags, runs each request
// of `<dir>/load-requests.json` `--runs` times, and writes the result file.
export async function loadTestMain<R extends LoadRequest>(
    usage: string,
    dir: string,
    runOnce: (request: R, options: LoadOptions) => Promise<LoadRun>,
): Promise<void> {
    const values = readOptions(usage, {
        out: { type: "string" },
        ids: { type: "string", default: "" },
        runs: { type: "string", default: "3" },
        jobs: { type: "string", default: "5" },
        model: { type: "string" },
        effort: { type: "string" },
        timeout: { type: "string", default: "300" },
    });
    const jobs = jobsOption(usage, values.jobs);
    const runs = integerOption(usage, "runs", values.runs);
    const options: LoadOptions = {
        ...legacyValues(usage, values),
        timeout: integerOption(usage, "timeout", values.timeout),
    };
    // --ids selects requests by their position in load-requests.json, from 1.
    const wanted = values.ids.split(",").filter(Boolean).map(Number);
    const requests = (
        JSON.parse(readFileSync(join(dir, "load-requests.json"), "utf8")) as R[]
    ).filter((_, i) => wanted.length === 0 || wanted.includes(i + 1));
    const outcomes = await runPool(
        requests.flatMap((request) => Array(runs).fill(request) as R[]),
        jobs,
        (request) => runOnce(request, options),
    );
    const { summary, results } = loadResults(requests, outcomes, runs);
    writeJson(values.out, {
        requested: { model: options.model, effort: options.effort },
        summary,
        results,
    });
    console.log(`${summary.correct}/${summary.total} correct`);
    for (const result of results) {
        const mark = result.correct ? "ok  " : "FAIL";
        console.log(
            `${mark} rate=${result.load_rate.toFixed(2)} expect=${result.should_trigger}: ${result.query.slice(0, 80)}`,
        );
    }
}

// The tool calls of the main agent in the events of a run.
export function mainCalls(events: ClaudeEvent[]): ToolCall[] {
    return events
        .filter((event) => !event.parent_tool_use_id)
        .flatMap(toolCalls);
}

// The input, output, and cache tokens of the usage of a result event.
export function tokenCount(usage: Record<string, number> | undefined): number {
    return [
        "input_tokens",
        "output_tokens",
        "cache_read_input_tokens",
        "cache_creation_input_tokens",
    ].reduce((sum, key) => sum + (usage?.[key] ?? 0), 0);
}

export type OutputOptions = Values & { out: string; timeout: number };

// Runs one output test with `claude -p` in the test repository `work`. It
// writes the transcript, the stderr text, and `report.md` of the run.
// `extraArgs` are more `claude` flags, for example of a question host.
export async function outputRun(
    prompt: string,
    forceSkill: string | null,
    work: string,
    env: Record<string, string | undefined>,
    options: OutputOptions,
    runDir: string,
    extraArgs: string[] = [],
) {
    const cmd = [
        "claude",
        "-p",
        prompt,
        "--output-format",
        "stream-json",
        "--verbose",
        "--setting-sources",
        "project,local",
        "--permission-mode",
        "bypassPermissions",
        ...valueArgs(options),
    ];
    if (forceSkill) cmd.push("--append-system-prompt", forceSkill);
    cmd.push(...extraArgs);
    const { proc, exited } = spawnTimed(
        cmd,
        { cwd: work, env, stdout: "pipe", stderr: "pipe" },
        options.timeout,
    );
    const [raw, stderr] = await Promise.all([
        new Response(proc.stdout).text(),
        new Response(proc.stderr).text(),
    ]);
    const { timedOut, seconds: duration } = await exited;

    writeFileSync(join(runDir, "transcript.jsonl"), raw);
    const err = timedOut ? "timeout" : stderr;
    if (err) writeFileSync(join(runDir, "stderr.txt"), err);
    const events = parseJsonLines<ClaudeEvent>(raw);
    writeFileSync(join(runDir, "transcript.md"), renderTranscript(events));
    const result = events.findLast((event) => event.type === "result");
    writeFileSync(join(runDir, "outputs", "report.md"), result?.result ?? "");
    const requested: Values = { model: options.model, effort: options.effort };
    return { raw, events, result, duration, requested };
}

// Writes the timing of a run, and LIMIT_HIT when the run hit the usage limit.
// The timing keeps the requested and the actual model and effort. Gives the
// lines that the runner prints for the run: one line for the run, and one
// warning line for each value that differs from its requested value.
export function finishRun(
    label: string,
    runDir: string,
    work: string,
    run: Awaited<ReturnType<typeof outputRun>>,
): string {
    const { raw, result, duration, requested } = run;
    const record = parseClaude(raw.split("\n"), { skill: "", forced: false });
    writeTiming(runDir, tokenCount(result?.usage), duration, {
        requested,
        actual: actualValues(record),
        cost_usd: result?.total_cost_usd ?? null,
        work_dir: work,
    });
    const limit = hitUsageLimit(raw);
    if (limit) {
        writeFileSync(
            join(runDir, "LIMIT_HIT"),
            "The run hit the usage limit. Do not grade it.\n",
        );
    }
    const line = `${label}: ${duration.toFixed(0)}s, result=${result ? "yes" : "no"}${limit ? ", LIMIT HIT" : ""}`;
    return [line, ...valueWarnings(label, requested, record)].join("\n");
}

// The command line of an output-test runner: reads the flags and runs each
// selected test in each configuration.
export async function outputTestMain<E>(
    usage: string,
    readEvals: (ids: string) => E[],
    run: (ev: E, config: string, options: OutputOptions) => Promise<string>,
): Promise<void> {
    const values = readOptions(usage, {
        out: { type: "string" },
        ids: { type: "string", default: "" },
        configs: { type: "string", default: "with_skill,without_skill" },
        jobs: { type: "string", default: "5" },
        model: { type: "string" },
        effort: { type: "string" },
        timeout: { type: "string", default: "1800" },
    });
    const jobs = jobsOption(usage, values.jobs);
    const options: OutputOptions = {
        out: values.out,
        ...legacyValues(usage, values),
        timeout: integerOption(usage, "timeout", values.timeout),
    };
    const configs = values.configs.split(",");
    const runs = readEvals(values.ids).flatMap((ev) =>
        configs.map((config) => ({ ev, config })),
    );
    await runPool(runs, jobs, async ({ ev, config }) => {
        console.log(await run(ev, config, options));
    });
}
