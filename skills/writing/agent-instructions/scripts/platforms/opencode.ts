// The OpenCode 2 platform file: `opencode serve` in a temporary home and
// its HTTP API. `opencode run` cancels each question, so the platform file
// makes a session, sends the prompt, waits, and exports the root session and
// each child session. The facts come from the source of OpenCode v2.4.5 to
// v2.5.1. The wait and export endpoints are experimental, so a later release
// can change them.
//
// The platform file is also the question host of the run. It polls the
// forms of the root session and of each child session, and replies to each
// form with the next answers of the case. It adds each reply with the Git
// state of the project copy to `<output>/replies.jsonl`.

import { spawn, spawnSync } from "node:child_process";
import { randomBytes } from "node:crypto";
import {
    appendFileSync,
    closeSync,
    existsSync,
    mkdtempSync,
    openSync,
    readFileSync,
    rmSync,
    statSync,
    writeFileSync,
} from "node:fs";
import { type AddressInfo, createServer } from "node:net";
import { tmpdir } from "node:os";
import { dirname, join, resolve } from "node:path";
import { setTimeout as sleep } from "node:timers/promises";
import { EngineError } from "../run-tests/errors.ts";
import { HARNESSES, homeEnv, SKILL_PATHS } from "../run-tests/harnesses.ts";
import { readJsonLines, statusOf } from "../run-tests/output.ts";
import type {
    Env,
    GitState,
    Job,
    Parsed,
    Platform,
    Question,
} from "../run-tests/platform.ts";
import { gitState } from "../run-tests/process.ts";

type ToolPart = {
    type?: string;
    name?: string;
    text?: string;
    state?: { input?: { id?: unknown; questions?: { question?: string }[] } };
};

type Message = { type?: string; outcome?: string; content?: ToolPart[] };

// One session of `GET /api/experimental/session/:id/export`.
type Export = {
    info?: { id?: string; outcome?: string };
    messages?: Message[];
};

// One line of `replies.jsonl`: the reply of the question host to one form
// of the session `session`, with one answer for each question of the form.
type Reply = { session?: string; answers?: string[]; git: GitState | null };

const partsOf = (session: Export | undefined): ToolPart[] =>
    (session?.messages ?? []).flatMap((message) =>
        message.type === "assistant" ? (message.content ?? []) : [],
    );

// True when a session calls the `skill` tool for the Skill `skill`.
const loads = (session: Export | undefined, skill: string) =>
    partsOf(session).some(
        (part) =>
            part.type === "tool" &&
            part.name === "skill" &&
            part.state?.input?.id === skill,
    );

// The run result of the saved output of one run: the exports of the root
// session and of its child sessions as a JSON list with the root first, the
// log of the question host, and whether the run stopped at the run time or
// at the first load of the Skill. `skill` is the name of the edited Skill.
export function parseOpenCode(
    output: {
        sessions: string;
        replies: string;
        timedOut: boolean;
        stopped?: boolean;
    },
    skill: string,
): Parsed {
    const sessions = (
        output.sessions ? JSON.parse(output.sessions) : []
    ) as Export[];
    const root = sessions[0];
    // The question calls of each session, in order. The form number n of a
    // session belongs to the question call number n of the session.
    const calls = new Map(
        sessions.map((session) => [
            session.info?.id,
            partsOf(session).filter(
                (part) => part.type === "tool" && part.name === "question",
            ),
        ]),
    );
    const questions: Question[] = [];
    for (const reply of readJsonLines<Reply>(output.replies)) {
        const asked = calls.get(reply.session)?.shift()?.state?.input;
        (reply.answers ?? []).forEach((answer, index) => {
            questions.push({
                via: "tool",
                text: asked?.questions?.[index]?.question ?? "",
                answer,
                git: reply.git,
            });
        });
    }
    const outcome =
        root?.info?.outcome ??
        root?.messages?.findLast((message) => message.type === "idle")?.outcome;
    const texts = partsOf(root).flatMap((part) =>
        part.type === "text" ? [part.text ?? ""] : [],
    );
    return {
        status: statusOf({ ...output, ended: outcome === "succeeded" }),
        questions,
        progress: texts.slice(0, -1),
        lastMessage: texts.at(-1) ?? "",
        loaded: sessions.some((session) => loads(session, skill)),
    };
}

