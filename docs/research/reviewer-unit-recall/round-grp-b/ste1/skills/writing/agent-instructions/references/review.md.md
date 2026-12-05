Blocking checklist:
1. "When you select a term for an item, select a term that names no other item in the file (rule 1.11). (blocking)" - none
2. "When you name an item again, use the term that you used the first time (rule 6.2). (blocking)" - line 268: "Read the files that the instruction tells you to read for this task."

File size: skills/writing/agent-instructions/references/review.md has 49,320 bytes and 456 lines. references/loading-rules.md gives no file-size limit for a reference file of a Skill.

Findings:

- Rule: 6.2 "When you name an item again, use the term that you used the first time (rule 6.2). (blocking)"
- Text: "Read the files that the instruction tells you to read for this task."
- Problem: In skills/writing/agent-instructions/references/review.md, the reader prompt names the files under test "the files of the readers" on lines 261, 265, and 266, but names the same item "the instruction" on lines 268, 282, 284 to 286, 289, and 290, and the confirmer prompt does the same on line 316.
- Correction: "Read the files that the files of the readers tell you to read for this task."

- Rule: 1.8 "When you write a technical noun, use a noun from the glossary or from the base list in `technical-terms.md` (rule 1.8). (advisory)"
- Text: "Read each file of the review target that is not in the Changes line only for context."
- Problem: In skills/writing/agent-instructions/references/review.md, line 104 of the reviewer prompt uses "context" alone, which the base list of references/technical-terms.md does not permit, and line 13 of the same file uses "context window" for a different item.
- Correction: "Read each file of the review target that is not in the Changes line only for information. Give no finding for these files."

- Rule: 1.8 "When you write a technical noun, use a noun from the glossary or from the base list in `technical-terms.md` (rule 1.8). (advisory)"
- Text: "Read the full text of each file only for context."
- Problem: In skills/writing/agent-instructions/references/review.md, line 108 of the reviewer prompt uses "context" alone, which the base list of references/technical-terms.md does not permit, and line 13 of the same file uses "context window" for a different item.
- Correction: "Read the full text of each file only for information."
