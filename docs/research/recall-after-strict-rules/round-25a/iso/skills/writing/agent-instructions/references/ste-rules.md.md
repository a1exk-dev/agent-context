Blocking checklist:
1. "When a step needs the result of a later step, put the later step first. (blocking)" - none
2. "When a step or a procedure has a condition, write the condition before the action. (blocking)" - none
3. "When a rule has no heading that gives its condition, put the rule in a section whose heading gives the condition. (blocking)" - line 154: "When a step makes a visible change that you can undo, start the step with a condition, also when the heading gives a condition."; line 176: "Use no emphasis other than the signal word CAUTION."
4. "When you add a pointer or change the condition of a pointer, put the pointer in a section whose heading gives the condition. (blocking)" - none
5. "When a pointer is not a sentence, write the pointer as a sentence. (blocking)" - none
6. "When a pointer gives no condition to read its target, add the condition to the pointer, also when the heading gives the condition. (blocking)" - none
7. "When a pointer names its target without a path, write the path. (blocking)" - none

File size:
- skills/writing/agent-instructions/references/ste-rules.md: 12,612 bytes, 177 lines. Limit: none. The table in "When you examine the file size" in loading-rules.md gives no limit for a reference file.

Text to move:
- none. ste-rules.md is a reference file. The numbered list of "When the write job makes a SKILL.md or entry-file text" in loading-rules.md is for SKILL.md and entry-file text.

Moved text:
- none. The Changes line gives no moved section.

Pointer list of ste-rules.md:
- Line 7, "Before you use this file": "If `SKILL.md` of this skill is not in your context window, read it before you use this file." - pointer. The sentence and the heading give the condition.
- Line 7, "Before you use this file": "`SKILL.md` defines the terms, the tiers, and the end-of-run report." - not a pointer. It gives the cause of the previous pointer.
- Line 11, "When you use STE for text": "They are not applicable to text for persons, for example `README.md`, `CHANGELOG.md`, and commit messages." - not a pointer. The paths are examples.
- Line 27, "When you select a technical noun": "When you write a technical noun, use a noun from the glossary or from the base list in `technical-terms.md` (rule 1.8)." - pointer. The sentence and the heading give the condition.
- Line 30, "When you select a technical noun": "When the glossary and the base list have no noun for an item, do the steps in "When a technical noun is not in the base list or in the glossary" in `technical-terms.md`." - pointer. The sentence gives the condition.
- Line 38, "When you select a technical noun": "Write a term in bold only when the glossary or the base list in `technical-terms.md` has it (rule 1.8)." - pointer. The sentence gives the condition: a term in bold.
- Line 75, "When you write a sentence": "For each multi-word noun with a glossary term, obey "When a technical noun is not in the base list or in the glossary" in `technical-terms.md`." - pointer. The sentence gives the condition.
- Line 75, "When you write a sentence": "When you write "rule" in lowercase, read "When you write the word rule" in `technical-terms.md` for the two meanings." - pointer. The sentence gives the condition.
- Line 142, "When you count words": "Read references/review.md first." - not a pointer. It is an example sentence in the word-count table.

Pointers that name no file:
- none

Findings:

- Rule: "When a rule has no heading that gives its condition, put the rule in a section whose heading gives the condition. (blocking)"
- Text: "When a step makes a visible change that you can undo, start the step with a condition, also when the heading gives a condition."
- Problem: In skills/writing/agent-instructions/references/ste-rules.md, line 154 is under the heading "Before a step with a risk" (line 149), but line 153 tells that a visible step that you can undo has no risk, so the heading does not give the condition of this rule.
- Correction: Change the heading on line 149 to "## Before a step with a risk or a visible change".

- Rule: "When a rule has no heading that gives its condition, put the rule in a section whose heading gives the condition. (blocking)"
- Text: "Use no emphasis other than the signal word CAUTION."
- Problem: In skills/writing/agent-instructions/references/ste-rules.md, line 176 forbids all emphasis, for example bold or italic text, but its heading "When you write a word in capital letters" (line 174) gives only the condition for capital letters.
- Correction: Change the heading on line 174 to "## When you write emphasis or a word in capital letters".