// OpenCode reads the Skill folders of each folder from the project up to
// the filesystem root, so no folder above a run may hold one.
function checkFolder(dir: string): void {
    for (let current = resolve(dir); ; current = dirname(current)) {
        for (const path of SKILL_PATHS) {
            const found = join(current, path);
            if (existsSync(found) && statSync(found).isDirectory()) {
                throw new EngineError({
                    cause: "case-file",
                    message: `${found} is above the case folder ${dir}, and OpenCode reads the Skills of each parent folder.`,
                    fix: `Put the temporary folder where no parent folder holds ${SKILL_PATHS.join(", ")}, for example in a new folder below the system temporary folder.`,
                });
            }
        }
        if (dirname(current) === current) return;
    }
}

// The logins of the session, as the JSON of `opencode auth export`, or ""
// for no login. The engine asks for them once.
let logins: string | undefined;
function exportLogins(env: Env): string {
    logins ??= (() => {
        const result = spawnSync("opencode", ["auth", "export"], {
            env,
            encoding: "utf8",
            stdio: ["ignore", "pipe", "pipe"],
        });
        try {
            const list = JSON.parse(result.stdout ?? "");
            return Array.isArray(list) && list.length > 0 ? result.stdout : "";
        } catch {
            return "";
        }
    })();
    return logins;
}

// A run logs in with a copy of the logins of the session, or with the API
// key of a provider in the environment, for example ANTHROPIC_API_KEY.
function checkLogin(env: Env): void {
    const key = Object.entries(env).some(
        ([name, value]) => name.endsWith("_API_KEY") && value,
    );
    if (key || exportLogins(env)) return;
    throw new EngineError({
        cause: "login",
        message:
            "`opencode auth export` lists no login, and the environment has no API key of a provider.",
        fix: "Log in with `opencode auth login`, so that `opencode auth export` lists the login, or give the API key of the provider in the environment of the session. If not, finish the edit with the reader test only.",
    });
}

// The environment of a run in the temporary home `home`, so that no
// user-level database reaches the run. It drops each OPENCODE* variable of
// the session, and sets the password of the server.
const runEnv = (env: Env, home: string, password: string): Env => ({
    ...homeEnv(env, home, (name) => !name.startsWith("OPENCODE")),
    OPENCODE_SERVER_PASSWORD: password,
});

// The HTTP API of a running OpenCode server.
export type Client = {
    call: (
        method: string,
        path: string,
        body?: unknown,
        signal?: AbortSignal,
    ) => Promise<{ data?: unknown }>;
};

type Server = Client & {
    url: string;
    env: Env;
    stop: () => Promise<void>;
};

// The client of the server at `url` with the password `password`. A call
// without `signal` stops after 30 seconds.
export function connect(url: string, password: string): Client {
    const headers = {
        authorization: `Basic ${btoa(`opencode:${password}`)}`,
        "content-type": "application/json",
    };
    return {
        async call(method, path, body, signal) {
            const response = await fetch(`${url}${path}`, {
                method,
                headers,
                body: body === undefined ? undefined : JSON.stringify(body),
                signal: signal ?? AbortSignal.timeout(30_000),
            });
            const text = await response.text();
            if (!response.ok) throw new Error(`${method} ${path}: ${text}`);
            return text ? JSON.parse(text) : {};
        },
    };
}

// A free TCP port. OpenCode buffers the output line with its URL, so the
// platform file selects the port itself.
function freePort(): Promise<number> {
    return new Promise((done, fail) => {
        const probe = createServer();
        probe.on("error", fail);
        probe.listen(0, "127.0.0.1", () => {
            const { port } = probe.address() as AddressInfo;
            probe.close(() => done(port));
        });
    });
}

