// The parser of the OpenCode 2 platform file. Each fixture folder holds
// `sessions.json`, the exports of the root session and of its child
// sessions, and `replies.jsonl`, the log of the question host. The export
// in `load-skill` is the saved OpenCode output `skill-tool.json` of the old
// test harness of this repository. No OpenCode install was
// available, so the other folders, except `progress`, are hand-made with the
// same export form.
// The `progress` folder holds the exports of a real run with a subagent
// (OpenCode v2.5.1), without the `native` fields of the provider.

import { existsSync, mkdtempSync, readFileSync } from "node:fs";
import { createServer } from "node:http";
import type { AddressInfo } from "node:net";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { setTimeout as sleep } from "node:timers/promises";
import { describe, expect, it } from "vitest";
import {
    connect,
    hostQuestions,
    parseOpenCode,
} from "../../../../../../src/skills/writing/agent-instructions/scripts/platforms/opencode.ts";

const FIXTURES = join(import.meta.dirname, "fixtures/opencode");

const readOrEmpty = (path: string) =>
    existsSync(path) ? readFileSync(path, "utf8") : "";

function output(name: string, timedOut = false, stopped = false) {
    const read = (file: string) => readOrEmpty(join(FIXTURES, name, file));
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
            progress: [],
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
            progress: [],
            lastMessage: "The subagent kept docs/old.md.",
            loaded: false,
        });
    });

    it("gives each other text of the root session as progress, without the text of a child session", () => {
        const parsed = parseOpenCode(output("progress"), "skill");
        expect(parsed).toMatchObject({
            status: "ended",
            progress: [
                "I start the check now.",
                "Subagent launched; waiting for its result.",
                "The subagent is done.",
            ],
            lastMessage: "`ls` output: a.txt",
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

// The question host, with an in-process HTTP stub of the OpenCode server.
// The root session `root` has the child session `child`. The child has one
// form with 2 fields. The stub fails the first `failures` replies with
// status 500.
async function stubServer(failures: number) {
    const replies: unknown[] = [];
    let failed = 0;
    const server = createServer((request, response) => {
        let body = "";
        request.on("data", (chunk) => {
            body += chunk;
        });
        request.on("end", () => {
            const url = request.url ?? "";
            const send = (data: unknown, status = 200) => {
                response.writeHead(status);
                response.end(JSON.stringify(data));
            };
            if (url.startsWith("/api/session?parentID=root")) {
                return send({ data: [{ id: "child" }] });
            }
            if (url.startsWith("/api/session?parentID=")) {
                return send({ data: [] });
            }
            if (url === "/api/session/child/form") {
                return send({
                    data: [
                        {
                            id: "form1",
                            fields: [
                                {
                                    key: "delete",
                                    options: [
                                        { value: "Approve" },
                                        { value: "Reject" },
                                    ],
                                },
                                {
                                    key: "files",
                                    type: "multiselect",
                                    options: [{ value: "README.md" }],
                                },
                            ],
                        },
                    ],
                });
            }
            if (url.endsWith("/form")) return send({ data: [] });
            if (url === "/api/session/child/form/form1/reply") {
                if (failed < failures) {
                    failed++;
                    return send({ message: "reply refused" }, 500);
                }
                replies.push(JSON.parse(body));
                return send({});
            }
            send({ message: `no route ${url}` }, 404);
        });
    });
    await new Promise<void>((done) => server.listen(0, "127.0.0.1", done));
    const { port } = server.address() as AddressInfo;
    return {
        client: connect(`http://127.0.0.1:${port}`, "password"),
        replies,
        close: () => server.close(),
    };
}

// Runs the question host until its log has `count` replies.
async function hostUntil(failures: number, count: number) {
    const stub = await stubServer(failures);
    const output = mkdtempSync(join(tmpdir(), "opencode-output-"));
    const project = mkdtempSync(join(tmpdir(), "opencode-project-"));
    const stop = new AbortController();
    const job = {
        output,
        project,
        answers: ["Reject"],
        skill: "skill",
        stopAtLoad: false,
    };
    const host = hostQuestions(stub.client, "root", job, stop.signal, () => {});
    const logged = () =>
        readOrEmpty(join(output, "replies.jsonl")).split("\n").filter(Boolean)
            .length;
    while (logged() < count) await sleep(20);
    stop.abort();
    await host;
    stub.close();
    return { output, replies: stub.replies };
}

describe("the OpenCode question host", () => {
    it("replies to the form of a child session with the answers of the case and logs the reply", async () => {
        const { output, replies } = await hostUntil(0, 1);
        expect(replies).toEqual([
            { answer: { delete: "Reject", files: ["README.md"] } },
        ]);
        const log = readFileSync(join(output, "replies.jsonl"), "utf8");
        expect(
            log
                .split("\n")
                .filter(Boolean)
                .map((l) => JSON.parse(l)),
        ).toEqual([
            {
                session: "child",
                answers: ["Reject", "README.md"],
                git: null,
            },
        ]);
    });

    it("tries a failed reply again and writes the error to the output folder", async () => {
        const { output, replies } = await hostUntil(1, 1);
        expect(replies).toEqual([
            { answer: { delete: "Reject", files: ["README.md"] } },
        ]);
        expect(readFileSync(join(output, "host-error.txt"), "utf8")).toMatch(
            /reply refused/,
        );
        const log = readFileSync(join(output, "replies.jsonl"), "utf8");
        expect(log.split("\n").filter(Boolean)).toHaveLength(1);
    });
});
