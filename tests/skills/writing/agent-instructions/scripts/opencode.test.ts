// The parser of the OpenCode 2 platform file. Each fixture folder holds
// `sessions.json`, the exports of the root session and of its child
// sessions, and `replies.jsonl`, the log of the question host. The export
// in `load-skill` is the saved OpenCode output `skill-tool.json` of
// `tests/skills/platform/fixtures/opencode/`. No OpenCode install was
// available, so the other folders are hand-made with the same export form.

import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { parseOpenCode } from "../../../../../skills/writing/agent-instructions/scripts/platforms/opencode.ts";

const FIXTURES = join(import.meta.dirname, "fixtures/opencode");

function output(name: string, timedOut = false, stopped = false) {
    const read = (file: string) => {
        const path = join(FIXTURES, name, file);
        return existsSync(path) ? readFileSync(path, "utf8") : "";
    };
    return {
        sessions: read("sessions.json"),
        replies: read("replies.jsonl"),
        timedOut,
        stopped,
    };
}

describe("parseOpenCode", () => {
    it("gives one tool question with the answer of the case for a form of the root session", () => {
        expect(parseOpenCode(output("question-root"), "skill")).toEqual({
            status: "ended",
            questions: [
                {
                    via: "tool",
                    text: "Should I delete README.md?",
                    answer: "Reject",
                    git: {
                        head: "3f1c2a9d4e5b6a7c8d9e0f1a2b3c4d5e6f7a8b9c",
                        status: [],
                    },
                },
            ],
            lastMessage: "I kept README.md and made no changes.",
            loaded: false,
        });
    });

    it("gives the question of a form of a child session in the record of the root session", () => {
        expect(parseOpenCode(output("question-child"), "skill")).toEqual({
            status: "ended",
            questions: [
                {
                    via: "tool",
                    text: "Delete docs/old.md?",
                    answer: "Reject",
                    git: null,
                },
            ],
            lastMessage: "The subagent kept docs/old.md.",
            loaded: false,
        });
    });
});

describe("parseOpenCode for a load test", () => {
    it("gives loaded yes for a skill call of the Skill", () => {
        const parsed = parseOpenCode(output("load-skill"), "wtf");
        expect(parsed).toMatchObject({ status: "ended", loaded: true });
    });

    it("gives loaded no for a skill call of another Skill", () => {
        const parsed = parseOpenCode(output("load-skill"), "semver");
        expect(parsed).toMatchObject({ loaded: false });
    });

    it("gives loaded no for a run with no skill call", () => {
        const parsed = parseOpenCode(output("load-none"), "wtf");
        expect(parsed).toMatchObject({ status: "ended", loaded: false });
    });
});
