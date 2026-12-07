import {
    existsSync,
    mkdirSync,
    mkdtempSync,
    readFileSync,
    writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { join, relative } from "node:path";
import { describe, expect, it } from "vitest";
import type { RunRecord, Step } from "../../platform/run-record.ts";
import {
    collectRounds,
    graderInputs,
    HERE,
    mktempFolders,
    OUTPUT_TEST,
} from "./eval-lib.ts";
import { loadDecision } from "./run-load-test.ts";

// The text after the request of each output-test run (#211): no review
// rounds, and the reader test with its vote, which review.md skips for a list
// file (#284). The adapter forces the Skill, so the text does not name it.
const EVAL_TEXT =
    'This run is an output test of the skill, so do not do the review rounds of the self-check. Do not start a loading, ASD-STE100, or ISO 24495-1 reviewer or a confirmer for a reviewer, and do not do their review checks yourself. In place of the review rounds, make the round folder with `mktemp -d` and do the check in "After the last review round" of `references/review.md` on your changes. Then do the reader test with its vote, as `references/review.md` tells you. `references/review.md` skips the reader test for a list file. After each reader-test round, do the check in "After the last review round" on your corrections in place of a new review round.';

describe("OUTPUT_TEST", () => {
    it("tells an output-test run to skip the review rounds and do the reader test as review.md tells", () => {
        expect(OUTPUT_TEST).toBe(EVAL_TEXT);
    });
});

describe("loadDecision", () => {
    const call = (kind: "read" | "skill-load"): Step => ({
        kind,
        id: "",
        rawName: "",
        input: {},
        output: "",
        error: false,
    });
    const record = (steps: Step[]) => ({ steps }) as RunRecord;

    it("counts a skill-load step in the first 8 tool calls", () => {
        const steps = [...Array(7).fill(call("read")), call("skill-load")];
        expect(loadDecision(record(steps))).toBe(true);
    });

    it("does not count a skill-load step after 8 tool calls", () => {
        const steps = [...Array(8).fill(call("read")), call("skill-load")];
        expect(loadDecision(record(steps))).toBe(false);
    });
});

describe("collectRounds", () => {
    const shell = (command: string, output: string): Step => ({
        kind: "shell",
        id: "",
        rawName: "Bash",
        input: { command },
        output,
        error: false,
    });
    const record = (steps: Step[], subagent: Step[] = []) =>
        ({
            steps,
            subagents: [{ steps: subagent }],
        }) as RunRecord;

    it("finds the folders of the mktemp -d commands of the run and its subagents", () => {
        const run = record(
            [
                shell("mktemp -d", "/var/folders/T/tmp.Ab12\n"),
                shell("ls /var/folders/T/tmp.Ab12", "/var/folders/T/x\n"),
            ],
            [shell('R=$(mktemp -d) && echo "$R"', "/var/folders/T/tmp.Cd34")],
        );
        expect(mktempFolders(run)).toEqual([
            "/var/folders/T/tmp.Ab12",
            "/var/folders/T/tmp.Cd34",
        ]);
    });

    it("copies a round folder outside the TMPDIR and skips one inside it", () => {
        const root = mkdtempSync(join(tmpdir(), "rounds-"));
        const tmp = join(root, "tmp");
        const inside = join(tmp, "tmp.In");
        const outside = join(root, "tmp.Out");
        for (const dir of [inside, join(outside, "round-1")])
            mkdirSync(dir, { recursive: true });
        writeFileSync(join(outside, "round-1", "closed.md"), "1. yes\n");
        const outputs = join(root, "outputs");
        const run = record([
            shell("mktemp -d", inside),
            shell("mktemp -d", outside),
        ]);
        expect(collectRounds(run, tmp, outputs)).toEqual([outside]);
        expect(
            readFileSync(
                join(outputs, "rounds", "0", "round-1", "closed.md"),
                "utf8",
            ),
        ).toBe("1. yes\n");
        expect(existsSync(join(outputs, "rounds", "1"))).toBe(false);
    });
});

describe("graderInputs", () => {
    // A run folder with 2 changed files and the given overlay.
    function runFolder(overlay: string | null, changed: string[]): string {
        const root = mkdtempSync(join(tmpdir(), "grader-inputs-"));
        const runDir = join(root, "eval-x", "with_skill", "run-1");
        mkdirSync(runDir, { recursive: true });
        for (const rel of changed) {
            const path = join(runDir, "outputs", "files", rel);
            mkdirSync(join(path, ".."), { recursive: true });
            writeFileSync(path, "text\n");
        }
        writeFileSync(
            join(root, "eval-x", "eval_metadata.json"),
            JSON.stringify({ setup: { overlay } }),
        );
        return runDir;
    }

    it("gives the run files, each changed file, and the glossary of the starting project", () => {
        const runDir = runFolder(null, ["docs/b.md", "AGENTS.md"]);
        expect(graderInputs(runDir)).toEqual([
            join(runDir, "../../eval_metadata.json"),
            join(runDir, "script-grading.json"),
            join(runDir, "transcript.md"),
            join(runDir, "run-record.json"),
            join(runDir, "outputs/changes.diff"),
            join(runDir, "outputs/files/AGENTS.md"),
            join(runDir, "outputs/files/docs/b.md"),
            join(runDir, "outputs/report.md"),
            join(HERE, "project/CONTEXT.md"),
        ]);
    });

    it("gives the glossary of the overlay of the test", () => {
        const runDir = runFolder("fixtures/04-edit-context-md", []);
        expect(graderInputs(runDir).at(-1)).toBe(
            join(HERE, "fixtures/04-edit-context-md/CONTEXT.md"),
        );
    });

    it("gives the glossary that the run changed only 1 time", () => {
        const runDir = runFolder(null, ["CONTEXT.md"]);
        const inputs = graderInputs(runDir).map((path) =>
            relative(runDir, path),
        );
        expect(inputs.filter((path) => path.endsWith("CONTEXT.md"))).toEqual([
            "outputs/files/CONTEXT.md",
        ]);
    });

    const sample = join(
        HERE,
        "fixtures/sample-run/eval-05-edit-memory-md/with_skill/run-1",
    );

    it("gives each file of the Inputs section of grader.md, in its sequence", () => {
        const grader = readFileSync(join(HERE, "grader.md"), "utf8");
        const section = grader.split("## Inputs")[1]?.split("\n## ")[0] ?? "";
        const named = [...section.matchAll(/^- `([^`]+)`/gm)].map(
            (match) => match[1] ?? "",
        );
        // The bullet of each input: its path, the folder of its path, or
        // CONTEXT.md for the glossary outside the eval folder.
        const bullets = graderInputs(sample).map((path) => {
            const rel = relative(sample, path);
            return named.findIndex((name) =>
                name.endsWith("/")
                    ? rel.startsWith(name)
                    : rel === name ||
                      (rel.startsWith("../../../") &&
                          path.endsWith(`/${name}`)),
            );
        });
        expect(named).toEqual([
            "../../eval_metadata.json",
            "script-grading.json",
            "transcript.md",
            "run-record.json",
            "outputs/changes.diff",
            "outputs/files/",
            "outputs/report.md",
            "CONTEXT.md",
        ]);
        expect(bullets).toEqual([0, 1, 2, 3, 4, 5, 6, 7]);
    });

    it("gives run-record.json after transcript.md, for the quotes from the run record", () => {
        const inputs = graderInputs(sample).map((path) =>
            relative(sample, path),
        );
        expect(inputs[inputs.indexOf("transcript.md") + 1]).toBe(
            "run-record.json",
        );
    });

    it("gives only paths that exist in a sample run folder", () => {
        for (const path of graderInputs(sample)) {
            expect(existsSync(path), path).toBe(true);
        }
    });
});
