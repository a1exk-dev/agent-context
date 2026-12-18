import { describe, expect, it } from "vitest";
import { releaseNotes } from "../../scripts/release-notes.ts";

describe("releaseNotes", () => {
    const entries = [
        {
            name: "only entry",
            changelog: [
                "# Changelog",
                "",
                "## [1.3.0] - 2026-11-01",
                "",
                "### Added",
                "",
                "- Add the search option ([#7](https://example.com/7))",
            ].join("\n"),
            expected: [
                "### Added",
                "",
                "- Add the search option ([#7](https://example.com/7))",
            ].join("\n"),
        },
        {
            name: "entry between 2 level-2 headings",
            changelog: [
                "# Changelog",
                "",
                "## Unreleased",
                "",
                "- Add the export option",
                "",
                "## [1.3.0] - 2026-11-01",
                "",
                "### Fixed",
                "",
                "- Fix the search order",
                "",
                "## [1.2.0] - 2026-09-01",
                "",
                "_Initial release._",
            ].join("\n"),
            expected: ["### Fixed", "", "- Fix the search order"].join("\n"),
        },
        {
            name: "version without an entry",
            changelog: [
                "# Changelog",
                "",
                "## [1.2.0] - 2026-09-01",
                "",
                "_Initial release._",
            ].join("\n"),
            expected: undefined,
        },
        { name: "no CHANGELOG.md", changelog: undefined, expected: undefined },
    ] as const;

    it.for(entries)("$name", ({ changelog, expected }) => {
        expect(releaseNotes(changelog, "1.3.0")).toBe(expected);
    });
});
