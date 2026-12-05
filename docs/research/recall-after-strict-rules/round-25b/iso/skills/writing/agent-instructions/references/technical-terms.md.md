Blocking checklist:
1. "When a step needs the result of a later step, put the later step first. (blocking)" - none
2. "When a step or a procedure has a condition, write the condition before the action. (blocking)" - line 37: "Do not write the term or the glossary entry until the user gives approval."
3. "When a rule has no heading that gives its condition, put the rule in a section whose heading gives the condition. (blocking)" - none
4. "When you add a pointer or change the condition of a pointer, put the pointer in a section whose heading gives the condition. (blocking)" - line 12: "To find the text of a rule from its rule number, read `ste-rules.md`."; line 97: "\"When you count words\" in `ste-rules.md` tells when a colon stops a sentence"
5. "When a pointer is not a sentence, write the pointer as a sentence. (blocking)" - none
6. "When a pointer gives no condition to read its target, add the condition to the pointer, also when the heading gives the condition. (blocking)" - line 97: "\"When you count words\" in `ste-rules.md` tells when a colon stops a sentence"
7. "When a pointer names its target without a path, write the path. (blocking)" - none

File size: skills/writing/agent-instructions/references/technical-terms.md has 10,051 bytes. Limit: none, because "When you examine the file size" in loading-rules.md gives no limit for a reference file of a Skill.

Pointer conditions:
- Line 5, heading "Before you use this file": "If `SKILL.md` of this skill is not in your context window, read it before you use this file." The heading and the sentence give the condition.
- Line 12, heading "When you find the sources of technical words": "To find the text of a rule from its rule number, read `ste-rules.md`." The sentence gives the condition. The heading does not give it.
- Line 97, heading "Terms for text": "\"When you count words\" in `ste-rules.md` tells when a colon stops a sentence". The sentence and the heading give no condition to read the target.
- Pointers that name no file: none.

Findings:

- Rule: "When a step or a procedure has a condition, write the condition before the action. (blocking)"
- Text: "Do not write the term or the glossary entry until the user gives approval."
- Problem: In skills/writing/agent-instructions/references/technical-terms.md, line 37, step 3 gives the condition "until the user gives approval" after the action.
- Correction: "Before the user gives approval, do not write the term or the glossary entry."

- Rule: "When you add a pointer or change the condition of a pointer, put the pointer in a section whose heading gives the condition. (blocking)"
- Text: "To find the text of a rule from its rule number, read `ste-rules.md`."
- Problem: In skills/writing/agent-instructions/references/technical-terms.md, line 12, the pointer is under the heading "When you find the sources of technical words", which does not give the condition "find the text of a rule from its rule number".
- Correction: Put the pointer in a new section "## When you find the text of a rule from its rule number" with the sentence "When you find the text of a rule from its rule number, read `ste-rules.md`."

- Rule: "When you add a pointer or change the condition of a pointer, put the pointer in a section whose heading gives the condition. (blocking)"
- Text: "\"When you count words\" in `ste-rules.md` tells when a colon stops a sentence"
- Problem: In skills/writing/agent-instructions/references/technical-terms.md, line 97, the pointer is in a table cell under the topic heading "Terms for text", which gives no condition.
- Correction: Remove the pointer from the table cell. Add a section "## When you count the words of a sentence with a colon" with the sentence "When you count the words of a sentence with a colon, read \"When you count words\" in `ste-rules.md`."

- Rule: "When a pointer gives no condition to read its target, add the condition to the pointer, also when the heading gives the condition. (blocking)"
- Text: "\"When you count words\" in `ste-rules.md` tells when a colon stops a sentence"
- Problem: In skills/writing/agent-instructions/references/technical-terms.md, line 97, the pointer gives the subject of the target section but no condition for when to read it.
- Correction: "When you count the words of a sentence with a colon, read \"When you count words\" in `ste-rules.md`."

- Rule: "When a rule gives only the condition of its section heading again, remove that condition from the rule. A pointer is different, because it gives its condition. (advisory)"
- Text: "When the glossary gives a base-list term a different meaning, use the glossary meaning."
- Problem: In skills/writing/agent-instructions/references/technical-terms.md, line 29, the rule gives again the condition of its heading "When the glossary gives a different meaning".
- Correction: "Use the glossary meaning."

- Rule: "When a rule gives only the condition of its section heading again, remove that condition from the rule. A pointer is different, because it gives its condition. (advisory)"
- Text: "When a technical noun is not in the base list and not in the glossary, add a warning."
- Problem: In skills/writing/agent-instructions/references/technical-terms.md, line 33, the rule gives again the condition of its heading "When a technical noun is not in the base list or in the glossary".
- Correction: "Add a warning."
