Blocking checklist:
1. "When the write job has Claude Code and Codex or OpenCode as target platforms, put the text for all target platforms in `AGENTS.md`. (blocking)" - none
2. "When `AGENTS.md` has the text for all target platforms, write in `CLAUDE.md` only the `@AGENTS.md` line and the lines for Claude Code alone. (blocking)" - none
3. "When the write job has one target platform, write only the entry file of that platform. (blocking)" - none
4. "When you move a section, keep its heading at the start of the moved section. (blocking)" - none
5. "When you move a section, write in its old place only a heading that gives the condition and the pointer. (blocking)" - none

File sizes:
- skills/writing/agent-instructions/SKILL.md: 18,002 bytes, limit 20,000 bytes (loading-rules.md, "When you examine the file size"). 151 lines, limit less than 500 lines (agent-skills-spec.md, "When you write the body").

Findings:

- Rule: "When a section has a specified condition and 3 or more rules, move the section to a reference file. (advisory)"
- Text: "## When two sources do not agree"
- Problem: In skills/writing/agent-instructions/SKILL.md, lines 61 to 85, the heading gives a condition, and the section gives more than 3 rules ("Obey the higher tier", the 8 decisions of the table on lines 74 to 83, and the 2 rules on line 85), so the agent loads 25 lines in each use of the Skill, also when no two sources disagree.
- Correction: Move lines 63 to 85 without a change to `references/source-conflicts.md`, which starts with "## When two sources do not agree". In SKILL.md, keep only "## When two sources do not agree" and "When two sources do not agree, read `references/source-conflicts.md`." Then change the 2 sentences on line 48 of `references/end-of-run-report.md` that name the table "in `SKILL.md`" so that they name `references/source-conflicts.md`.

- Rule: "When a section has a specified condition and 3 or more rules, move the section to a reference file. (advisory)"
- Text: "## When you run the check script"
- Problem: In skills/writing/agent-instructions/SKILL.md, lines 113 to 147, the heading gives a condition, and the section gives more than 3 rules (for example lines 123 to 128 and lines 136 to 147), so the agent loads 35 lines of script use in each use of the Skill, also in tasks that run no check script.
- Correction: Move lines 115 to 147 without a change to `references/check-script.md`, which starts with "## When you run the check script". In SKILL.md, keep only "## When you run the check script" and "When you run the check script, read `references/check-script.md`." Then change each sentence in `references/review.md` that names "When you run the check script" in `SKILL.md` so that it names `references/check-script.md`.