// Starts `opencode serve` in the project copy, with its output in
// `<output>/server.txt`, and waits until it accepts a connection.
async function startServer(
    job: Job,
    home: string,
    signal: AbortSignal,
): Promise<Server> {
    const password = randomBytes(16).toString("hex");
    const env = runEnv(job.env, home, password);
    const port = await freePort();
    const url = `http://127.0.0.1:${port}`;
    const log = openSync(join(job.output, "server.txt"), "w");
    const child = spawn("opencode", ["serve", "--port", String(port)], {
        cwd: job.project,
        env,
        stdio: ["ignore", log, log],
    });
    closeSync(log);
    const exited = new Promise<void>((done) => child.on("close", () => done()));
    child.on("error", () => {});
    const stop = async () => {
        if (child.exitCode === null && child.signalCode === null) {
            child.kill();
            await exited;
        }
    };
    const client = connect(url, password);
    for (;;) {
        try {
            await fetch(url, { signal });
            return { ...client, url, env, stop };
        } catch (error) {
            if (signal.aborted || child.exitCode !== null) {
                await stop();
                throw error;
            }
            await sleep(250);
        }
    }
}

// The child sessions of `id` at each depth.
async function descendants(
    server: Client,
    id: string,
    signal?: AbortSignal,
): Promise<{ id: string; time?: { idle?: number } }[]> {
    const response = await server.call(
        "GET",
        `/api/session?parentID=${id}&limit=1000`,
        undefined,
        signal,
    );
    const children = (response.data ?? []) as { id: string }[];
    const deeper = await Promise.all(
        children.map((child) => descendants(server, child.id, signal)),
    );
    return [...children, ...deeper.flat()];
}

// The exports of the root session and of each child session, root first.
async function exportAll(
    server: Client,
    root: string,
    signal?: AbortSignal,
): Promise<Export[]> {
    const ids = [
        root,
        ...(await descendants(server, root, signal)).map((c) => c.id),
    ];
    return Promise.all(
        ids.map(
            async (id) =>
                (
                    await server.call(
                        "GET",
                        `/api/experimental/session/${id}/export`,
                        undefined,
                        signal,
                    )
                ).data as Export,
        ),
    );
}

// Waits until the root session and each child session stop. A child that
// goes idle wakes its parent with its result, so the root must have gone
// idle after the last child.
async function settle(
    server: Server,
    root: string,
    signal: AbortSignal,
): Promise<void> {
    const get = async (path: string) =>
        (await server.call("GET", path, undefined, signal)).data;
    for (;;) {
        const wait = (id: string) =>
            server.call(
                "POST",
                `/api/experimental/session/${id}/wait`,
                undefined,
                signal,
            );
        await wait(root);
        for (const child of await descendants(server, root, signal)) {
            await wait(child.id);
        }
        const children = await descendants(server, root, signal);
        const info = (await get(`/api/session/${root}`)) as {
            time?: { idle?: number };
        };
        const active = ((await get("/api/session/active")) ?? {}) as object;
        const ids = [root, ...children.map((child) => child.id)];
        const lastChild = Math.max(
            0,
            ...children.map((child) => child.time?.idle ?? 0),
        );
        const idle = info.time?.idle ?? 0;
        if (!ids.some((id) => id in active) && idle >= lastChild) return;
        await sleep(500, undefined, { signal });
    }
}

type Form = {
    id: string;
    fields: { key: string; type?: string; options?: { value: string }[] }[];
};

