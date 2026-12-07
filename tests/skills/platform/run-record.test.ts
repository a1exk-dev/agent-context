import { describe, expect, it } from "vitest";
import { hitUsageLimit } from "./run-record.ts";

describe("hitUsageLimit", () => {
    it("detects the usage-limit message in a stream-json result", () => {
        const raw = [
            '{"type":"system","subtype":"init"}',
            '{"type":"result","is_error":true,"result":"You\'ve hit your session limit · resets 9pm"}',
        ].join("\n");
        expect(hitUsageLimit(raw)).toBe(true);
    });

    it("detects the 5-hour limit message", () => {
        const raw =
            '{"type":"result","is_error":true,"result":"You\'ve hit your 5-hour limit · resets 2:40pm (Europe/Warsaw)"}';
        expect(hitUsageLimit(raw)).toBe(true);
    });

    it("passes a run without the message", () => {
        expect(hitUsageLimit('{"type":"result","result":"Done."}')).toBe(false);
    });
});
