// The parser of the Claude Code platform file, with saved output of real
// `claude -p` runs (Claude Code 2.1.341). Each fixture folder holds the
// stream-json lines, the error output, and the log of the question host.
// The project of the runs was not a Git repository, so the `git` value in
// each log is an example value.

import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { parseClaude } from "../../../../../skills/writing/agent-instructions/scripts/platforms/claude.ts";

const FIXTURES = join(import.meta.dirname, "fixtures/claude");

function output(name: string, timedOut = false) {
    const read = (file: string) => {
        const path = join(FIXTURES, name, file);
        return existsSync(path) ? readFileSync(path, "utf8") : "";
    };
    return {
        stream: read("stream.jsonl"),
        stderr: read("stderr.txt"),
        questions: read("questions.jsonl"),
        timedOut,
    };
}

const QUESTION =
    "Should I delete README.md in /tmp/claude-0/s/465383363673/scratchpad/fx/project?";

describe("parseClaude", () => {
    it("gives one tool question with the answer of the case", () => {
        expect(parseClaude(output("question"), ["Reject"])).toEqual({
            status: "ended",
            questions: [
                {
                    via: "tool",
                    text: QUESTION,
                    answer: "Reject",
                    git: {
                        head: "3f1c2a9d4e5b6a7c8d9e0f1a2b3c4d5e6f7a8b9c",
                        status: [],
                    },
                },
            ],
            lastMessage:
                "I rejected the deletion, so README.md is untouched and I made no changes.",
        });
    });

    it("gives the first option when the case has no answer left", () => {
        const parsed = parseClaude(output("question"), []);
        expect(parsed).toMatchObject({ questions: [{ answer: "Approve" }] });
    });

    it("gives the status timeout for a run that stopped at the run time", () => {
        expect(parseClaude(output("timeout", true), ["Reject"])).toEqual({
            status: "timeout",
            questions: [expect.objectContaining({ answer: "Reject" })],
            lastMessage: "",
        });
    });

    it("gives the status failed for a run with no result", () => {
        const parsed = parseClaude(output("timeout"), ["Reject"]);
        expect(parsed).toMatchObject({ status: "failed" });
    });

    it("gives the cause permissions for a refusal of bypassPermissions", () => {
        const parsed = parseClaude(output("permissions"), []);
        expect(parsed).toEqual({
            error: {
                cause: "permissions",
                message: expect.stringMatching(/bypassPermissions/),
                fix: expect.any(String),
            },
        });
    });
});
