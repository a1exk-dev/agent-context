Blocking checklist:
1. "When the write job has Claude Code and Codex or OpenCode as target platforms, put the text for all target platforms in `AGENTS.md`. (blocking)" - none
2. "When `AGENTS.md` has the text for all target platforms, write in `CLAUDE.md` only the `@AGENTS.md` line and the lines for Claude Code alone. (blocking)" - none
3. "When the write job has one target platform, write only the entry file of that platform. (blocking)" - none
4. "When you move a section, keep its heading at the start of the moved section. (blocking)" - none
5. "When you move a section, write in its old place only a heading that gives the condition and the pointer. (blocking)" - none

File size:
- skills/writing/agent-instructions/references/review.md: 49,320 bytes, 456 lines. Limit: none, because "When you examine the file size" in `loading-rules.md` gives no limit for a reference file of a Skill.

Findings:

- Rule: "When you move texts with different conditions, put them in different reference files. (advisory)"
- Text: "After the reader test: the output tests and the manual checks"
- Problem: In skills/writing/agent-instructions/references/review.md, lines 322-366 are applicable only when the project has output tests or manual checks for the changed files (SKILL.md step 10, line 105), but the agent loads them with the self-check text through the pointer "Before the self-check, read `references/review.md`." on SKILL.md line 103.
- Correction: Move the sections "After the reader test: the output tests and the manual checks" and "When you run a manual check" without a change to `references/output-tests.md`. In SKILL.md step 10, write the pointer "After the reader test passes, read `references/output-tests.md`."

- Rule: "When you move texts with different conditions, put them in different reference files. (advisory)"
- Text: "When no subagent is available"
- Problem: In skills/writing/agent-instructions/references/review.md, lines 398-435 are applicable only when no tool starts a subagent or a new subagent also fails (line 400), but the agent loads them in each self-check through the pointer "Before the self-check, read `references/review.md`." on SKILL.md line 103.
- Correction: Move the section "When no subagent is available" without a change to `references/no-subagent.md`. In SKILL.md, write the pointer "When no tool starts a subagent, or a new subagent also fails, read `references/no-subagent.md`."
