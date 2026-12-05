Blocking checklist:
1. "When a step needs the result of a later step, put the later step first. (blocking)" - line 65: "Except for the text that item 2 gives, move this text to a reference file:"
2. "When a step or a procedure has a condition, write the condition before the action. (blocking)" - line 59: "In the write job, use "When the write job makes a SKILL.md or entry-file text" for a file size that is more than the limit."
3. "When a rule has no heading that gives its condition, put the rule in a section whose heading gives the condition. (blocking)" - none
4. "When you add a pointer or change the condition of a pointer, put the pointer in a section whose heading gives the condition. (blocking)" - none
5. "When a pointer is not a sentence, write the pointer as a sentence. (blocking)" - none
6. "When a pointer gives no condition to read its target, add the condition to the pointer, also when the heading gives the condition. (blocking)" - line 114: "Write the pointer as "When you put the text in sections and lists" in `plain-language-rules.md` tells you."; line 153: "Write the pointer as "When you put the text in sections and lists" in `plain-language-rules.md` tells you."
7. "When a pointer names its target without a path, write the path. (blocking)" - none

File size: 14,818 bytes and 177 lines. Limit: loading-rules.md gives no file-size limit for a reference file.

- Rule: "When a step needs the result of a later step, put the later step first. (blocking)"
- Text: "Except for the text that item 2 gives, move this text to a reference file:"
- Problem: In skills/writing/agent-instructions/references/loading-rules.md line 65, item 1 needs the list of text to keep that item 2 (line 79) gives, but item 2 comes after item 1.
- Correction: Put the text of item 2 ("Keep this text in its file ...") as item 1, and start the next item with "Move the other text of these types to a reference file:".

- Rule: "When a step or a procedure has a condition, write the condition before the action. (blocking)"
- Text: "In the write job, use "When the write job makes a SKILL.md or entry-file text" for a file size that is more than the limit."
- Problem: In skills/writing/agent-instructions/references/loading-rules.md line 59, the condition "for a file size that is more than the limit" comes after the action.
- Correction: "When the file size is more than the limit in the write job, use "When the write job makes a SKILL.md or entry-file text"."

- Rule: "When a pointer gives no condition to read its target, add the condition to the pointer, also when the heading gives the condition. (blocking)"
- Text: "Write the pointer as "When you put the text in sections and lists" in `plain-language-rules.md` tells you."
- Problem: In skills/writing/agent-instructions/references/loading-rules.md line 114, the pointer to `plain-language-rules.md` gives no condition to read its target.
- Correction: "When you write this pointer, obey "When you put the text in sections and lists" in `plain-language-rules.md`."

- Rule: "When a pointer gives no condition to read its target, add the condition to the pointer, also when the heading gives the condition. (blocking)"
- Text: "Write the pointer as "When you put the text in sections and lists" in `plain-language-rules.md` tells you."
- Problem: In skills/writing/agent-instructions/references/loading-rules.md line 153, the pointer to `plain-language-rules.md` gives no condition to read its target.
- Correction: "When you write the pointer in the old place, obey "When you put the text in sections and lists" in `plain-language-rules.md`."

- Rule: "When items are rules in no sequence, write the items as bullets. (advisory)"
- Text: "When the user tells you clearly to write a feature that only one platform reads, write it."
- Problem: In skills/writing/agent-instructions/references/loading-rules.md line 31, one paragraph gives 7 rules in no sequence.
- Correction: Write each rule of line 31 as one bullet, for example "- When the user tells you clearly to write a feature that only one platform reads, write it." and "- For an `@path` line, put the line in `CLAUDE.md` after the `@AGENTS.md` line."
