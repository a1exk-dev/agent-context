Blocking checklist:
1. "When a step needs the result of a later step, put the later step first. (blocking)" - none
2. "When a step or a procedure has a condition, write the condition before the action. (blocking)" - line 59: "In the write job, use "When the write job makes a SKILL.md or entry-file text" for a file size that is more than the limit."; line 79: "Move this text only when a file-size rule in this file or the user tells you to move it."; line 168: "Move an extraction candidate only after the user gives approval."
3. "When a rule has no heading that gives its condition, put the rule in a section whose heading gives the condition. (blocking)" - none
4. "When you add a pointer or change the condition of a pointer, put the pointer in a section whose heading gives the condition. (blocking)" - none
5. "When a pointer is not a sentence, write the pointer as a sentence. (blocking)" - none
6. "When a pointer gives no condition to read its target, add the condition to the pointer, also when the heading gives the condition. (blocking)" - none
7. "When a pointer names its target without a path, write the path. (blocking)" - none

File size:
- references/loading-rules.md: 14,818 bytes, 177 lines. Limit: none. This file gives no limit for a reference file.

Text to move: none. The only move rule in the rule files of this reviewer is for a file that loads in each session. This reference file does not load in each session.

Moved text: none. The Changes line gives no moved section.

Pointer conditions (pointer list, references/loading-rules.md):
- Line 3: examples of files. They are not pointers.
- Line 7: condition "If `SKILL.md` of this skill is not in your context window". Heading "Before you use this file" gives a condition. The second sentence is not a pointer.
- Lines 15 to 17: table cells that give signals. They are not pointers.
- Line 27: not a pointer. It names files that the agent does not write.
- Line 28: condition "When you write a Manual-only Skill". Heading "When you select a feature" gives a condition.
- Lines 29 to 45: the sentences name entry files that the agent writes. They are not pointers.
- Lines 52 and 53: table cells that give file-size limits. They are not pointers.
- Line 63: not a pointer.
- Line 114: the sentence is under item 6 "When you make a reference file, write one pointer to the file". The condition is the time when you write the pointer. Heading "When the write job makes a SKILL.md or entry-file text" gives a condition.
- Line 153: the sentence is under "When you move a section, write in its old place only a heading that gives the condition and the pointer." The condition is the time when you write the pointer. Heading "When the edit job changes a SKILL.md or an entry file" gives a condition.
- Line 172: not a pointer.
- Line 175: condition "When the project has no glossary" for the pointer to `technical-terms.md`. Heading "When the file is the glossary, MEMORY.md, or a Rule" gives a condition.

Pointers that name no file: none.

Findings:

- Rule: "When a step or a procedure has a condition, write the condition before the action. (blocking)"
- Text: "In the write job, use "When the write job makes a SKILL.md or entry-file text" for a file size that is more than the limit."
- Problem: In references/loading-rules.md line 59, the condition "for a file size that is more than the limit" comes after the action "use".
- Correction: "When the file size is more than the limit, do these steps. In the write job, use "When the write job makes a SKILL.md or entry-file text". In the edit job, use "When the edit job changes a SKILL.md or an entry file"."

- Rule: "When a step or a procedure has a condition, write the condition before the action. (blocking)"
- Text: "Move this text only when a file-size rule in this file or the user tells you to move it."
- Problem: In references/loading-rules.md line 79, the condition "only when a file-size rule in this file or the user tells you to move it" comes after the action "Move this text".
- Correction: "When a file-size rule in this file or the user tells you to move this text, move it. In the other cases, do not move it."

- Rule: "When a step or a procedure has a condition, write the condition before the action. (blocking)"
- Text: "Move an extraction candidate only after the user gives approval."
- Problem: In references/loading-rules.md line 168, the condition "only after the user gives approval" comes after the action "Move an extraction candidate".
- Correction: "4. When the user gives approval for an extraction candidate, move it. Before the approval, do not move it."

- Rule: "When 2 parts of a file give different facts or instructions for the same case, change the text so that the 2 parts agree. (advisory)"
- Text: "When the write job has one target platform, write only the entry file of that platform."
- Problem: In references/loading-rules.md, line 41 tells the agent to write only `CLAUDE.md` when Claude Code is the only target platform, but line 25 tells the agent to write only features that Codex, OpenCode, and Claude Code all read, "also when Claude Code is the only target platform, because the project can add a target platform later".
- Correction: Make the 2 rules agree. For example, on line 25 write: "This rule is also applicable when Claude Code is the only target platform, because the project can add a target platform later. The entry file of the target platform is an exception, as "When you write or edit an entry file" tells you."
