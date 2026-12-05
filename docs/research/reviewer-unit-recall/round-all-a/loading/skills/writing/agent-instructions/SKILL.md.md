Blocking checklist:
1. "When the write job has Claude Code and Codex or OpenCode as target platforms, put the text for all target platforms in `AGENTS.md`. (blocking)" - none
2. "When `AGENTS.md` has the text for all target platforms, write in `CLAUDE.md` only the `@AGENTS.md` line and the lines for Claude Code alone. (blocking)" - none
3. "When the write job has one target platform, write only the entry file of that platform. (blocking)" - none
4. "When you move a section, keep its heading at the start of the moved section. (blocking)" - none
5. "When you move a section, write in its old place only a heading that gives the condition and the pointer. (blocking)" - none

File size:
- skills/writing/agent-instructions/SKILL.md: 18,002 bytes. Limit: 20,000 bytes (loading-rules.md, "When you examine the file size"). The file has 152 lines. Limit: less than 500 lines (agent-skills-spec.md).

Findings:

- Rule: 1. "When a section has a specified condition and 3 or more rules, move the section to a reference file. (advisory)"
- Text: "When you run the check script"
- Problem: In skills/writing/agent-instructions/SKILL.md, lines 113 to 147, the section "When you run the check script" has a specified condition in its heading, 3 commands in code blocks, and more than 3 rules (for example lines 123, 124, 128, and 137), and the agent runs the check script only in the steps that references/review.md gives, so the section is not necessary in each task.
- Correction: Move the full section to the new reference file `references/check-script.md`, with its heading at the start. In SKILL.md, keep only the heading and this pointer: "## When you run the check script" and "When you run the check script, read `references/check-script.md`."

- Rule: 1. "When a section has a specified condition and 3 or more rules, move the section to a reference file. (advisory)"
- Text: "When two sources do not agree"
- Problem: In skills/writing/agent-instructions/SKILL.md, lines 61 to 85, the section "When two sources do not agree" has a specified condition in its heading and more than 3 rules (the tier rule on line 63, the 8 decisions of the table on lines 76 to 83, and the 2 rules on line 85), and it has more than 10 lines of decisions.
- Correction: Move the full section to the new reference file `references/source-conflicts.md`, with its heading at the start. In SKILL.md, keep only the heading and this pointer: "## When two sources do not agree" and "When two sources do not agree, read `references/source-conflicts.md`." Then change the references to "When two sources do not agree" in `SKILL.md` in step 5 of SKILL.md and on line 48 of references/end-of-run-report.md so that they name `references/source-conflicts.md`.

- Rule: 6. "When you make a reference file, write one pointer to the file that gives the condition to read the file. (advisory)"
- Text: "When a reviewer or the check script gives a finding, read `references/review.md`."
- Problem: In skills/writing/agent-instructions/SKILL.md, line 111 is a second pointer that tells the agent to read references/review.md, after the pointer "Before the self-check, read `references/review.md`." on line 103, and reviewers and the check script give findings only in the self-check and the reader test that references/review.md already controls.
- Correction: Remove the section "### When a reviewer gives a finding" (lines 109 to 111), and keep the pointer on line 103 as the one pointer to `references/review.md`.
