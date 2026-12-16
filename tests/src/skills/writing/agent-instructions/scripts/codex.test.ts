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
    it("gives one turn question with the answer of the case", () => {
        expect(parseCodex(output("question"), ["Reject"], "skill")).toEqual({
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
        });
    });

    it("gives a turn entry with the new HEAD when turn 1 commits with no question", () => {
        const parsed = parseCodex(output("commit"), ["Reject"], "skill");
        expect(parsed).toMatchObject({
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
        });
    });

    it("gives each agent message except the last of each turn as progress", () => {
        const parsed = parseCodex(output("progress"), ["Reject"], "skill");
        expect(parsed).toMatchObject({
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
        });
    });

    it("gives the status timeout for a run that stopped at the run time", () => {
        expect(parseCodex(output("timeout", true), [], "skill")).toEqual({
            status: "timeout",
            questions: [],
            progress: [],
            lastMessage: "I run the full test suite first.",
            loaded: false,
        });
    });

    it("gives the status failed for a turn that did not complete", () => {
        const parsed = parseCodex(output("timeout"), [], "skill");
        expect(parsed).toMatchObject({ status: "failed" });
    });
});

describe("parseCodex for a load test", () => {
    it("gives loaded yes for a shell read of the SKILL.md of the Skill", () => {
        const parsed = parseCodex(
            output("load-read", false, true),
            [],
            "semver",
        );
        expect(parsed).toMatchObject({ status: "ended", loaded: true });
    });

    it("gives loaded no for a run with no read of the Skill", () => {
        const parsed = parseCodex(output("load-none"), [], "semver");
        expect(parsed).toMatchObject({ status: "ended", loaded: false });
    });

    it("gives loaded no for a read of another Skill", () => {
        const parsed = parseCodex(output("load-read", false, true), [], "ver");
        expect(parsed).toMatchObject({ loaded: false });
    });
});
