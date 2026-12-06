import { describe, expect, it } from "vitest";
import { detectPlatform, withoutOtherMarkers } from "./detect.ts";

describe("detectPlatform", () => {
    it.each([
        [{ CLAUDECODE: "1" }, "claude"],
        [{ CODEX_THREAD_ID: "019a-thread" }, "codex"],
        [{ OPENCODE: "1" }, "opencode"],
    ])("selects the harness of exactly one marker %o", (env, platform) => {
        expect(detectPlatform(undefined, env)).toBe(platform);
    });

    it.each([
        {},
        { CLAUDECODE: "1", OPENCODE: "1" },
        { CLAUDECODE: "1", CODEX_THREAD_ID: "x", OPENCODE: "1" },
    ])("stops and names --platform for the markers %o", (env) => {
        expect(() => detectPlatform(undefined, env)).toThrow(/--platform/);
    });

    it("ignores a marker with a different value", () => {
        expect(() => detectPlatform(undefined, { CLAUDECODE: "0" })).toThrow(
            /--platform/,
        );
    });

    it.each(["claude", "codex", "opencode"])(
        "always selects --platform %s",
        (platform) => {
            expect(detectPlatform(platform, {})).toBe(platform);
            expect(
                detectPlatform(platform, { CLAUDECODE: "1", OPENCODE: "1" }),
            ).toBe(platform);
        },
    );

    it("refuses an unknown --platform value", () => {
        expect(() => detectPlatform("pi", { CLAUDECODE: "1" })).toThrow(
            /--platform must be claude, codex, or opencode/,
        );
    });
});

describe("withoutOtherMarkers", () => {
    it("removes the markers of the other harnesses only", () => {
        const env = {
            CLAUDECODE: "1",
            CODEX_THREAD_ID: "x",
            OPENCODE: "1",
            PATH: "/bin",
        };
        expect(withoutOtherMarkers("claude", env)).toEqual({
            CLAUDECODE: "1",
            PATH: "/bin",
        });
    });
});
