Blocking checklist:
1. "When a step needs the result of a later step, put the later step first. (blocking)" - none
2. "When a step or a procedure has a condition, write the condition before the action. (blocking)" - line 38: "Write a term in bold only when the glossary or the base list in `technical-terms.md` has it (rule 1.8)."
3. "When a rule has no heading that gives its condition, put the rule in a section whose heading gives the condition. (blocking)" - none
4. "When you add a pointer or change the condition of a pointer, put the pointer in a section whose heading gives the condition. (blocking)" - none
5. "When a pointer is not a sentence, write the pointer as a sentence. (blocking)" - none
6. "When a pointer gives no condition to read its target, add the condition to the pointer, also when the heading gives the condition. (blocking)" - none
7. "When a pointer names its target without a path, write the path. (blocking)" - none

File size:
- references/ste-rules.md: 12,612 bytes, 177 lines. Limit: none. `references/loading-rules.md` gives no limit for a reference file.

Text to move: none. The only move rule in the rule files of this reviewer is for a file that loads in each session. This reference file does not load in each session.

Moved text: none. The Changes line gives no moved section.

Pointer conditions (pointer list, references/ste-rules.md):
- Line 7: condition "If `SKILL.md` of this skill is not in your context window". Heading "Before you use this file" gives a condition. The second sentence is not a pointer.
- Line 11: examples of files for persons. They are not pointers.
- Line 27: condition "When you write a technical noun". Heading "When you select a technical noun" gives a condition.
- Line 30: condition "When the glossary and the base list have no noun for an item".
- Line 38: condition "only when the glossary or the base list in `technical-terms.md` has it". The condition comes after the action (see the finding).
- Line 75: conditions "For each multi-word noun with a glossary term" and "When you write "rule" in lowercase". Heading "When you write a sentence" gives a condition.
- Line 142: an example sentence in the table of word counts. It is not a pointer.

Pointers that name no file: none.

Findings:

- Rule: "When a step or a procedure has a condition, write the condition before the action. (blocking)"
- Text: "Write a term in bold only when the glossary or the base list in `technical-terms.md` has it (rule 1.8)."
- Problem: In references/ste-rules.md line 38, the condition "only when the glossary or the base list in `technical-terms.md` has it" comes after the action "Write a term in bold".
- Correction: "When the glossary or the base list in `technical-terms.md` has a term, you can write that term in bold. Do not write other terms in bold (rule 1.8). (script check)"
