Blocking checklist:
1. "When you select a term for an item, select a term that names no other item in the file (rule 1.11). (blocking)" - line 115: "Name the reference file only in this pointer, one time in the file."
2. "When you name an item again, use the term that you used the first time (rule 6.2). (blocking)" - none
3. "When a sentence without a word has 2 meanings, write that word (rule 4.2). (blocking)" - line 111: "When you make a reference file, write one pointer to the file that gives the condition to read the file."; line 150: "When you move a section, write in its old place only a heading that gives the condition and the pointer."
4. "When "with" can have two meanings in a sentence, write a different sentence (GR-2). (blocking)" - none
5. "When a pronoun, for example "it", "they", or "this", can refer to 2 or more items, write the noun in place of the pronoun (GR-3 and GR-4). (blocking)" - none
6. "When a sentence tells the reader to do an action, write the sentence in the imperative (rule 5.3). (blocking)" - none
7. "When you write "must", write it only in a condition or in a safety instruction (rule 5.3). (blocking)" - none
8. "When a sentence gives 2 instructions that do not occur at the same time, write 2 sentences (rule 5.2). (blocking)" - none
9. "When a note gives an instruction, a requirement, or a limit, move that text into a step or a rule (rule 5.5). (blocking)" - none
10. "When a note gives information that prevents damage, move that information into a CAUTION. (blocking)" - none
11. "When a step makes a visible change that you can undo, start the step with a condition, also when the heading gives a condition. (blocking)" - none
12. "When a step has a risk, put a safety instruction directly before the step, as a different list item (rule 7.1). (blocking)" - none
13. "When a task or a project file makes approval necessary for a step, start the step with that condition, also after a CAUTION. (blocking)" - none

File size:
- skills/writing/agent-instructions/references/loading-rules.md: 14,818 bytes, 177 lines. Limit: no limit. "When you examine the file size" in loading-rules.md gives limits only for entry files, `SKILL.md`, the glossary, `MEMORY.md`, and `docs/agents/` files. This file is a reference file of a Skill.

Findings:

- Rule: 1.11, "When you select a term for an item, select a term that names no other item in the file (rule 1.11). (blocking)"
- Text: "Name the reference file only in this pointer, one time in the file."
- Problem: In skills/writing/agent-instructions/references/loading-rules.md, line 111 uses "the file" for the reference file ("to read the file"), but line 115 uses "the file" for the file that contains the pointer, so one term names 2 items.
- Correction: Name the reference file only in this pointer, one time in the file that contains the pointer.

- Rule: 4.2, "When a sentence without a word has 2 meanings, write that word (rule 4.2). (blocking)"
- Text: "When you make a reference file, write one pointer to the file that gives the condition to read the file."
- Problem: In skills/writing/agent-instructions/references/loading-rules.md, line 111, the clause "that gives the condition" can refer to the pointer or to the file, so the sentence has 2 meanings.
- Correction: When you make a reference file, write one pointer to the file. In that pointer, give the condition to read the reference file.

- Rule: 4.2, "When a sentence without a word has 2 meanings, write that word (rule 4.2). (blocking)"
- Text: "When you move a section, write in its old place only a heading that gives the condition and the pointer."
- Problem: In skills/writing/agent-instructions/references/loading-rules.md, line 150, the sentence can mean that the heading gives the condition and the pointer, or that the old place has a heading and a pointer, so the sentence has 2 meanings.
- Correction: When you move a section, write only 2 items in its old place: a heading that gives the condition, and the pointer.

- Rule: 1.8, "When you write a technical noun, use a noun from the glossary or from the base list in `technical-terms.md` (rule 1.8). (advisory)"
- Text: "If the entry-file layout gives no copy of the text to a target platform, add a warning."
- Problem: In skills/writing/agent-instructions/references/loading-rules.md, line 44, the technical noun "entry-file layout" is not in the glossary or in the base list, and no text in the file defines it.
- Correction: If no entry file that a target platform loads gives the text, add a warning.
