// The run record: one common form of a run on each harness. Grade scripts,
// load decisions, and transcript.md read only the run record. A grade script
// tests the kind of a step, never its raw tool name.

import type { Platform } from "./detect.ts";

export type Input = Record<string, unknown>;

// `skill-load` is a load of the Skill under test: a call of the Skill tool,
// a read of its SKILL.md, or the forced load of the adapter. A load of a
// different Skill is `other`. A `shell` step has the shell command as one
// string in `input.command` on each harness.
export type ToolKind =
    | "skill-load"
    | "read"
    | "shell"
    | "edit"
    | "subagent"
    | "question"
    | "other";

export type TextStep = { kind: "text"; text: string };
export type ToolStep = {
    kind: ToolKind;
    // The id of the call on its harness. A subagent record has the id of its
    // subagent step.
    id: string;
    rawName: string;
    input: Input;
    output: string | null;
    error: boolean;
    // The order of the calls and their results, for a grade that examines
    // the sequence of a run. `message` is the id of the message of the model
    // that made the call: the calls of one message run at the same time.
    // `at` and `end` place the call and the end of the call in one sequence
    // of the run: a larger number is later. `end` is absent while the call
    // has no result. The end of a background subagent is its report. The
    // adapters set these fields for each tool step that is not forced.
    message?: string;
    at?: number;
    end?: number;
};
export type Step = TextStep | ToolStep;

export type Tokens = {
    input: number;
    output: number;
    cacheRead: number;
    cacheWrite: number;
};

// `limit`: the run hit the usage limit, so its result does not count.
export type Outcome = "completed" | "limit" | "error" | "timeout";

export type SubagentRecord = {
    id: string;
    description: string;
    // The actual values of the subagent, as in the run record.
    model: string | null;
    effort: string;
    steps: Step[];
    lastMessage: string;
};

export type RunRecord = {
    platform: Platform;
    // The actual values of the run. The effort is `unknown` when the harness
    // does not report it.
    model: string | null;
    effort: string;
    steps: Step[];
    subagents: SubagentRecord[];
    lastMessage: string;
    tokens: Tokens;
    // The cost of the run in US dollars, as its harness reports it, or null
    // when the harness or the stream gives no cost. A 0 would give a false
    // total.
    costUsd: number | null;
    outcome: Outcome;
};

// What a parser needs: the name of the Skill under test, and whether the
// adapter forced the Skill with the prompt.
export type ParseOptions = { skill: string; forced: boolean };

export const toolSteps = (steps: Step[]): ToolStep[] =>
    steps.filter((step): step is ToolStep => step.kind !== "text");

// A run that hits the usage limit stops early, so its result does not count.
export function hitUsageLimit(output: string): boolean {
    return /hit your [\w -]*limit/.test(output);
}

const MAX_INPUT = 6000;
const MAX_OUTPUT = 4000;

function renderSteps(
    steps: Step[],
    who: string,
    lines: string[],
    subagents: SubagentRecord[],
): void {
    for (const step of steps) {
        if (step.kind === "text") {
            if (step.text.trim()) {
                lines.push(`${who}TEXT:\n${step.text.trim()}\n`);
            }
            continue;
        }
        const input = JSON.stringify(step.input, null, 1).slice(0, MAX_INPUT);
        lines.push(
            `${who}TOOL CALL ${step.kind} ${step.rawName} (id ${step.id}):\n${input}\n`,
        );
        const subagent = subagents.find((s) => s.id === step.id);
        if (step.kind === "subagent" && subagent) {
            const inner = `[subagent ${subagent.description}] `;
            renderSteps(subagent.steps, inner, lines, []);
        }
        if (step.output !== null) {
            const label = step.error ? "TOOL ERROR" : "TOOL RESULT";
            lines.push(
                `${who}${label} (for ${step.id}):\n${step.output.slice(0, MAX_OUTPUT)}\n`,
            );
        }
    }
}

// The transcript.md of a run: each step of the main agent in sequence. The
// steps of a subagent follow its subagent step, with the prefix
// `[subagent <description>]`.
export function renderTranscript(record: RunRecord): string {
    const lines: string[] = [];
    renderSteps(record.steps, "", lines, record.subagents);
    lines.push(`FINAL RESULT (${record.outcome}):\n${record.lastMessage}\n`);
    return lines.join("\n");
}
