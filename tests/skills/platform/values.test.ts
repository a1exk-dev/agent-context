import { describe, expect, it } from "vitest";
import type { SessionValues } from "./adapter.ts";
import type { RunRecord, SubagentRecord } from "./run-record.ts";
import { requestedValues, valueWarnings } from "./values.ts";

const main = (values: SessionValues) => ({ readSession: () => values });
const opus = main({ model: "claude-opus-5-5", effort: "high" });
const unread = main({ model: null, effort: null });
const claudeSession = { CLAUDECODE: "1" };

describe("requestedValues", () => {
    it("reads the main session on the harness of its marker", () => {
        expect(requestedValues("claude", {}, claudeSession, opus)).toEqual({
            model: "claude-opus-5-5",
            effort: "high",
        });
    });

    it("gives the flags over the main session", () => {
        expect(
            requestedValues(
                "claude",
                { model: "claude-haiku-4-5", effort: "low" },
                claudeSession,
                opus,
            ),
        ).toEqual({ model: "claude-haiku-4-5", effort: "low" });
    });

    it("keeps the effort default of the main session and of the flag", () => {
        const noEffort = main({ model: "claude-opus-5-5", effort: "default" });
        expect(
            requestedValues("claude", {}, claudeSession, noEffort).effort,
        ).toBe("default");
        expect(
            requestedValues(
                "claude",
                { effort: "default" },
                claudeSession,
                opus,
            ).effort,
        ).toBe("default");
    });

    it.each([
        ["a different harness", "codex", claudeSession],
        ["no marker", "claude", {}],
        ["more than one marker", "claude", { CLAUDECODE: "1", OPENCODE: "1" }],
    ] as const)(
        "does not read the main session with %s",
        (_, platform, env) => {
            expect(() => requestedValues(platform, {}, env, opus)).toThrow(
                /--model and --effort/,
            );
            expect(
                requestedValues(
                    platform,
                    { model: "m", effort: "default" },
                    env,
                    opus,
                ),
            ).toEqual({ model: "m", effort: "default" });
        },
    );

    it("names only the missing flag", () => {
        expect(() =>
            requestedValues(
                "claude",
                { effort: "high" },
                claudeSession,
                unread,
            ),
        ).toThrow(/Give --model\b/);
        expect(() =>
            requestedValues(
                "claude",
                { effort: "high" },
                claudeSession,
                unread,
            ),
        ).not.toThrow(/--effort/);
        expect(() =>
            requestedValues("claude", { model: "m" }, claudeSession, unread),
        ).toThrow(/Give --effort\b/);
    });
});

describe("valueWarnings", () => {
    const subagent = (model: string | null, effort = "unknown") =>
        ({
            id: "toolu_1",
            description: "Report exports",
            model,
            effort,
            steps: [],
            lastMessage: "",
        }) satisfies SubagentRecord;
    const record = (
        model: string | null,
        effort: string,
        subagents: SubagentRecord[] = [],
    ): RunRecord => ({
        platform: "claude",
        model,
        effort,
        steps: [],
        subagents,
        lastMessage: "",
        tokens: { input: 0, output: 0, cacheRead: 0, cacheWrite: 0 },
        costUsd: null,
        outcome: "completed",
    });
    const requested = { model: "claude-opus-5-5", effort: "high" };

    it("gives no warning for equal values", () => {
        expect(
            valueWarnings(
                "a/with_skill",
                requested,
                record("claude-opus-5-5", "high", [
                    subagent("claude-opus-5-5", "high"),
                ]),
            ),
        ).toEqual([]);
    });

    it("gives one line for each difference of the run and its subagents", () => {
        expect(
            valueWarnings(
                "a/with_skill",
                requested,
                record("claude-sonnet-5", "low", [
                    subagent("claude-haiku-4-5"),
                ]),
            ),
        ).toEqual([
            "WARNING a/with_skill: the model is claude-sonnet-5, not the requested claude-opus-5-5",
            "WARNING a/with_skill: the effort is low, not the requested high",
            'WARNING a/with_skill, subagent "Report exports": the model is claude-haiku-4-5, not the requested claude-opus-5-5',
        ]);
    });

    it("does not compare an unknown value or the requested effort default", () => {
        expect(
            valueWarnings(
                "a",
                requested,
                record(null, "unknown", [subagent(null)]),
            ),
        ).toEqual([]);
        expect(
            valueWarnings(
                "a",
                { model: "claude-opus-5-5", effort: "default" },
                record("claude-opus-5-5", "low"),
            ),
        ).toEqual([]);
    });
});
