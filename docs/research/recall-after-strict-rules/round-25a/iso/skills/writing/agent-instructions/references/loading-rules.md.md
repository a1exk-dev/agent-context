Blocking checklist:
1. "When a step needs the result of a later step, put the later step first. (blocking)" - none
2. "When a step or a procedure has a condition, write the condition before the action. (blocking)" - line 59: "In the write job, use "When the write job makes a SKILL.md or entry-file text" for a file size that is more than the limit."; line 79: "Move this text only when a file-size rule in this file or the user tells you to move it."; line 168: "Move an extraction candidate only after the user gives approval."
3. "When a rule has no heading that gives its condition, put the rule in a section whose heading gives the condition. (blocking)" - none
4. "When you add a pointer or change the condition of a pointer, put the pointer in a section whose heading gives the condition. (blocking)" - none
5. "When a pointer is not a sentence, write the pointer as a sentence. (blocking)" - none
6. "When a pointer gives no condition to read its target, add the condition to the pointer, also when the heading gives the condition. (blocking)" - none
7. "When a pointer names its target without a path, write the path. (blocking)" - none

File size:
- skills/writing/agent-instructions/references/loading-rules.md: 14,818 bytes, 177 lines. Limit: none. The table in "When you examine the file size" gives no limit for a reference file of a Skill.

Text to move:
- None. The move rules in "When the write job makes a SKILL.md or entry-file text" are for a `SKILL.md` file and entry-file text. This file is a reference file.

Moved text:
- None. The Changes line gives no moved section.

Pointer conditions:
- Line 7, heading "Before you use this file": "If `SKILL.md` of this skill is not in your context window, read it before you use this file." The sentence and the heading give the condition.
- Line 28, heading "When you select a feature": "When you write a Manual-only Skill, read "When you write the folder and the frontmatter" in `agent-skills-spec.md`." The sentence and the heading give the condition.
- Line 114, heading "When the write job makes a SKILL.md or entry-file text": "Write the pointer as "When you put the text in sections and lists" in `plain-language-rules.md` tells you." The action "Write the pointer" gives the condition, and the heading gives the condition.
- Line 153, heading "When the edit job changes a SKILL.md or an entry file": "Write the pointer as "When you put the text in sections and lists" in `plain-language-rules.md` tells you." The action "Write the pointer" gives the condition, and the heading gives the condition.
- Line 175, heading "When the file is the glossary, MEMORY.md, or a Rule": "When the project has no glossary, give each term and its definition, as `technical-terms.md` tells you." The sentence and the heading give the condition.
- The other sentences in the pointer list for this file (lines 3, 7, 15, 16, 17, 27, 29, 31, 35, 38, 45, 52, 53, 63, 172, 175) name a file as an example, a location, or a subject. They are not pointers.

Pointers that name no file:
- None. The section names in quotation marks without a path (lines 59, 129, 133, 146, 165) are sections of this file.

Findings:

- Rule: "When a step or a procedure has a condition, write the condition before the action. (blocking)"
- Text: "In the write job, use "When the write job makes a SKILL.md or entry-file text" for a file size that is more than the limit."
- Problem: In skills/writing/agent-instructions/references/loading-rules.md line 59, the condition "for a file size that is more than the limit" comes after the action "use".
- Correction: "When the file size is more than the limit in the write job, use "When the write job makes a SKILL.md or entry-file text"."

- Rule: "When a step or a procedure has a condition, write the condition before the action. (blocking)"
- Text: "Move this text only when a file-size rule in this file or the user tells you to move it."
- Problem: In skills/writing/agent-instructions/references/loading-rules.md line 79, the condition "only when a file-size rule in this file or the user tells you to move it" comes after the action "Move this text".
- Correction: "When a file-size rule in this file or the user tells you to move this text, move it. In the other cases, keep this text in its file."

- Rule: "When a step or a procedure has a condition, write the condition before the action. (blocking)"
- Text: "Move an extraction candidate only after the user gives approval."
- Problem: In skills/writing/agent-instructions/references/loading-rules.md line 168, the condition "only after the user gives approval" comes after the action "Move an extraction candidate".
- Correction: "When the user gives approval for an extraction candidate, move that extraction candidate. Before the approval, do not move it."

- Rule: "When a rule gives only the condition of its section heading again, remove that condition from the rule. A pointer is different, because it gives its condition. (advisory)"
- Text: "When you find the target platforms, examine the project files for these signals:"
- Problem: In skills/writing/agent-instructions/references/loading-rules.md line 11, the rule gives again the condition of its heading "When you find the target platforms" on line 9.
- Correction: "Examine the project files for these signals:"

- Rule: "When a rule changes the usual work of an agent, add one short cause to the rule. (advisory)"
- Text: "Do not move text from a Rule."
- Problem: In skills/writing/agent-instructions/references/loading-rules.md lines 63 and 127, the rule stops the move rules of the same section for a Rule, but no file gives the cause.
- Correction: "Do not move text from a Rule, because the project adds the full text of a Rule to `AGENTS.md` or `CLAUDE.md`." If this is not the cause, write the correct cause, or add a warning that no file gives the cause.

- Rule: "When 2 parts of a file give different facts or instructions for the same case, change the text so that the 2 parts agree. (advisory)"
- Text: "This file gives the loading rules, which are tier 1, and the steps that use them."
- Problem: In skills/writing/agent-instructions/references/loading-rules.md line 3, the file says that its rules are tier 1, but lines 63 and 127 say that most rules that tell you to move text are tier 4.
- Correction: "This file gives the loading rules, which are tier 1, and the steps that use them. Most rules in this file that tell you to move text are tier 4."

- Rule: "When 2 parts of a file give different facts or instructions for the same case, change the text so that the 2 parts agree. (advisory)"
- Text: "For a Rule, use the file-size limit and the extraction recommendation of the entry file that contains its text."
- Problem: In skills/writing/agent-instructions/references/loading-rules.md line 177, the extraction recommendation applies to a Rule, and line 168 lets the author move an extraction candidate after approval, but lines 63 and 127 say "Do not move text from a Rule."
- Correction: "For a Rule, use the file-size limit of the entry file that contains its text. A section that contains Rule text is not an extraction candidate."
