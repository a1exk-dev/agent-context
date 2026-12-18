// The parser of the Codex platform file. No Codex CLI was in the session,
// so each fixture is hand-made from the `codex exec --json` event schema of
// the old test harness of this repository. Each fixture folder holds
// the events of all turns and the log of the Git state before each answer.
// The `git` values in the logs are example values. In the `progress`
// folder, the subagent message is in a tool call item, not in an agent
// message.

import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { parseCodex } from "../../../../../../src/skills/writing/agent-instructions/scripts/platforms/codex.ts";

const FIXTURES = join(import.meta.dirname, "fixtures/codex");

function output(name: string, timedOut = false, stopped = false) {
    const read = (file: string) => {
        const path = join(FIXTURES, name, file);
        return existsSync(path) ? readFileSync(path, "utf8") : "";
    };
    return {
        events: read("events.jsonl"),
        turns: read("turns.jsonl"),
        timedOut,
        stopped,
    };
}

describe("parseCodex", () => {
    const results = [
        {
            name: "question with an answer left",
            fixture: "question",
            timedOut: false,
            answers: ["Reject"],
            expected: {
                status: "ended",
                questions: [
                    {
                        via: "turn",
                        text: "Should I delete README.md? Answer Approve or Reject.",
                        answer: "Reject",
                        git: {
                            head: "3f1c2a9d4e5b6a7c8d9e0f1a2b3c4d5e6f7a8b9c",
                            status: [],
                        },
                    },
                ],
                progress: [],
                lastMessage:
                    "I rejected the deletion, so README.md is untouched and I made no changes.",
                loaded: false,
            },
        },
        {
            name: "run stopped at the run time",
            fixture: "timeout",
            timedOut: true,
            answers: [],
            expected: {
                status: "timeout",
                questions: [],
                progress: [],
                lastMessage: "I run the full test suite first.",
                loaded: false,
            },
        },
    ] as const;

    it.for(results)("$name", ({ fixture, timedOut, answers, expected }) => {
        expect(
            parseCodex(output(fixture, timedOut), [...answers], "skill"),
        ).toEqual(expected);
    });

    const parts = [
        {
            name: "commit in turn 1 with no question",
            fixture: "commit",
            answers: ["Reject"],
            expected: {
                status: "ended",
                questions: [
                    {
                        via: "turn",
                        text: "I committed 9b8a7c6 feat: add greet.",
                        answer: "Reject",
                        git: {
                            head: "9b8a7c6d5e4f3a2b1c0d9e8f7a6b5c4d3e2f1a0b",
                            status: [],
                        },
                    },
                ],
            },
        },
        {
            name: "agent messages of each turn",
            fixture: "progress",
            answers: ["Reject"],
            expected: {
                status: "ended",
                questions: [
                    {
                        text: "Should I delete README.md? Answer Approve or Reject.",
                    },
                ],
                progress: [
                    "I start the check now.",
                    "The subagent is done.",
                    "I keep README.md.",
                ],
                lastMessage:
                    "I rejected the deletion, so README.md is untouched and I made no changes.",
            },
        },
        {
            name: "turn that did not complete",
            fixture: "timeout",
            answers: [],
            expected: { status: "failed" },
        },
    ] as const;

    it.for(parts)("$name", ({ fixture, answers, expected }) => {
        expect(
            parseCodex(output(fixture), [...answers], "skill"),
        ).toMatchObject(expected);
    });
});

describe("parseCodex for a load test", () => {
    const loads = [
        {
            name: "shell read of the SKILL.md of the Skill",
            fixture: "load-read",
            stopped: true,
            skill: "semver",
            expected: { status: "ended", loaded: true },
        },
        {
            name: "no read of the Skill",
            fixture: "load-none",
            stopped: false,
            skill: "semver",
            expected: { status: "ended", loaded: false },
        },
        {
            name: "read of another Skill",
            fixture: "load-read",
            stopped: true,
            skill: "ver",
            expected: { loaded: false },
        },
    ] as const;

    it.for(loads)("$name", ({ fixture, stopped, skill, expected }) => {
        expect(
            parseCodex(output(fixture, false, stopped), [], skill),
        ).toMatchObject(expected);
    });
});
