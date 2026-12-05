Blocking checklist:
1. "When you select a term for an item, select a term that names no other item in the file (rule 1.11). (blocking)" - none
2. "When you name an item again, use the term that you used the first time (rule 6.2). (blocking)" - none
3. "When a sentence without a word has 2 meanings, write that word (rule 4.2). (blocking)" - line 3: "an instruction or does not obey a rule, use this skill."
4. "When "with" can have two meanings in a sentence, write a different sentence (GR-2). (blocking)" - none
5. "When a pronoun, for example "it", "they", or "this", can refer to 2 or more items, write the noun in place of the pronoun (GR-3 and GR-4). (blocking)" - none
6. "When a sentence tells the reader to do an action, write the sentence in the imperative (rule 5.3). (blocking)" - none
7. "When you write "must", write it only in a condition or in a safety instruction (rule 5.3). (blocking)" - line 31: "Loading rules are the rules that a file must obey."
8. "When a sentence gives 2 instructions that do not occur at the same time, write 2 sentences (rule 5.2). (blocking)" - none
9. "When a note gives an instruction, a requirement, or a limit, move that text into a step or a rule (rule 5.5). (blocking)" - none
10. "When a note gives information that prevents damage, move that information into a CAUTION. (blocking)" - none
11. "When a step makes a visible change that you can undo, start the step with a condition, also when the heading gives a condition. (blocking)" - none
12. "When a step has a risk, put a safety instruction directly before the step, as a different list item (rule 7.1). (blocking)" - none
13. "When a task or a project file makes approval necessary for a step, start the step with that condition, also after a CAUTION. (blocking)" - none

File size: 18002 bytes. Limit: 20,000 bytes ("When you examine the file size" in loading-rules.md). Line count: 151 lines. Limit: less than 500 lines (agent-skills-spec.md).

- Rule: 4.2 "When a sentence without a word has 2 meanings, write that word (rule 4.2). (blocking)"
- Text: "an instruction or does not obey a rule, use this skill."
- Problem: In /home/a1exk/Projects/agent-context-297/skills/writing/agent-instructions/SKILL.md line 3 (the frontmatter description), the subject of "does not obey a rule" is missing, so the sentence can mean that the agent does not obey a rule or that the user does not obey a rule.
- Correction: When a user tells you that "the agent keeps ignoring" an instruction, or that an agent does not obey a rule, use this skill.

- Rule: 5.3 "When you write "must", write it only in a condition or in a safety instruction (rule 5.3). (blocking)"
- Text: "Loading rules are the rules that a file must obey."
- Problem: In /home/a1exk/Projects/agent-context-297/skills/writing/agent-instructions/SKILL.md line 31, "must" is in a definition, not in a condition or in a safety instruction.
- Correction: **Loading rules** are the rules that a platform or `skills-ref validate` applies to a file.

- Rule: 9.4 "When 2 steps do the same type of action, start the 2 steps with the same verb (rule 9.4). (advisory)"
- Text: "Write a warning that gives the case and the tier that you obeyed."
- Problem: In /home/a1exk/Projects/agent-context-297/skills/writing/agent-instructions/SKILL.md line 85, the instruction uses the verb "Write" for a warning, but steps 4 and 5 on lines 95 and 100 use "add a warning" for the same type of action.
- Correction: Add a warning that gives the case and the tier that you obeyed.
