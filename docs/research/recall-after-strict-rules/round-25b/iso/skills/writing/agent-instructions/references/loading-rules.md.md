Blocking checklist:
1. "When a step needs the result of a later step, put the later step first. (blocking)" - none
2. "When a step or a procedure has a condition, write the condition before the action. (blocking)" - line 59: "In the write job, use "When the write job makes a SKILL.md or entry-file text" for a file size that is more than the limit."; line 79: "Move this text only when a file-size rule in this file or the user tells you to move it."; line 168: "Move an extraction candidate only after the user gives approval."
3. "When a rule has no heading that gives its condition, put the rule in a section whose heading gives the condition. (blocking)" - none
4. "When you add a pointer or change the condition of a pointer, put the pointer in a section whose heading gives the condition. (blocking)" - none
5. "When a pointer is not a sentence, write the pointer as a sentence. (blocking)" - none
6. "When a pointer gives no condition to read its target, add the condition to the pointer, also when the heading gives the condition. (blocking)" - none
7. "When a pointer names its target without a path, write the path. (blocking)" - none

Findings for the blocking checklist:

- Rule: "When a step or a procedure has a condition, write the condition before the action. (blocking)"
- Text: "In the write job, use "When the write job makes a SKILL.md or entry-file text" for a file size that is more than the limit."
- Problem: In skills/writing/agent-instructions/references/loading-rules.md line 59, the condition "for a file size that is more than the limit" comes after the action "use".
- Correction: When the file size is more than the limit in the write job, use "When the write job makes a SKILL.md or entry-file text". When the file size is more than the limit in the edit job, use "When the edit job changes a SKILL.md or an entry file".

- Rule: "When a step or a procedure has a condition, write the condition before the action. (blocking)"
- Text: "Move this text only when a file-size rule in this file or the user tells you to move it."
- Problem: In skills/writing/agent-instructions/references/loading-rules.md line 79 (item 2 of "When the write job makes a SKILL.md or entry-file text"), the condition "only when a file-size rule in this file or the user tells you to move it" comes after the action "Move this text".
- Correction: When a file-size rule in this file or the user tells you to move this text, move it. In the other cases, keep it.

- Rule: "When a step or a procedure has a condition, write the condition before the action. (blocking)"
- Text: "Move an extraction candidate only after the user gives approval."
- Problem: In skills/writing/agent-instructions/references/loading-rules.md line 168 (step 4 of "When you recommend text to move"), the condition "only after the user gives approval" comes after the action "Move an extraction candidate".
- Correction: After the user gives approval for an extraction candidate, move that extraction candidate. Before the approval, do not move it.

Findings for the other rules:

- Rule: "When a rule gives only the condition of its section heading again, remove that condition from the rule. A pointer is different, because it gives its condition. (advisory)"
- Text: "When you find the target platforms, examine the project files for these signals:"
- Problem: In skills/writing/agent-instructions/references/loading-rules.md line 11, the rule gives again the condition of its heading "When you find the target platforms" on line 9.
- Correction: Examine the project files for these signals:

- Rule: "When items are steps in a sequence, write the items as a numbered list. (advisory)"
- Text: "After you move the text, examine the file size:"
- Problem: In skills/writing/agent-instructions/references/loading-rules.md lines 117 to 123, the items "move that section", "Move the largest section first. When the file is not more than each limit, stop.", and "If the file is still more than a limit, add a warning." are steps in a sequence, but they are bullets.
- Correction: Write the 3 items after "After you move the text, examine the file size:" as a numbered list 1 to 3, and keep the Pass and Fail lines under item 1.

- Rule: "When a rule changes the usual work of an agent, add one short cause to the rule. (advisory)"
- Text: "When the write job has Claude Code and Codex or OpenCode as target platforms, put the text for all target platforms in `AGENTS.md`."
- Problem: In skills/writing/agent-instructions/references/loading-rules.md line 35, the rule changes where an agent usually writes text for Claude Code, but the rule and its pointer targets give no cause.
- Correction: When the write job has Claude Code and Codex or OpenCode as target platforms, put the text for all target platforms in `AGENTS.md`, because Codex and OpenCode read `AGENTS.md`, and Claude Code reads it through the `@AGENTS.md` line in `CLAUDE.md`.

- Rule: "When text gives a fact that the code, the Git history, or a pointer target also gives, remove the text. (advisory)"
- Text: "The Agent Skills specification is not applicable to a Rule."
- Problem: In skills/writing/agent-instructions/references/loading-rules.md line 177, the sentence gives a fact that the pointer target skills/writing/agent-instructions/SKILL.md line 70 also gives: "For an Agent instruction that is not a Skill, the Agent Skills specification is not applicable."
- Correction: Remove the sentence "The Agent Skills specification is not applicable to a Rule."

File size:
- skills/writing/agent-instructions/references/loading-rules.md: 14,818 bytes, 177 lines. Limit: none, because the table in "When you examine the file size" gives no limit for a reference file.

Pointer list (skills/writing/agent-instructions/references/loading-rules.md):
- Line 3 "They are not applicable to other files, for example `README.md` or `.claude/settings.json`." - not a pointer (examples of files).
- Line 7 "If `SKILL.md` of this skill is not in your context window, read it before you use this file." - pointer; the heading "Before you use this file" and the sentence give the condition.
- Line 7 "`SKILL.md` defines the terms, the tiers, and the end-of-run report." - not a pointer.
- Lines 15 to 17 (signal table) - not pointers.
- Line 27 - not a pointer.
- Line 28 "When you write a Manual-only Skill, read "When you write the folder and the frontmatter" in `agent-skills-spec.md`." - pointer; the sentence gives the condition, and the heading "When you select a feature" gives a condition.
- Lines 29 and 31 - not pointers (places to write a line).
- Lines 35, 38, 45, 52, 53, and 63 - not pointers.
- Line 114 "Write the pointer as "When you put the text in sections and lists" in `plain-language-rules.md` tells you." - reference to a file that SKILL.md also points to; the sentence gives the condition (when you write the pointer), and the heading gives a condition.
- Line 153 (same sentence as line 114) - the sentence gives the condition, and the heading "When the edit job changes a SKILL.md or an entry file" gives a condition.
- Lines 172 and 175 (`MEMORY.md`) - not pointers.
- Line 175 "When the project has no glossary, give each term and its definition, as `technical-terms.md` tells you." - pointer; the sentence gives the condition.

Pointers that name no file: none.

Text to move: none, because the file is a reference file, not a SKILL.md file or entry-file text.

Moved text that does not obey loading-rules.md: none.
