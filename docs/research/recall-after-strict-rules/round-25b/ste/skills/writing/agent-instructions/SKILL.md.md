Blocking checklist:
1. "When you select a term for an item, select a term that names no other item in the file (rule 1.11). (blocking)" - none
2. "When you name an item again, use the term that you used the first time (rule 6.2). (blocking)" - none
3. "When a sentence without a word has 2 meanings, write that word (rule 4.2). (blocking)" - none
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
- skills/writing/agent-instructions/SKILL.md: 18,002 bytes. Limit: a maximum of 20,000 bytes (references/loading-rules.md). 151 lines. Limit: less than 500 lines (references/agent-skills-spec.md).

Findings:

- Rule: "When a section has a specified condition and 3 or more rules, move the section to a reference file. (advisory)"
- Text: "## When you run the check script"
- Problem: In skills/writing/agent-instructions/SKILL.md, lines 113 to 147, the section has the condition "When you run the check script" in its heading and more than 3 rules (for example lines 123, 124, 128, 130, and 137), and the Changes line gives all of the file as changed text.
- Correction: Move the section without changes to `references/check-script.md`, and keep in its old place only "## When you run the check script" and the pointer "When you run the check script, read `references/check-script.md`."

- Rule: "When a section has a specified condition and 3 or more rules, move the section to a reference file. (advisory)"
- Text: "## When two sources do not agree"
- Problem: In skills/writing/agent-instructions/SKILL.md, lines 61 to 85, the section has the condition "When two sources do not agree" in its heading and more than 3 rules (line 63, the 8 decisions of the table on lines 76 to 83, and line 85), and the Changes line gives all of the file as changed text.
- Correction: Move the section without changes to `references/source-conflicts.md`, and keep in its old place only "## When two sources do not agree" and the pointer "When two sources do not agree, read `references/source-conflicts.md`."
