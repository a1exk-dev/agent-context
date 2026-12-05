Blocking checklist:
1. "When a step needs the result of a later step, put the later step first. (blocking)" - none
2. "When a step or a procedure has a condition, write the condition before the action. (blocking)" - line 38: "Write a term in bold only when the glossary or the base list in `technical-terms.md` has it (rule 1.8)."
3. "When a rule has no heading that gives its condition, put the rule in a section whose heading gives the condition. (blocking)" - none
4. "When you add a pointer or change the condition of a pointer, put the pointer in a section whose heading gives the condition. (blocking)" - none
5. "When a pointer is not a sentence, write the pointer as a sentence. (blocking)" - none
6. "When a pointer gives no condition to read its target, add the condition to the pointer, also when the heading gives the condition. (blocking)" - none
7. "When a pointer names its target without a path, write the path. (blocking)" - none

File size:
- skills/writing/agent-instructions/references/ste-rules.md: 12,612 bytes, 177 lines. Limit: none. The table in "When you examine the file size" in loading-rules.md gives no limit for a reference file of a Skill.

Text to move:
- None. The file is a reference file. The move rules in loading-rules.md are for a SKILL.md file and for entry-file text. No section of the file is a moved section.

Pointer list:
- Line 7, "Before you use this file": "If `SKILL.md` of this skill is not in your context window, read it before you use this file." - pointer. The heading and the sentence give the condition.
- Line 7, "Before you use this file": "`SKILL.md` defines the terms, the tiers, and the end-of-run report." - not a pointer. The sentence gives the text of the target.
- Line 11, "When you use STE for text": "They are not applicable to text for persons, for example `README.md`, `CHANGELOG.md`, and commit messages." - not a pointer. The sentence gives example files.
- Line 27, "When you select a technical noun": "When you write a technical noun, use a noun from the glossary or from the base list in `technical-terms.md` (rule 1.8)." - pointer. The heading and the sentence give the condition.
- Line 30, "When you select a technical noun": "When the glossary and the base list have no noun for an item, do the steps in "When a technical noun is not in the base list or in the glossary" in `technical-terms.md`." - pointer. The heading and the sentence give the condition.
- Line 38, "When you select a technical noun": "Write a term in bold only when the glossary or the base list in `technical-terms.md` has it (rule 1.8)." - pointer. The heading and the sentence give the condition.
- Line 75, "When you write a sentence": "For each multi-word noun with a glossary term, obey "When a technical noun is not in the base list or in the glossary" in `technical-terms.md`." - pointer. The heading and the sentence give the condition.
- Line 75, "When you write a sentence": "When you write "rule" in lowercase, read "When you write the word rule" in `technical-terms.md` for the two meanings." - pointer. The heading and the sentence give the condition.
- Line 142, "When you count words": "Read references/review.md first." - not a pointer. The sentence is an example in the word-count table.

Pointers that name no file:
- None.

Findings:

- Rule: "When a step or a procedure has a condition, write the condition before the action. (blocking)"
- Text: "Write a term in bold only when the glossary or the base list in `technical-terms.md` has it (rule 1.8)."
- Problem: In skills/writing/agent-instructions/references/ste-rules.md, line 38, the rule gives the action "Write a term in bold" before its condition "only when the glossary or the base list in `technical-terms.md` has it".
- Correction: "When the glossary and the base list in `technical-terms.md` do not have a term, do not write the term in bold (rule 1.8)."

- Rule: "When 2 parts of a file give different facts or instructions for the same case, change the text so that the 2 parts agree. (advisory)"
- Text: "Change a "should" or a "may" to MUST, CAN, or a condition that you write in the sentence."
- Problem: In skills/writing/agent-instructions/references/ste-rules.md, line 60 tells the author to change each "should" to MUST, but line 88 permits "must" only in a condition or in a safety instruction, so the 2 lines give different instructions for a "should" in a usual step.
- Correction: "Change a "should" to the imperative, or to MUST in a condition or in a safety instruction. Change a "may" to CAN or to a condition that you write in the sentence."

- Rule: "When a rule changes the usual work of an agent, add one short cause to the rule. (advisory)"
- Text: "When a step makes a visible change that you can undo, start the step with a condition, also when the heading gives a condition."
- Problem: In skills/writing/agent-instructions/references/ste-rules.md, line 154, the rule makes a condition necessary for each visible step that the author can undo, also under a heading with a condition, but the rule gives no cause.
- Correction: "When a step makes a visible change that you can undo, start the step with a condition, also when the heading gives a condition, because other persons see the change before the user can stop it."