- Rule: "When a rule gives only the condition of its section heading again, remove that condition from the rule. A pointer is different, because it gives its condition. (advisory)"
- Text: "In a safety list, write "do not" in each item that tells the reader not to do an action (rule 4.3)."
- Problem: In skills/writing/agent-instructions/references/ste-rules.md, line 110 gives again the condition of its heading "When you write a safety list" (line 108).
- Correction: "Write "do not" in each item that tells the reader not to do an action (rule 4.3)."

- Rule: "When a rule gives only the condition of its section heading again, remove that condition from the rule. A pointer is different, because it gives its condition. (advisory)"
- Text: "When you write a technical noun, use a noun from the glossary or from the base list in `technical-terms.md` (rule 1.8)."
- Problem: In skills/writing/agent-instructions/references/ste-rules.md, line 27 gives again the condition of its heading "When you select a technical noun" (line 25), and the sentence is a rule more than a pointer, because `technical-terms.md` is the source of the nouns.
- Correction: "Use a noun from the glossary or from the base list in `technical-terms.md` (rule 1.8)."

- Rule: "When a rule changes the usual work of an agent, add one short cause to the rule. (advisory)"
- Text: "When a step makes a visible change that you can undo, start the step with a condition, also when the heading gives a condition."
- Problem: In skills/writing/agent-instructions/references/ste-rules.md, line 154 tells the agent to repeat a condition that the heading already gives, but no sentence in the file gives the cause.
- Correction: "When a step makes a visible change that you can undo, start the step with a condition, also when the heading gives a condition, because other persons see the change before you can undo it."

- Rule: "When a rule changes the usual work of an agent, add one short cause to the rule. (advisory)"
- Text: "A name counts as its number of words, for example "Claude Code" counts as 2 words."
- Problem: In skills/writing/agent-instructions/references/ste-rules.md, line 124 changes the word count of rule 8.6, and line 124 tells only that the rule is stricter, not why the rule is necessary.
- Correction: Add one short cause after the sentence on line 124, for example "The check script counts each word of a name."

- Rule: "When text gives a fact that the code, the Git history, or a pointer target also gives, remove the text. (advisory)"
- Text: "These rules are applicable only to Agent instructions."
- Problem: In skills/writing/agent-instructions/references/ste-rules.md, line 11 gives again the scope that the pointer target `SKILL.md` gives on lines 14 to 18 and in "Files that are not Agent instructions" on lines 42 to 51.
- Correction: Remove the 2 sentences of line 11.

- Rule: "When a file and its pointer target give different facts or instructions for the same case, change the text so that the 2 files agree. (advisory)"
- Text: "Write a term in bold only when the glossary or the base list in `technical-terms.md` has it (rule 1.8)."
- Problem: In skills/writing/agent-instructions/references/ste-rules.md, line 38 permits bold only for glossary terms and base-list terms, but the pointer target `SKILL.md` writes its own terms in bold in "Terms in this skill" (lines 12 to 40), for example "write job" and "finding".
- Correction: "Write a term in bold only when the glossary, the base list in `technical-terms.md`, or "Terms in this skill" in `SKILL.md` has it (rule 1.8)."

- Rule: "When items are rules in no sequence, write the items as bullets. (advisory)"
- Text: "Write each glossary term in the same case as the glossary (rule 6.2)."
- Problem: In skills/writing/agent-instructions/references/ste-rules.md, the bullet on line 75 gives 4 or more rules in no sequence in one bullet: the case of a glossary term, a different word for a different meaning, multi-word nouns with a glossary term, and the exception for "rule".
- Correction: Write each rule of line 75 as a different bullet, for example "- Write each glossary term in the same case as the glossary (rule 6.2). A capital letter at the start of a sentence is permitted." and "- Exception: you can write the base-list term "rule" in lowercase with its base-list meaning, also when the glossary has the term "Rule"."
