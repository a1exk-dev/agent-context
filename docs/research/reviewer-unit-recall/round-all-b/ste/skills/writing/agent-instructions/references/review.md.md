Blocking checklist:
1. "When you select a term for an item, select a term that names no other item in the file (rule 1.11). (blocking)" - none
2. "When you name an item again, use the term that you used the first time (rule 6.2). (blocking)" - none
3. "When a sentence without a word has 2 meanings, write that word (rule 4.2). (blocking)" - line 241: "A problem of the script does not make the round fail."
4. "When "with" can have two meanings in a sentence, write a different sentence (GR-2). (blocking)" - none
5. "When a pronoun, for example "it", "they", or "this", can refer to 2 or more items, write the noun in place of the pronoun (GR-3 and GR-4). (blocking)" - none
6. "When a sentence tells the reader to do an action, write the sentence in the imperative (rule 5.3). (blocking)" - line 344: "The test driver starts the session, sends the request of the check, and gives the answers that the check gives."
7. "When you write "must", write it only in a condition or in a safety instruction (rule 5.3). (blocking)" - line 105: "because the tool calls must show each file that you read."; line 155: "because the command must show which reports the script examined."; line 346: "Put the check in a warning, and write that the user must run it."
8. "When a sentence gives 2 instructions that do not occur at the same time, write 2 sentences (rule 5.2). (blocking)" - none
9. "When a note gives an instruction, a requirement, or a limit, move that text into a step or a rule (rule 5.5). (blocking)" - none
10. "When a note gives information that prevents damage, move that information into a CAUTION. (blocking)" - none
11. "When a step makes a visible change that you can undo, start the step with a condition, also when the heading gives a condition. (blocking)" - none
12. "When a step has a risk, put a safety instruction directly before the step, as a different list item (rule 7.1). (blocking)" - none
13. "When a task or a project file makes approval necessary for a step, start the step with that condition, also after a CAUTION. (blocking)" - none

File size: 49320 bytes, 456 lines. Limit: none. "When you examine the file size" in loading-rules.md gives no limit for a reference file.

- Rule: 4.2 "When a sentence without a word has 2 meanings, write that word (rule 4.2). (blocking)"
- Text: "A problem of the script does not make the round fail."
- Problem: In /home/a1exk/Projects/agent-context-297/skills/writing/agent-instructions/references/review.md line 241, "a problem of the script" can mean a problem that the script finds in a reader report or a defect in the script itself.
- Correction: A problem that the script finds does not make the round fail.

- Rule: 5.3 "When a sentence tells the reader to do an action, write the sentence in the imperative (rule 5.3). (blocking)"
- Text: "The test driver starts the session, sends the request of the check, and gives the answers that the check gives."
- Problem: In /home/a1exk/Projects/agent-context-297/skills/writing/agent-instructions/references/review.md line 344, the sentence tells the reader, who is the test driver, to do actions, but it is a statement and not an imperative.
- Correction: As the test driver, start the session and send the request of the check. Then give the answers that the check gives.

- Rule: 5.3 "When you write "must", write it only in a condition or in a safety instruction (rule 5.3). (blocking)"
- Text: "because the tool calls must show each file that you read."
- Problem: In /home/a1exk/Projects/agent-context-297/skills/writing/agent-instructions/references/review.md line 105 (the reviewer prompt), "must" is in a cause, not in a condition or in a safety instruction.
- Correction: Do not use `cd`, `*`, or a loop to read files. Then the tool calls show each file that you read.

- Rule: 5.3 "When you write "must", write it only in a condition or in a safety instruction (rule 5.3). (blocking)"
- Text: "because the command must show which reports the script examined."
- Problem: In /home/a1exk/Projects/agent-context-297/skills/writing/agent-instructions/references/review.md line 155, "must" is in a cause, not in a condition or in a safety instruction.
- Correction: Do not use `*`. Then the command shows which reports the script examined.

- Rule: 5.3 "When you write "must", write it only in a condition or in a safety instruction (rule 5.3). (blocking)"
- Text: "Put the check in a warning, and write that the user must run it."
- Problem: In /home/a1exk/Projects/agent-context-297/skills/writing/agent-instructions/references/review.md line 346, "must" is in a statement about the user, not in a condition or in a safety instruction.
- Correction: Put the check in a warning, and tell the user in the warning to run the check.

- Rule: 9.4 "When 2 steps do the same type of action, start the 2 steps with the same verb (rule 9.4). (advisory)"
- Text: "Write each finding that you reject in a warning."
- Problem: In /home/a1exk/Projects/agent-context-297/skills/writing/agent-instructions/references/review.md line 157, item 4 uses "Write ... in a warning", but item 5 on line 158 uses "Put each of these findings in a warning" for the same type of action.
- Correction: Put each finding that you reject in a warning.

- Rule: 1.8 "When you write a technical noun, use a noun from the glossary or from the base list in `technical-terms.md` (rule 1.8). (advisory)"
- Text: "After reader-test round 1, correct your text for each confirmed wrong step."
- Problem: In /home/a1exk/Projects/agent-context-297/skills/writing/agent-instructions/references/review.md line 248, the technical noun "wrong step" is not in the base list, not in the "Terms in this skill" section of SKILL.md, and the file does not define it before this line (line 300 only tells when a wrong step is confirmed).
- Correction: After reader-test round 1, correct your text for each confirmed wrong step: a step with "no" in a closed list that the vote confirms.
