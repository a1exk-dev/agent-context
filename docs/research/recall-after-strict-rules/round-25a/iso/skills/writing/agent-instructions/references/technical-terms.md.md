Blocking checklist:
1. "When a step needs the result of a later step, put the later step first. (blocking)" - none
2. "When a step or a procedure has a condition, write the condition before the action. (blocking)" - line 17: "When the edit job changes this skill, add a term to the base list only when most projects use the term in Agent instructions."; line 37: "Do not write the term or the glossary entry until the user gives approval."
3. "When a rule has no heading that gives its condition, put the rule in a section whose heading gives the condition. (blocking)" - none
4. "When you add a pointer or change the condition of a pointer, put the pointer in a section whose heading gives the condition. (blocking)" - none
5. "When a pointer is not a sentence, write the pointer as a sentence. (blocking)" - none
6. "When a pointer gives no condition to read its target, add the condition to the pointer, also when the heading gives the condition. (blocking)" - none
7. "When a pointer names its target without a path, write the path. (blocking)" - none

File size:
- skills/writing/agent-instructions/references/technical-terms.md: 10,051 bytes, 182 lines. Limit: none. The table in "When you examine the file size" in loading-rules.md gives no limit for a reference file of a Skill.

Pointer conditions (pointer list of the check script for this file):
- Line 5, heading "Before you use this file": "If `SKILL.md` of this skill is not in your context window, read it before you use this file." - The heading and the sentence give the condition. Path given.
- Line 5, heading "Before you use this file": "`SKILL.md` defines the terms, the tiers, and the end-of-run report." - Not a pointer. It gives the cause of the previous pointer.
- Line 11, heading "When you find the sources of technical words": "They are not applicable to text for persons, for example `README.md`." - Not a pointer. `README.md` is an example.
- Line 12, heading "When you find the sources of technical words": "To find the text of a rule from its rule number, read `ste-rules.md`." - The sentence gives the condition. The heading gives a condition. Path given.
- Line 36, heading "When a technical noun is not in the base list or in the glossary": "If the project has no glossary, recommend a new `GLOSSARY.md` with a short structure: the term and its definition." - Not a pointer. It names a file to recommend, not a file to read.
- Line 57, heading "Agent terms": "A folder with a `SKILL.md` file." - Not a pointer. It is a definition.
- Line 59, heading "Agent terms": "An Agent instruction that a platform loads at the start of each session, for example `AGENTS.md`" - Not a pointer. It is a definition.
- Line 97, heading "Terms for text": "\"When you count words\" in `ste-rules.md` tells when a colon stops a sentence" - A reference to a different reference file that SKILL.md also points to. It gives the case for the reader: when a colon stops a sentence. Path given.

Pointers that name no file: none.

Text to move: none. This file is a reference file, not a SKILL.md or an entry file.

Findings:

- Rule: "When a step or a procedure has a condition, write the condition before the action. (blocking)"
- Text: "When the edit job changes this skill, add a term to the base list only when most projects use the term in Agent instructions."
- Problem: In skills/writing/agent-instructions/references/technical-terms.md, line 17, the condition "only when most projects use the term in Agent instructions" comes after the action "add a term to the base list".
- Correction: "When the edit job changes this skill and most projects use a term in Agent instructions, you can add that term to the base list. Do not add a different term."

- Rule: "When a step or a procedure has a condition, write the condition before the action. (blocking)"
- Text: "Do not write the term or the glossary entry until the user gives approval."
- Problem: In skills/writing/agent-instructions/references/technical-terms.md, line 37, the condition "until the user gives approval" comes after the action "Do not write the term or the glossary entry".
- Correction: "Before the user gives approval, do not write the term or the glossary entry."

- Rule: "When the agent must make a decision to obey a rule, add one short cause to the rule. (advisory)"
- Text: "When the edit job changes this skill, add a term to the base list only when most projects use the term in Agent instructions."
- Problem: In skills/writing/agent-instructions/references/technical-terms.md, line 17, the agent must decide whether most projects use a term, but the rule gives no cause for this limit.
- Correction: "When the edit job changes this skill and most projects use a term in Agent instructions, you can add that term to the base list, because the base list is applicable to each project."

- Rule: "When 2 parts of a file give different facts or instructions for the same case, change the text so that the 2 parts agree. (advisory)"
- Text: "It has no table that gives approved words for words that are not approved."
- Problem: In skills/writing/agent-instructions/references/technical-terms.md, line 13 tells that the base list has no table that gives approved words for words that are not approved, but the tables at lines 43, 67, 94, 146, 155, and 168 give a term next to the "Do not use" words that the term replaces.
- Correction: "It is not the dictionary of ASD-STE100. The "Do not use" column gives only examples of words that the base list does not permit for its terms."
