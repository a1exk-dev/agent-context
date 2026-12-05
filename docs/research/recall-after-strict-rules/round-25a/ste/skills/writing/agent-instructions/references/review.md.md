Blocking checklist:
1. "When you select a term for an item, select a term that names no other item in the file (rule 1.11). (blocking)" - none
2. "When you name an item again, use the term that you used the first time (rule 6.2). (blocking)" - none
3. "When a sentence without a word has 2 meanings, write that word (rule 4.2). (blocking)" - line 108: "Read the full text of each file only for context."
4. "When "with" can have two meanings in a sentence, write a different sentence (GR-2). (blocking)" - none
5. "When a pronoun, for example "it", "they", or "this", can refer to 2 or more items, write the noun in place of the pronoun (GR-3 and GR-4). (blocking)" - none
6. "When a sentence tells the reader to do an action, write the sentence in the imperative (rule 5.3). (blocking)" - line 445: "The main agent obeys this section."
7. "When you write "must", write it only in a condition or in a safety instruction (rule 5.3). (blocking)" - line 105: "Do not use `cd`, `*`, or a loop to read files, because the tool calls must show each file that you read."; line 155: "Do not use `*`, because the command must show which reports the script examined."
8. "When a sentence gives 2 instructions that do not occur at the same time, write 2 sentences (rule 5.2). (blocking)" - none
9. "When a note gives an instruction, a requirement, or a limit, move that text into a step or a rule (rule 5.5). (blocking)" - none
10. "When a note gives information that prevents damage, move that information into a CAUTION. (blocking)" - none
11. "When a step makes a visible change that you can undo, start the step with a condition, also when the heading gives a condition. (blocking)" - none
12. "When a step has a risk, put a safety instruction directly before the step, as a different list item (rule 7.1). (blocking)" - none
13. "When a task or a project file makes approval necessary for a step, start the step with that condition, also after a CAUTION. (blocking)" - none

File sizes:
- skills/writing/agent-instructions/references/review.md: 49,320 bytes, 456 lines. Limit: none, because "When you examine the file size" in loading-rules.md gives no limit for a reference file.

Text to move: none. The file is a reference file, and the Changes line gives no moved section.

Findings:

- Rule: 4.2 "When a sentence without a word has 2 meanings, write that word (rule 4.2). (blocking)"
- Text: "Read the full text of each file only for context."
- Problem: In skills/writing/agent-instructions/references/review.md, line 108 (reviewer prompt), the sentence tells the reviewer to read all text of each file only for context, so it can also mean that the sections under review are only for context, because the words that limit "only for context" to the other text are missing.
- Correction: "Read the full text of each file. Use the text that is not in a section under review only for context."

- Rule: 5.3 "When a sentence tells the reader to do an action, write the sentence in the imperative (rule 5.3). (blocking)"
- Text: "The main agent obeys this section."
- Problem: In skills/writing/agent-instructions/references/review.md, line 445, the sentence tells the reader (the main agent) to obey the section, but it is a statement and not an imperative.
- Correction: "When you are the main agent, obey this section."

- Rule: 5.3 "When you write "must", write it only in a condition or in a safety instruction (rule 5.3). (blocking)"
- Text: "Do not use `cd`, `*`, or a loop to read files, because the tool calls must show each file that you read."
- Problem: In skills/writing/agent-instructions/references/review.md, line 105 (reviewer prompt), "must" is in a cause clause, which is not a condition and not a safety instruction.
- Correction: "Do not use `cd`, `*`, or a loop to read files. Then the tool calls show each file that you read."

- Rule: 5.3 "When you write "must", write it only in a condition or in a safety instruction (rule 5.3). (blocking)"
- Text: "Do not use `*`, because the command must show which reports the script examined."
- Problem: In skills/writing/agent-instructions/references/review.md, line 155, "must" is in a cause clause, which is not a condition and not a safety instruction.
- Correction: "Do not use `*`. Then the command shows which reports the script examined."

- Rule: 1.8 "When you write a technical noun, use a noun from the glossary or from the base list in `technical-terms.md` (rule 1.8). (advisory)"
- Text: "Give their identifiers to the runner of the project, for example with `--ids 3,7`."
- Problem: In skills/writing/agent-instructions/references/review.md, line 333, the technical noun "runner" is not in the base list of technical-terms.md, and this file does not define it.
- Correction: "Give their identifiers to the test script of the project, for example with `--ids 3,7`."
