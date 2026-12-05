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
- Text: "When you run the check script"
- Problem: In skills/writing/agent-instructions/SKILL.md, lines 113 to 147, the section has the condition heading "When you run the check script" and more than 3 rules (for example line 123 "Replace `<skill folder>` with the absolute path", line 124 "Save the output to a new file in a temporary folder", line 128 "stop the self-check and the reader test", and line 130 "Run it once for each file of the round"), and item 2 of "When the write job makes a SKILL.md or entry-file text" does not keep it, because it is not the numbered steps, a term, a pointer, or a section with only 1 or 2 rules.
- Correction: Move the section, with its 3 code blocks and its rules, to `references/check-script.md`, and keep in SKILL.md only "## When you run the check script" and the pointer "When you run the check script, read `references/check-script.md`."

- Rule: "When a section has a specified condition and 3 or more rules, move the section to a reference file. (advisory)"
- Text: "When two sources do not agree"
- Problem: In skills/writing/agent-instructions/SKILL.md, lines 61 to 85, the section has the condition heading "When two sources do not agree" and 3 or more rules (line 63 "Obey the higher tier.", the decision of each row of the table on lines 74 to 83, and line 85 "Write a warning that gives the case and the tier that you obeyed."), and item 2 of "When the write job makes a SKILL.md or entry-file text" does not keep it, because it is not the numbered steps, a term, a pointer, or a section with only 1 or 2 rules.
- Correction: Move the section, with the tier list and the table, to `references/source-conflicts.md`, and keep in SKILL.md only "## When two sources do not agree" and the pointer "When two sources do not agree, read `references/source-conflicts.md`."