// Replies to each form of the root session and of each child session until
// `signal` stops it. Each field of a form gets the next answer of the case,
// or the value of its first option when the case has no answer left. For a
// load run, it calls `loaded` at the first load of the Skill. After an
// error, the next round tries again, and `<output>/host-error.txt` gives
// the last error.
export async function hostQuestions(
    server: Client,
    root: string,
    job: Pick<Job, "output" | "project" | "answers" | "skill" | "stopAtLoad">,
    signal: AbortSignal,
    loaded: () => void,
): Promise<void> {
    const log = join(job.output, "replies.jsonl");
    const settled = new Set<string>();
    let used = 0;
    while (!signal.aborted) {
        try {
            const children = await descendants(server, root, signal);
            for (const id of [root, ...children.map((child) => child.id)]) {
                const forms = ((
                    await server.call(
                        "GET",
                        `/api/session/${id}/form`,
                        undefined,
                        signal,
                    )
                ).data ?? []) as Form[];
                for (const form of forms.filter((f) => !settled.has(f.id))) {
                    const answers = form.fields.map(
                        (field, index) =>
                            job.answers[used + index] ??
                            field.options?.[0]?.value ??
                            "",
                    );
                    const answer = Object.fromEntries(
                        form.fields.map((field, index) => [
                            field.key,
                            field.type === "multiselect"
                                ? [answers[index]]
                                : answers[index],
                        ]),
                    );
                    await server.call(
                        "POST",
                        `/api/session/${id}/form/${form.id}/reply`,
                        { answer },
                        signal,
                    );
                    settled.add(form.id);
                    used += answers.length;
                    const reply: Reply = {
                        session: id,
                        answers,
                        git: gitState(job.project),
                    };
                    appendFileSync(log, `${JSON.stringify(reply)}\n`);
                }
            }
            if (job.stopAtLoad) {
                const sessions = await exportAll(server, root, signal);
                if (sessions.some((session) => loads(session, job.skill))) {
                    loaded();
                    return;
                }
            }
        } catch (error) {
            if (!signal.aborted) {
                writeFileSync(
                    join(job.output, "host-error.txt"),
                    String(error),
                );
            }
        }
        await sleep(1000, undefined, { signal }).catch(() => {});
    }
}

// The body of `POST /api/session`: the project copy, the model
// `provider/model` with the effort as its variant, and an allow rule for
// all actions.
function sessionBody(job: Job) {
    const slash = job.model?.indexOf("/") ?? -1;
    return {
        location: { directory: job.project },
        ...(job.model && slash > 0
            ? {
                  model: {
                      providerID: job.model.slice(0, slash),
                      id: job.model.slice(slash + 1),
                      ...(job.effort ? { variant: job.effort } : {}),
                  },
              }
            : {}),
        permissions: [{ action: "*", resource: "*", effect: "allow" }],
    };
}

async function run(job: Job): Promise<Parsed> {
    const home = mkdtempSync(join(tmpdir(), "opencode-home-"));
    const deadline = AbortSignal.any([
        job.signal,
        AbortSignal.timeout(job.timeoutSeconds * 1000),
    ]);
    const done = new AbortController();
    const waiting = AbortSignal.any([deadline, done.signal]);
    writeFileSync(join(job.output, "replies.jsonl"), "");
    let server: Server | undefined;
    let root: string | undefined;
    let stopped = false;
    try {
        server = await startServer(job, home, deadline);
        const text = exportLogins(job.env);
        if (text) {
            const imported = spawnSync(
                "opencode",
                ["auth", "import", "--server", server.url],
                { env: server.env, input: text, encoding: "utf8" },
            );
            if (imported.status !== 0) {
                throw new Error(`opencode auth import: ${imported.stderr}`);
            }
        }
        const created = await server.call(
            "POST",
            "/api/session",
            sessionBody(job),
            deadline,
        );
        root = (created.data as { id: string }).id;
        const host = hostQuestions(server, root, job, waiting, () => {
            stopped = true;
            done.abort();
        });
        try {
            await server.call(
                "POST",
                `/api/session/${root}/prompt`,
                { text: job.prompt },
                deadline,
            );
            await settle(server, root, waiting);
        } catch (error) {
            if (!waiting.aborted) throw error;
        } finally {
            done.abort();
            await host;
        }
    } catch (error) {
        writeFileSync(join(job.output, "error.txt"), String(error));
    }
    let sessions: Export[] = [];
    try {
        if (server && root) sessions = await exportAll(server, root);
    } catch (error) {
        appendFileSync(join(job.output, "error.txt"), String(error));
    }
    await server?.stop();
    rmSync(home, { recursive: true, force: true });
    const saved = JSON.stringify(sessions, null, 2);
    writeFileSync(join(job.output, "sessions.json"), saved);
    return parseOpenCode(
        {
            sessions: saved,
            replies: readFileSync(join(job.output, "replies.jsonl"), "utf8"),
            timedOut: deadline.aborted && !stopped,
            stopped,
        },
        job.skill,
    );
}

export const opencode: Platform = {
    ...HARNESSES.opencode,
    checkLogin,
    checkFolder,
    run,
};
