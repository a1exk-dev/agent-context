// The OpenCode 2 adapter: `opencode serve` in temporary XDG folders and its
// HTTP API. The adapter creates a session, sends the prompt, waits, and
// exports the root session and each child session. The facts come from the
// source of OpenCode v2.4.5 (packages/protocol/src/groups/session.ts). The
// wait, export, and log endpoints are experimental, so a later release can
// change them.
//
// The adapter gives no configuration to the run. So the `general` and
// `explore` agents have no model, and a subagent gets the model and the
// variant of its parent session.

import { Database } from "bun:sqlite";
import { randomBytes } from "node:crypto";
import { cpSync, mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { homedir, tmpdir } from "node:os";
import { basename, join, resolve } from "node:path";
import type { Subprocess } from "bun";
import type {
    Adapter,
    PromptRequest,
    RunRequest,
    Session,
    SessionValues,
} from "./adapter.ts";
import { type Env, withoutOtherMarkers } from "./detect.ts";
import { lines as streamLines } from "./lib.ts";
import {
    hitUsageLimit,
    type Input,
    type Outcome,
    type RunRecord,
    type Step,
    type SubagentRecord,
    type Tokens,
    type ToolKind,
    type ToolStep,
} from "./run-record.ts";

type ModelRef = { providerID?: string; id?: string; variant?: string };
type TokenUsage = {
    input?: number;
    output?: number;
    reasoning?: number;
    cache?: { read?: number; write?: number };
};
type ToolState = {
    status?: string;
    input?: unknown;
    content?: { type?: string; text?: string }[];
    metadata?: Record<string, unknown>;
    error?: { message?: string };
};
type Content = {
    type: string;
    text?: string;
    id?: string;
    name?: string;
    state?: ToolState;
};
type Message = {
    id?: string;
    type: string;
    text?: string;
    skills?: { id: string }[];
    model?: ModelRef;
    content?: Content[];
    tokens?: TokenUsage;
    outcome?: string;
    error?: { type?: string; message?: string };
};
type SessionInfo = {
    id: string;
    parentID?: string;
    title?: string;
    cost?: number;
    tokens?: TokenUsage;
    outcome?: string;
    time?: { idle?: number };
};

// The `data` of `GET /api/experimental/session/:id/export`, the same shape
// as the output of `opencode session export`.
export type OpenCodeExport = { info: SessionInfo; messages: Message[] };

export type ParseOptions = { skill: string };

const KINDS: Record<string, ToolKind> = {
    shell: "shell",
    read: "read",
    glob: "read",
    grep: "read",
    edit: "edit",
    write: "edit",
    patch: "edit",
    subagent: "subagent",
    question: "question",
};

function kindOf(name: string, input: Input, skill: string): ToolKind {
    if (name === "skill") return input.id === skill ? "skill-load" : "other";
    if (
        name === "read" &&
        String(input.path ?? "").endsWith(`/${skill}/SKILL.md`)
    ) {
        return "skill-load";
    }
    return KINDS[name] ?? "other";
}

const isInput = (value: unknown): value is Input =>
    typeof value === "object" && value !== null && !Array.isArray(value);

function toolStep(part: Content, skill: string): ToolStep {
    const state = part.state ?? {};
    const input = isInput(state.input) ? state.input : {};
    const name = part.name ?? "";
    const text = (state.content ?? [])
        .filter((item) => item.type === "text")
        .map((item) => item.text ?? "")
        .join("\n");
    const error = state.status === "error";
    return {
        kind: kindOf(name, input, skill),
        id: part.id ?? "",
        rawName: name,
        input,
        output: error
            ? (state.error?.message ?? text)
            : state.status === "completed"
              ? text
              : null,
        error,
    };
}

// The steps of one session. A Skill that the prompt request attaches to the
// user message is a `skill-load` step. `calls` gets the subagent step of
// each child session, by the session ID in the metadata of the step. The
// export has no times: `at` counts the tool calls, and each call that has a
// result ends after the last call of its message, before the next message.
function sessionSteps(
    session: OpenCodeExport,
    skill: string,
    calls: Map<string, ToolStep>,
): Step[] {
    const steps: Step[] = [];
    let at = 0;
    for (const message of session.messages) {
        if (message.type === "user") {
            for (const attached of message.skills ?? []) {
                if (attached.id !== skill) continue;
                steps.push({
                    kind: "skill-load",
                    id: message.id ?? "",
                    rawName: "skills",
                    input: { id: attached.id },
                    output: null,
                    error: false,
                });
            }
        }
        if (message.type !== "assistant") continue;
        const own: ToolStep[] = [];
        for (const part of message.content ?? []) {
            if (part.type === "text" && part.text) {
                steps.push({ kind: "text", text: part.text });
            } else if (part.type === "tool") {
                const step = {
                    ...toolStep(part, skill),
                    message: message.id ?? "",
                    at: at++,
                };
                steps.push(step);
                own.push(step);
                const child = part.state?.metadata?.sessionID;
                if (step.kind === "subagent" && typeof child === "string") {
                    if (!calls.has(child)) calls.set(child, step);
                }
            }
        }
        for (const step of own) if (step.output !== null) step.end = at;
        at++;
    }
    return steps;
}

// The model `providerID/id` and the effort of the last assistant message. A
// message with no variant has the effort `default`.
function valuesOf(session: OpenCodeExport): {
    model: string | null;
    effort: string;
} {
    const model = session.messages.findLast(
        (message) => message.type === "assistant" && message.model,
    )?.model;
    if (!model?.providerID || !model.id) {
        return { model: null, effort: "unknown" };
    }
    return {
        model: `${model.providerID}/${model.id}`,
        effort: model.variant ?? "default",
    };
}

function lastText(steps: Step[]): string {
    const last = steps.findLast((step) => step.kind === "text");
    return last?.kind === "text" ? last.text : "";
}

function tokensOf(session: OpenCodeExport): Tokens {
    const usages = session.info.tokens
        ? [session.info.tokens]
        : session.messages.flatMap((message) =>
              message.type === "assistant" && message.tokens
                  ? [message.tokens]
                  : [],
          );
    const sum = (read: (usage: TokenUsage) => number | undefined) =>
        usages.reduce((total, usage) => total + (read(usage) ?? 0), 0);
    return {
        input: sum((usage) => usage.input),
        output: sum((usage) => (usage.output ?? 0) + (usage.reasoning ?? 0)),
        cacheRead: sum((usage) => usage.cache?.read),
        cacheWrite: sum((usage) => usage.cache?.write),
    };
}

// The cost of the run: the sum of `info.cost` of the root session and of
// each child session. A session with no cost gives no cost for the run, so
// that the sum is never too low.
function costOf(sessions: OpenCodeExport[]): number | null {
    let total = 0;
    for (const { info } of sessions) {
        if (typeof info.cost !== "number") return null;
        total += info.cost;
    }
    return total;
}

// `completed` for a session whose last execution succeeded. A session that
// failed, was interrupted, or did not stop gives `error`, or `limit` when an
// error tells that the run hit the usage limit.
function outcomeOf(session: OpenCodeExport): Outcome {
    const idle = session.messages.findLast(
        (message) => message.type === "idle",
    );
    const outcome = session.info.outcome ?? idle?.outcome;
    if (outcome === "succeeded") return "completed";
    const errors = session.messages.map((message) => message.error?.message);
    return errors.some((error) => error && hitUsageLimit(error))
        ? "limit"
        : "error";
}

// The run record of the export of the root session and of its child
// sessions at each depth. Each child session becomes one subagent record
// with the ID of the subagent step that started it. The adapter sets
// `timeout` and the early stop.
export function parseOpenCode(
    root: OpenCodeExport,
    children: OpenCodeExport[],
    options: ParseOptions,
): RunRecord {
    const calls = new Map<string, ToolStep>();
    const steps = sessionSteps(root, options.skill, calls);
    const childSteps = children.map((child) =>
        sessionSteps(child, options.skill, calls),
    );
    const subagents: SubagentRecord[] = children.map((child, i) => {
        const call = calls.get(child.info.id);
        const own = childSteps[i] ?? [];
        return {
            id: call?.id ?? child.info.id,
            description: String(
                call?.input.description ?? child.info.title ?? "",
            ),
            ...valuesOf(child),
            steps: own,
            lastMessage: lastText(own),
        };
    });
    return {
        platform: "opencode",
        ...valuesOf(root),
        steps,
        subagents,
        lastMessage: lastText(steps),
        tokens: tokensOf(root),
        costUsd: costOf([root, ...children]),
        outcome: outcomeOf(root),
    };
}

// The model and the effort of the main session: `model.providerID/model.id`
// and `model.variant` of the last assistant message of $OPENCODE_SESSION_ID
// in `${XDG_DATA_HOME:-~/.local/share}/opencode/opencode.db`, or in the
// database of OPENCODE_DB. The adapter opens the database read-only. A
// variant that is `default` or absent gives the effort `default`. A source
// that the adapter cannot read or parse gives no value.
export function readOpenCodeSession(env: Env): SessionValues {
    const none = { model: null, effort: null };
    const id = env.OPENCODE_SESSION_ID;
    const file = env.OPENCODE_DB ?? "opencode.db";
    if (!id || file === ":memory:") return none;
    const data = env.XDG_DATA_HOME || join(homedir(), ".local", "share");
    let db: Database | undefined;
    try {
        db = new Database(resolve(data, "opencode", file), { readonly: true });
        const row = db
            .query(
                "SELECT data FROM session_message WHERE session_id = ? AND type = 'assistant' ORDER BY seq DESC LIMIT 1",
            )
            .get(id) as { data: string } | null;
        if (!row) return none;
        const model = (JSON.parse(row.data) as Message).model;
        if (typeof model?.providerID !== "string" || !model.providerID)
            return none;
        if (typeof model.id !== "string" || !model.id) return none;
        const variant = model.variant;
        return {
            model: `${model.providerID}/${model.id}`,
            effort:
                typeof variant === "string" && variant !== ""
                    ? variant
                    : "default",
        };
    } catch {
        return none;
    } finally {
        db?.close();
    }
}

// The environment of a run: `env` with the temporary home and the XDG
// folders, so that no user-level Skill or configuration reaches the run. It
// drops the markers of the other harnesses and each OPENCODE* variable of
// the parent session, for example its session ID, database, and
// configuration. It sets the password of the server of the run.
export function runEnv(env: Env, home: string, password: string): Env {
    const result = withoutOtherMarkers("opencode", env);
    for (const name of Object.keys(result)) {
        if (name.startsWith("OPENCODE")) delete result[name];
    }
    return {
        ...result,
        HOME: home,
        XDG_CONFIG_HOME: join(home, ".config"),
        XDG_DATA_HOME: join(home, ".local", "share"),
        XDG_STATE_HOME: join(home, ".local", "state"),
        XDG_CACHE_HOME: join(home, ".cache"),
        OPENCODE_SERVER_PASSWORD: password,
    };
}

// The body of `POST /api/session`: the test project, the model with the
// effort as its variant, and an allow rule for all actions. With the effort
// `default`, the model has no variant, so that the run uses the default of
// the model. A run with no subagents gets a deny rule for the subagent tool
// after the allow rule.
export function sessionPayload(
    request: Pick<RunRequest, "work" | "model" | "effort" | "noSubagents">,
) {
    const slash = request.model.indexOf("/");
    return {
        location: { directory: request.work },
        model: {
            providerID: request.model.slice(0, slash),
            id: request.model.slice(slash + 1),
            ...(request.effort === "default"
                ? {}
                : { variant: request.effort }),
        },
        permissions: [
            { action: "*", resource: "*", effect: "allow" },
            ...(request.noSubagents
                ? [{ action: "subagent", resource: "*", effect: "deny" }]
                : []),
        ],
    };
}

// The body of `POST /api/session` for a one-prompt call: the empty folder
// `work`, the model and the effort as in sessionPayload, and a deny rule for
// all actions. A tool whose action has only the effect `deny` is not in the
// tool list of the model, so the call has no tools.
export function promptSessionPayload(
    request: Pick<PromptRequest, "model" | "effort">,
    work: string,
) {
    return {
        ...sessionPayload({ ...request, work }),
        permissions: [{ action: "*", resource: "*", effect: "deny" }],
    };
}

// The body of `POST /api/session/:id/prompt`. A forced Skill goes in
// `skills`, as the TUI attaches a Skill for `@<name>`.
export function promptPayload(
    request: Pick<RunRequest, "prompt" | "skill" | "force">,
) {
    return {
        text: request.prompt,
        ...(request.force ? { skills: [{ id: request.skill }] } : {}),
    };
}

export type Form = {
    id: string;
    fields: { key: string; type: string; options?: { value: string }[] }[];
};
export type FormReply =
    | { answer: Record<string, string | string[]> }
    | { cancel: string };

export const NO_HOST = "No human answers questions in this run.";

// The question host: the reply to one question form. `used` answers went to
// the forms before. Each field of the form gets the next answer, and with no
// answer left, the value of its first option. With `hostError`, the host
// cancels the form with that text. With no answers, it cancels the form
// with NO_HOST, so that a run never waits for a human.
export function answerForm(
    form: Form,
    host: Pick<RunRequest, "answers" | "hostError">,
    used: number,
): { reply: FormReply; used: number } {
    if (host.hostError !== undefined) {
        return { reply: { cancel: host.hostError }, used };
    }
    if (host.answers === undefined) return { reply: { cancel: NO_HOST }, used };
    const answer: Record<string, string | string[]> = {};
    let next = used;
    for (const field of form.fields) {
        const value = host.answers[next] ?? field.options?.[0]?.value ?? "";
        next++;
        answer[field.key] = field.type === "multiselect" ? [value] : value;
    }
    return { reply: { answer }, used: next };
}

export const LOGIN_HELP = `An OpenCode run in a temporary home cannot log in.
OpenCode 2 keeps its logins in its database. The runner copies them with
\`opencode auth export\` and \`opencode auth import\` into the database of the
temporary XDG folders of each run.
Log in with \`opencode auth login\`, and make sure that \`opencode auth export\`
lists the login. Then start the runner again.`;

// The logins of the real install, as the JSON of `opencode auth export`.
// The runner asks for them once.
let logins: Promise<string> | undefined;
function exportLogins(env: Env): Promise<string> {
    logins ??= (async () => {
        let text = "";
        try {
            const proc = Bun.spawnSync(["opencode", "auth", "export"], {
                env: withoutOtherMarkers("opencode", env),
                stdin: "ignore",
            });
            if (proc.exitCode === 0) text = proc.stdout.toString();
        } catch {
            text = "";
        }
        let entries: unknown = null;
        try {
            entries = JSON.parse(text);
        } catch {
            entries = null;
        }
        if (!Array.isArray(entries) || entries.length === 0) {
            throw new Error(LOGIN_HELP);
        }
        return text;
    })();
    return logins;
}

type Server = {
    proc: Subprocess;
    url: string;
    env: Env;
    call: (
        method: string,
        path: string,
        body?: unknown,
        signal?: AbortSignal,
    ) => Promise<{ data?: unknown }>;
    headers: Record<string, string>;
};

// A free TCP port. OpenCode buffers the output line with its URL, so the
// adapter selects the port itself.
function freePort(): number {
    const probe = Bun.serve({ port: 0, fetch: () => new Response() });
    const port = probe.port ?? 0;
    void probe.stop(true);
    return port;
}

// Starts `opencode serve` in the test project and waits until it accepts a
// connection. `log` is the file for the output of the server, or null.
async function startServer(
    work: string,
    env: Env,
    log: string | null,
): Promise<Server> {
    const port = freePort();
    const url = `http://127.0.0.1:${port}`;
    const output = log ? Bun.file(log) : "ignore";
    const proc = Bun.spawn(["opencode", "serve", "--port", String(port)], {
        cwd: work,
        env,
        stdin: "ignore",
        stdout: output,
        stderr: output,
    });
    const headers = {
        authorization: `Basic ${btoa(`opencode:${env.OPENCODE_SERVER_PASSWORD}`)}`,
        "content-type": "application/json",
    };
    const call: Server["call"] = async (method, path, body, signal) => {
        const response = await fetch(`${url}${path}`, {
            method,
            headers,
            body: body === undefined ? undefined : JSON.stringify(body),
            signal,
        });
        const text = await response.text();
        if (!response.ok) throw new Error(`${method} ${path}: ${text}`);
        return text ? JSON.parse(text) : {};
    };
    const end = Date.now() + 60_000;
    for (;;) {
        try {
            await fetch(url);
            return { proc, url, env, call, headers };
        } catch {
            if (Date.now() > end || proc.exitCode !== null) {
                proc.kill();
                throw new Error(`the OpenCode server at ${url} did not start`);
            }
            await Bun.sleep(250);
        }
    }
}

// Copies the logins into the database of the server with
// `opencode auth import`.
function importLogins(server: Server, text: string): void {
    const proc = Bun.spawnSync(
        ["opencode", "auth", "import", "--server", server.url],
        { env: server.env, stdin: Buffer.from(text) },
    );
    if (proc.exitCode !== 0) {
        throw new Error(`${LOGIN_HELP}\n${proc.stderr.toString()}`);
    }
}

async function stopServer(server: Server | undefined): Promise<void> {
    if (!server) return;
    server.proc.kill();
    await server.proc.exited;
}

// The child sessions of `id` at each depth, found by `parentID`.
async function descendants(
    server: Server,
    id: string,
    signal?: AbortSignal,
): Promise<SessionInfo[]> {
    const response = await server.call(
        "GET",
        `/api/session?parentID=${id}&limit=1000`,
        undefined,
        signal,
    );
    const children = (response.data ?? []) as SessionInfo[];
    const deeper = await Promise.all(
        children.map((child) => descendants(server, child.id, signal)),
    );
    return [...children, ...deeper.flat()];
}

async function exportSession(
    server: Server,
    id: string,
    signal?: AbortSignal,
): Promise<OpenCodeExport> {
    const response = await server.call(
        "GET",
        `/api/experimental/session/${id}/export`,
        undefined,
        signal,
    );
    return response.data as OpenCodeExport;
}

// Waits until the root session and each child session stop. A child that
// goes idle wakes its parent with its result, so the root must have gone
// idle after the last child.
async function settle(
    server: Server,
    root: string,
    signal: AbortSignal,
): Promise<void> {
    const wait = (id: string) =>
        server.call(
            "POST",
            `/api/experimental/session/${id}/wait`,
            undefined,
            signal,
        );
    for (;;) {
        await wait(root);
        for (const child of await descendants(server, root, signal)) {
            await wait(child.id);
        }
        const children = await descendants(server, root, signal);
        const info = (
            await server.call("GET", `/api/session/${root}`, undefined, signal)
        ).data as SessionInfo;
        const active = ((
            await server.call("GET", "/api/session/active", undefined, signal)
        ).data ?? {}) as Record<string, unknown>;
        const ids = [root, ...children.map((child) => child.id)];
        const lastChild = Math.max(
            0,
            ...children.map((child) => child.time?.idle ?? 0),
        );
        const rootIdle = info.time?.idle ?? 0;
        if (!ids.some((id) => id in active) && rootIdle >= lastChild) return;
        await Bun.sleep(500);
    }
}

// The events of the log stream after which the record can change.
const STEP_EVENTS = new Set([
    "session.tool.called",
    "session.tool.success",
    "session.tool.failed",
    "session.text.ended",
]);
const END_EVENTS = new Set([
    "session.execution.succeeded",
    "session.execution.failed",
    "session.execution.interrupted",
]);

// Reads the live log stream of the root session for a load run. After each
// step, the adapter exports the session and asks `stop`. Gives true when
// `stop` stopped the run, false at the end of the turn.
async function followLog(
    server: Server,
    root: string,
    options: ParseOptions,
    stop: (record: RunRecord) => boolean,
    signal: AbortSignal,
): Promise<boolean> {
    const done = new AbortController();
    const both = AbortSignal.any([signal, done.signal]);
    try {
        const response = await fetch(
            `${server.url}/api/experimental/session/${root}/log?follow=true`,
            { headers: server.headers, signal: both },
        );
        if (!response.ok || !response.body) {
            throw new Error(`log stream: ${await response.text()}`);
        }
        for await (const line of streamLines(response.body)) {
            if (!line.startsWith("data:")) continue;
            let event: { type?: string };
            try {
                event = JSON.parse(line.slice(5));
            } catch {
                continue;
            }
            const type = event.type ?? "";
            if (END_EVENTS.has(type)) return false;
            if (!STEP_EVENTS.has(type)) continue;
            const session = await exportSession(server, root, both);
            if (stop(parseOpenCode(session, [], options))) return true;
        }
        return false;
    } finally {
        done.abort();
    }
}

// Replies to each question form of the run until `stop` is called. It
// looks at the forms of the root session and of each child session.
function startQuestionHost(
    server: Server,
    root: string,
    request: RunRequest,
    signal: AbortSignal,
): { stop: () => void } {
    let running = true;
    let used = 0;
    const settled = new Set<string>();
    const reply = async (session: string, form: Form) => {
        const result = answerForm(form, request, used);
        used = result.used;
        const path = `/api/session/${session}/form/${form.id}`;
        if ("answer" in result.reply) {
            await server.call("POST", `${path}/reply`, result.reply, signal);
        } else {
            const message = encodeURIComponent(result.reply.cancel);
            await server.call(
                "DELETE",
                `${path}?message=${message}`,
                undefined,
                signal,
            );
        }
    };
    const loop = async () => {
        while (running && !signal.aborted) {
            try {
                const children = await descendants(server, root, signal);
                for (const id of [root, ...children.map((c) => c.id)]) {
                    const forms = ((
                        await server.call(
                            "GET",
                            `/api/session/${id}/form`,
                            undefined,
                            signal,
                        )
                    ).data ?? []) as Form[];
                    for (const form of forms) {
                        if (settled.has(form.id)) continue;
                        settled.add(form.id);
                        await reply(id, form);
                    }
                }
            } catch {
                // The next round tries again.
            }
            await Bun.sleep(1000);
        }
    };
    void loop();
    return {
        stop: () => {
            running = false;
        },
    };
}

const emptyRecord = (outcome: Outcome): RunRecord => ({
    platform: "opencode",
    model: null,
    effort: "unknown",
    steps: [],
    subagents: [],
    lastMessage: "",
    tokens: { input: 0, output: 0, cacheRead: 0, cacheWrite: 0 },
    costUsd: null,
    outcome,
});

// The export of one turn of a session: the messages after the first
// `before` messages. The token total of the session info counts each turn,
// so the turn counts only the tokens of its own messages. The cost of the
// session info also counts each turn, and the messages have no cost, so
// only the first turn keeps the cost.
export function turnExport(
    session: OpenCodeExport,
    before: number,
): OpenCodeExport {
    const { tokens: _, cost, ...info } = session.info;
    return {
        info: before === 0 ? { ...info, cost } : info,
        messages: session.messages.slice(before),
    };
}

// The state of a session: the temporary home, the server, the root session,
// the number of messages of the earlier turns, and the child sessions of
// the earlier turns.
type SessionState = {
    home: string;
    server?: Server;
    root?: string;
    messages: number;
    children: Set<string>;
};

// One turn of a session. The first turn starts the server in the test
// project and creates the root session with `payload`. Each later turn sends
// its prompt to the same root session.
async function runTurn(
    request: RunRequest,
    state: SessionState,
    payload: object = sessionPayload(request),
): Promise<RunRecord> {
    const options = { skill: request.skill };
    if (request.rawDir) mkdirSync(request.rawDir, { recursive: true });
    const deadline = AbortSignal.timeout(request.timeoutSeconds * 1000);
    let stopped = false;
    let timedOut = false;
    try {
        if (!state.server) {
            const password = randomBytes(16).toString("hex");
            state.server = await startServer(
                request.work,
                runEnv(request.env, state.home, password),
                request.rawDir ? join(request.rawDir, "server.txt") : null,
            );
            importLogins(state.server, await exportLogins(request.env));
        }
        const server = state.server;
        if (!state.root) {
            const created = await server.call(
                "POST",
                "/api/session",
                payload,
                deadline,
            );
            state.root = (created.data as SessionInfo).id;
        }
        const root = state.root;
        const host = startQuestionHost(server, root, request, deadline);
        try {
            await server.call(
                "POST",
                `/api/session/${root}/prompt`,
                promptPayload(request),
                deadline,
            );
            if (request.stop) {
                stopped = await followLog(
                    server,
                    root,
                    options,
                    request.stop,
                    deadline,
                );
            } else {
                await settle(server, root, deadline);
            }
        } catch (error) {
            if (!deadline.aborted) throw error;
            timedOut = true;
        } finally {
            host.stop();
        }
        const rootExport = await exportSession(server, root);
        const turn = turnExport(rootExport, state.messages);
        state.messages = rootExport.messages.length;
        const newChildren = (await descendants(server, root)).filter(
            (child) => !state.children.has(child.id),
        );
        const children = await Promise.all(
            newChildren.map((child) => exportSession(server, child.id)),
        );
        for (const child of newChildren) state.children.add(child.id);
        if (request.rawDir) {
            const dir = join(request.rawDir, "sessions");
            mkdirSync(dir, { recursive: true });
            for (const session of [turn, ...children]) {
                writeFileSync(
                    join(dir, `${session.info.id}.json`),
                    JSON.stringify(session, null, 2),
                );
            }
        }
        const record = parseOpenCode(turn, children, options);
        if (stopped) return { ...record, outcome: "completed" };
        if (timedOut && record.outcome !== "limit") {
            return { ...record, outcome: "timeout" };
        }
        return record;
    } catch (error) {
        if (request.rawDir) {
            writeFileSync(
                join(request.rawDir, "error.txt"),
                String((error as Error).message),
            );
        }
        return emptyRecord(timedOut || deadline.aborted ? "timeout" : "error");
    }
}

// A session of more than one turn: one server in one temporary home, and
// one root session for all turns.
function session(): Session {
    const state: SessionState = {
        home: mkdtempSync(join(tmpdir(), "opencode-home-")),
        messages: 0,
        children: new Set(),
    };
    return {
        run: (request) => runTurn(request, state),
        async close() {
            await stopServer(state.server);
            rmSync(state.home, { recursive: true, force: true });
        },
    };
}

async function run(request: RunRequest): Promise<RunRecord> {
    const one = session();
    try {
        return await one.run(request);
    } finally {
        await one.close();
    }
}

// A one-prompt call: one turn with no tools in a new temporary home and a
// new empty folder. The export of the session gives the model of the call.
async function onePrompt(request: PromptRequest): Promise<RunRecord> {
    const work = mkdtempSync(join(tmpdir(), "opencode-prompt-"));
    const state: SessionState = {
        home: mkdtempSync(join(tmpdir(), "opencode-home-")),
        messages: 0,
        children: new Set(),
    };
    try {
        return await runTurn(
            { ...request, work, skill: "", force: false },
            state,
            promptSessionPayload(request, work),
        );
    } finally {
        await stopServer(state.server);
        rmSync(state.home, { recursive: true, force: true });
        rmSync(work, { recursive: true, force: true });
    }
}

// Checks that the logins of the real install reach a server in temporary
// XDG folders.
async function checkLogin(env: Env): Promise<void> {
    const text = await exportLogins(env);
    const home = mkdtempSync(join(tmpdir(), "opencode-home-"));
    const work = join(home, "work");
    mkdirSync(work);
    let server: Server | undefined;
    try {
        const password = randomBytes(16).toString("hex");
        server = await startServer(work, runEnv(env, home, password), null);
        importLogins(server, text);
        const credentials = await server.call("GET", "/api/credential");
        const list = credentials.data;
        if (!Array.isArray(list) || list.length === 0) {
            throw new Error(LOGIN_HELP);
        }
    } finally {
        await stopServer(server);
        rmSync(home, { recursive: true, force: true });
    }
}

export const opencode: Adapter = {
    platform: "opencode",
    checkLogin,
    readSession: readOpenCodeSession,
    installSkill(work, source) {
        cpSync(source, join(work, ".opencode", "skills", basename(source)), {
            recursive: true,
        });
    },
    run,
    session,
    onePrompt,
};
