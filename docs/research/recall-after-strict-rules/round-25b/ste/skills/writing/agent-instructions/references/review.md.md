Blocking checklist:
1. "When you select a term for an item, select a term that names no other item in the file (rule 1.11). (blocking)" - none
2. "When you name an item again, use the term that you used the first time (rule 6.2). (blocking)" - none
3. "When a sentence without a word has 2 meanings, write that word (rule 4.2). (blocking)" - none
4. "When "with" can have two meanings in a sentence, write a different sentence (GR-2). (blocking)" - none
5. "When a pronoun, for example "it", "they", or "this", can refer to 2 or more items, write the noun in place of the pronoun (GR-3 and GR-4). (blocking)" - line 435: "Write it as the Warnings part in `end-of-run-report.md` tells you."
6. "When a sentence tells the reader to do an action, write the sentence in the imperative (rule 5.3). (blocking)" - none
7. "When you write "must", write it only in a condition or in a safety instruction (rule 5.3). (blocking)" - line 105: "Do not use `cd`, `*`, or a loop to read files, because the tool calls must show each file that you read."; line 155: "Do not use `*`, because the command must show which reports the script examined."; line 346: "Put the check in a warning, and write that the user must run it."
8. "When a sentence gives 2 instructions that do not occur at the same time, write 2 sentences (rule 5.2). (blocking)" - none
9. "When a note gives an instruction, a requirement, or a limit, move that text into a step or a rule (rule 5.5). (blocking)" - none
10. "When a note gives information that prevents damage, move that information into a CAUTION. (blocking)" - none
11. "When a step makes a visible change that you can undo, start the step with a condition, also when the heading gives a condition. (blocking)" - none
12. "When a step has a risk, put a safety instruction directly before the step, as a different list item (rule 7.1). (blocking)" - none
13. "When a task or a project file makes approval necessary for a step, start the step with that condition, also after a CAUTION. (blocking)" - none

File sizes:
- skills/writing/agent-instructions/references/review.md: 49,320 bytes, 456 lines. Limit: no limit. loading-rules.md gives file-size limits only for entry files and `SKILL.md`, and agent-skills-spec.md gives the 500-line limit only for `SKILL.md`.

Text to move: none. The numbered list in "When the write job makes a SKILL.md or entry-file text" in loading-rules.md is for `SKILL.md` and entry-file text, and this file is a reference file.

Moved text: none. The Changes line gives "all" for this file and gives no moved section.

- Rule: "When a pronoun, for example "it", "they", or "this", can refer to 2 or more items, write the noun in place of the pronoun (GR-3 and GR-4). (blocking)"
- Text: "Write it as the Warnings part in `end-of-run-report.md` tells you."
- Problem: In skills/writing/agent-instructions/references/review.md line 435, "it" can refer to "the end-of-run report" or to "the warning about the checks that you did yourself" in the previous sentence.
- Correction: Write the warning as the Warnings part in `end-of-run-report.md` tells you.

- Rule: "When you write "must", write it only in a condition or in a safety instruction (rule 5.3). (blocking)"
- Text: "Do not use `cd`, `*`, or a loop to read files, because the tool calls must show each file that you read."
- Problem: In skills/writing/agent-instructions/references/review.md line 105 (reviewer prompt), "must" is in a cause clause, not in a condition or in a safety instruction.
- Correction: Do not use `cd`, `*`, or a loop to read files, because then the tool calls do not show each file that you read.

- Rule: "When you write "must", write it only in a condition or in a safety instruction (rule 5.3). (blocking)"
- Text: "Do not use `*`, because the command must show which reports the script examined."
- Problem: In skills/writing/agent-instructions/references/review.md line 155, "must" is in a cause clause, not in a condition or in a safety instruction.
- Correction: Do not use `*`, because then the command does not show which reports the script examined.

- Rule: "When you write "must", write it only in a condition or in a safety instruction (rule 5.3). (blocking)"
- Text: "Put the check in a warning, and write that the user must run it."
- Problem: In skills/writing/agent-instructions/references/review.md line 346, "must" gives a requirement to the user, not a condition or a safety instruction.
- Correction: Put the check in a warning. In the warning, tell the user to run the check.
