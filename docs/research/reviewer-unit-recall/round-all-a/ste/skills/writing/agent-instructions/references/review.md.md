Blocking checklist:
1. "When you select a term for an item, select a term that names no other item in the file (rule 1.11). (blocking)" - none
2. "When you name an item again, use the term that you used the first time (rule 6.2). (blocking)" - none
3. "When a sentence without a word has 2 meanings, write that word (rule 4.2). (blocking)" - none
4. "When "with" can have two meanings in a sentence, write a different sentence (GR-2). (blocking)" - line 54: "Before review round 1, make one new round folder that is not in the project, with the command `mktemp -d`."
5. "When a pronoun, for example "it", "they", or "this", can refer to 2 or more items, write the noun in place of the pronoun (GR-3 and GR-4). (blocking)" - none
6. "When a sentence tells the reader to do an action, write the sentence in the imperative (rule 5.3). (blocking)" - line 411: "This tool call writes only one file."
7. "When you write "must", write it only in a condition or in a safety instruction (rule 5.3). (blocking)" - line 105: "because the tool calls must show each file that you read."; line 155: "because the command must show which reports the script examined."; line 346: "Put the check in a warning, and write that the user must run it."
8. "When a sentence gives 2 instructions that do not occur at the same time, write 2 sentences (rule 5.2). (blocking)" - none
9. "When a note gives an instruction, a requirement, or a limit, move that text into a step or a rule (rule 5.5). (blocking)" - none
10. "When a note gives information that prevents damage, move that information into a CAUTION. (blocking)" - none
11. "When a step makes a visible change that you can undo, start the step with a condition, also when the heading gives a condition. (blocking)" - none
12. "When a step has a risk, put a safety instruction directly before the step, as a different list item (rule 7.1). (blocking)" - none
13. "When a task or a project file makes approval necessary for a step, start the step with that condition, also after a CAUTION. (blocking)" - none

File size: skills/writing/agent-instructions/references/review.md has 49,320 bytes. loading-rules.md gives no file-size limit for a reference file.

- Rule: GR-2 "When "with" can have two meanings in a sentence, write a different sentence (GR-2). (blocking)"
- Text: "Before review round 1, make one new round folder that is not in the project, with the command `mktemp -d`."
- Problem: In skills/writing/agent-instructions/references/review.md line 54, "with the command `mktemp -d`" can tell how to make the folder, or it can describe the project.
- Correction: "Before review round 1, run the command `mktemp -d` to make one new round folder that is not in the project."

- Rule: 5.3 "When a sentence tells the reader to do an action, write the sentence in the imperative (rule 5.3). (blocking)"
- Text: "This tool call writes only one file."
- Problem: In skills/writing/agent-instructions/references/review.md line 411, the sentence gives a limit for the tool call of the reader, but it is not in the imperative.
- Correction: "Write only one file in this tool call."

- Rule: 5.3 "When you write "must", write it only in a condition or in a safety instruction (rule 5.3). (blocking)"
- Text: "because the tool calls must show each file that you read."
- Problem: In skills/writing/agent-instructions/references/review.md line 105, in the reviewer prompt, "must" is in a cause, not in a condition or a safety instruction.
- Correction: "Do not use `cd`, `*`, or a loop to read files, because then the tool calls do not show each file that you read."

- Rule: 5.3 "When you write "must", write it only in a condition or in a safety instruction (rule 5.3). (blocking)"
- Text: "because the command must show which reports the script examined."
- Problem: In skills/writing/agent-instructions/references/review.md line 155, "must" is in a cause, not in a condition or a safety instruction.
- Correction: "Do not use `*`, because then the command does not show which reports the script examined."

- Rule: 5.3 "When you write "must", write it only in a condition or in a safety instruction (rule 5.3). (blocking)"
- Text: "Put the check in a warning, and write that the user must run it."
- Problem: In skills/writing/agent-instructions/references/review.md line 346, "must" is in a sentence that is not a condition or a safety instruction.
- Correction: "Put the check in a warning. In that warning, tell the user to run the check."

- Rule: 1.8 "When you write a technical noun, use a noun from the glossary or from the base list in `technical-terms.md` (rule 1.8). (advisory)"
- Text: "This tie-break ranks no rules."
- Problem: In skills/writing/agent-instructions/references/review.md line 162, "tie-break" is a technical noun that is not in the base list of technical-terms.md, not in the glossary, and not in "Terms in this skill" in SKILL.md.
- Correction: "This item ranks no rules."

- Rule: 1.8 "When you write a technical noun, use a noun from the glossary or from the base list in `technical-terms.md` (rule 1.8). (advisory)"
- Text: "Give their identifiers to the runner of the project, for example with `--ids 3,7`."
- Problem: In skills/writing/agent-instructions/references/review.md line 333, "runner" is a technical noun that is not in the base list of technical-terms.md, not in the glossary, and not in "Terms in this skill" in SKILL.md.
- Correction: "Give their identifiers to the test script of the project, for example with `--ids 3,7`."
