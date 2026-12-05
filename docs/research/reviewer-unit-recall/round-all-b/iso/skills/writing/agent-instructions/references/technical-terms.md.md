Blocking checklist:
1. "When a step needs the result of a later step, put the later step first. (blocking)" - none
2. "When a step or a procedure has a condition, write the condition before the action. (blocking)" - line 17: "When the edit job changes this skill, add a term to the base list only when most projects use the term in Agent instructions."; line 37: "Do not write the term or the glossary entry until the user gives approval."
3. "When a rule has no heading that gives its condition, put the rule in a section whose heading gives the condition. (blocking)" - none
4. "When you add a pointer or change the condition of a pointer, put the pointer in a section whose heading gives the condition. (blocking)" - line 97: ""When you count words" in `ste-rules.md` tells when a colon stops a sentence"
5. "When a pointer is not a sentence, write the pointer as a sentence. (blocking)" - none
6. "When a pointer gives no condition to read its target, add the condition to the pointer, also when the heading gives the condition. (blocking)" - line 97: ""When you count words" in `ste-rules.md` tells when a colon stops a sentence"
7. "When a pointer names its target without a path, write the path. (blocking)" - none

File size:
- references/technical-terms.md: 10,051 bytes, 182 lines. Limit: none. `references/loading-rules.md` gives no limit for a reference file.

Text to move: none. The only move rule in the rule files of this reviewer is for a file that loads in each session. This reference file does not load in each session.

Moved text: none. The Changes line gives no moved section.

Pointer conditions (pointer list, references/technical-terms.md):
- Line 5: condition "If `SKILL.md` of this skill is not in your context window". Heading "Before you use this file" gives a condition. The second sentence is not a pointer.
- Line 11: an example of a file for persons. It is not a pointer.
- Line 12: condition "To find the text of a rule from its rule number". Heading "When you find the sources of technical words" gives a condition.
- Line 36: not a pointer. It names a file to recommend.
- Lines 57 and 59: definitions in the base list. They are not pointers.
- Line 97: a pointer in the definition of "sentence". It gives no condition to read `ste-rules.md`, and its heading "Terms for text" gives no condition.

Pointers that name no file: none.

Findings:

- Rule: "When a step or a procedure has a condition, write the condition before the action. (blocking)"
- Text: "When the edit job changes this skill, add a term to the base list only when most projects use the term in Agent instructions."
- Problem: In references/technical-terms.md line 17, the condition "only when most projects use the term in Agent instructions" comes after the action "add a term to the base list".
- Correction: "When the edit job changes this skill and most projects use a term in Agent instructions, you can add the term to the base list. Do not add other terms."

- Rule: "When a step or a procedure has a condition, write the condition before the action. (blocking)"
- Text: "Do not write the term or the glossary entry until the user gives approval."
- Problem: In references/technical-terms.md line 37, the condition "until the user gives approval" comes after the action "Do not write the term or the glossary entry".
- Correction: "3. Before the user gives approval, do not write the term or the glossary entry."

- Rule: "When you add a pointer or change the condition of a pointer, put the pointer in a section whose heading gives the condition. (blocking)"
- Text: ""When you count words" in `ste-rules.md` tells when a colon stops a sentence"
- Problem: In references/technical-terms.md line 97, the pointer to `ste-rules.md` is in the section "Terms for text" under "Base list", and these topic headings give no condition.
- Correction: Remove the pointer from the table cell. If the pointer is necessary, put it in a section with a condition heading, for example under "## When you find the sources of technical words": "When you count the sentences of a text, read "When you count words" in `ste-rules.md`."

- Rule: "When a pointer gives no condition to read its target, add the condition to the pointer, also when the heading gives the condition. (blocking)"
- Text: ""When you count words" in `ste-rules.md` tells when a colon stops a sentence"
- Problem: In references/technical-terms.md line 97, the pointer tells which section of `ste-rules.md` gives the colon rule, but it does not tell when to read that section.
- Correction: "When you count the sentences of a text, read "When you count words" in `ste-rules.md`. That section tells when a colon stops a sentence."
