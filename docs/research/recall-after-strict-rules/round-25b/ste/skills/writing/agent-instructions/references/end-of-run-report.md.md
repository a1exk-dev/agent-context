Blocking checklist:
1. "When you select a term for an item, select a term that names no other item in the file (rule 1.11). (blocking)" - line 11: "Then your last message gives the full lists, not a short summary."
2. "When you name an item again, use the term that you used the first time (rule 6.2). (blocking)" - none
3. "When a sentence without a word has 2 meanings, write that word (rule 4.2). (blocking)" - none
4. "When "with" can have two meanings in a sentence, write a different sentence (GR-2). (blocking)" - line 48: "does not give, with the obeyed tier."
5. "When a pronoun, for example "it", "they", or "this", can refer to 2 or more items, write the noun in place of the pronoun (GR-3 and GR-4). (blocking)" - none
6. "When a sentence tells the reader to do an action, write the sentence in the imperative (rule 5.3). (blocking)" - none
7. "When you write "must", write it only in a condition or in a safety instruction (rule 5.3). (blocking)" - line 42: "Write that the user must run it."
8. "When a sentence gives 2 instructions that do not occur at the same time, write 2 sentences (rule 5.2). (blocking)" - none
9. "When a note gives an instruction, a requirement, or a limit, move that text into a step or a rule (rule 5.5). (blocking)" - none
10. "When a note gives information that prevents damage, move that information into a CAUTION. (blocking)" - none
11. "When a step makes a visible change that you can undo, start the step with a condition, also when the heading gives a condition. (blocking)" - none
12. "When a step has a risk, put a safety instruction directly before the step, as a different list item (rule 7.1). (blocking)" - none
13. "When a task or a project file makes approval necessary for a step, start the step with that condition, also after a CAUTION. (blocking)" - none

File sizes:
- skills/writing/agent-instructions/references/end-of-run-report.md: 6,522 bytes. Limit: none. The table in "When you examine the file size" in loading-rules.md gives no limit for a reference file of a Skill.

Findings:

- Rule: 1.11 "When you select a term for an item, select a term that names no other item in the file (rule 1.11). (blocking)"
- Text: "Then your last message gives the full lists, not a short summary."
- Problem: In skills/writing/agent-instructions/references/end-of-run-report.md line 11, the word "summary" names a shorter form of the report, but the same file uses "Summary" for the Summary part of the report (lines 15, 32, 60), so one term names 2 items.
- Correction: "Then your last message gives the full lists, not a shorter text."

- Rule: GR-2 "When "with" can have two meanings in a sentence, write a different sentence (GR-2). (blocking)"
- Text: "does not give, with the obeyed tier."
- Problem: In skills/writing/agent-instructions/references/end-of-run-report.md line 48, "with the obeyed tier" can attach to the warning item or to "the table ... does not give", so the reader can read that the table does not give the case together with a tier.
- Correction: "Each case where two sources do not agree and that the table in "When two sources do not agree" in `SKILL.md` does not give. Give the tier that you obeyed."

- Rule: 5.3 "When you write "must", write it only in a condition or in a safety instruction (rule 5.3). (blocking)"
- Text: "Write that the user must run it."
- Problem: In skills/writing/agent-instructions/references/end-of-run-report.md line 42, "must" is in neither a condition nor a safety instruction.
- Correction: "Tell the user to run it."
