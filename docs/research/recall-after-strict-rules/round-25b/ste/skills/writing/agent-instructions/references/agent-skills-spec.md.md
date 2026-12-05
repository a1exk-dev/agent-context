Blocking checklist:
1. "When you select a term for an item, select a term that names no other item in the file (rule 1.11). (blocking)" - line 101: "When a step has a high risk of an error, give it more limits."
2. "When you name an item again, use the term that you used the first time (rule 6.2). (blocking)" - line 15: "Put the Markdown text after the frontmatter."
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

File sizes:
- skills/writing/agent-instructions/references/agent-skills-spec.md: 10,863 bytes, 119 lines. Limit: none. loading-rules.md gives no file-size limit for a reference file of a Skill.

Findings:

- Rule: 1.11 "When you select a term for an item, select a term that names no other item in the file (rule 1.11). (blocking)"
- Text: "When a step has a high risk of an error, give it more limits."
- Problem: In skills/writing/agent-instructions/references/agent-skills-spec.md, line 101 uses "error" for a mistake that the agent makes in a step, but lines 21 and 23 use "error" for the error that `skills-ref validate` gives for a field.
- Correction: "When a step has a high risk of a mistake, give the step more limits."

- Rule: 6.2 "When you name an item again, use the term that you used the first time (rule 6.2). (blocking)"
- Text: "Put the Markdown text after the frontmatter."
- Problem: In skills/writing/agent-instructions/references/agent-skills-spec.md, line 15 names the text after the frontmatter "the Markdown text", but lines 79, 82, 86, and 95 name the same item "the body".
- Correction: "Put the body after the frontmatter. The body is the Markdown text of `SKILL.md`."

- Rule: 1.8 "When you write a technical noun, use a noun from the glossary or from the base list in `technical-terms.md` (rule 1.8). (advisory)"
- Text: "A Skills folder of the project is a folder from this table that the project has."
- Problem: In skills/writing/agent-instructions/references/agent-skills-spec.md, lines 11 and 113 use the technical noun "Skills folder", which is not in the base list of technical-terms.md and not in the glossary, and the file adds no warning or glossary entry for it.
- Correction: Recommend a glossary entry, for example "**Skills folder**: A folder of a project from which a platform loads Skills, for example `.claude/skills/`." Until the user gives approval, keep the text and add a warning.
