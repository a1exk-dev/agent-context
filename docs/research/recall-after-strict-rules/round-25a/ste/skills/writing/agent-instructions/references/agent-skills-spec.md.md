Blocking checklist:
1. "When you select a term for an item, select a term that names no other item in the file (rule 1.11). (blocking)" - line 101: "When a step has a high risk of an error, give it more limits."
2. "When you name an item again, use the term that you used the first time (rule 6.2). (blocking)" - line 79: "When the body gives a task that the description does not give, add the condition of that task to the description."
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
- skills/writing/agent-instructions/references/agent-skills-spec.md: 10,863 bytes, 119 lines. Limit: none. "When you examine the file size" in loading-rules.md gives limits only for entry files and `SKILL.md`, and this file is a reference file.

Findings:

- Rule: 1.11 "When you select a term for an item, select a term that names no other item in the file (rule 1.11). (blocking)"
- Text: "When a step has a high risk of an error, give it more limits."
- Problem: In skills/writing/agent-instructions/references/agent-skills-spec.md, line 101 uses "error" for a mistake in the work of the agent, but lines 20, 21, and 23 use "error" for a result that the YAML parser or `skills-ref validate` gives.
- Correction: "When a step has a high risk of an incorrect result, give it more limits."

- Rule: 6.2 "When you name an item again, use the term that you used the first time (rule 6.2). (blocking)"
- Text: "When the body gives a task that the description does not give, add the condition of that task to the description."
- Problem: In skills/writing/agent-instructions/references/agent-skills-spec.md, line 15 names the text after the frontmatter "the Markdown text", but lines 79 to 95 name the same item "the body".
- Correction: On line 15, write "Put the body, which is the Markdown text of the Skill, after the frontmatter." Then use "the body" in each later sentence.

- Rule: 1.8 "When you write a technical noun, use a noun from the glossary or from the base list in `technical-terms.md` (rule 1.8). (advisory)"
- Text: "The YAML quotation marks around the value do not show a user phrase."
- Problem: In skills/writing/agent-instructions/references/agent-skills-spec.md, lines 74 to 78 use the technical noun "user phrase", which is not in the glossary or in the base list of technical-terms.md.
- Correction: Add a warning that recommends a glossary entry for "user phrase", for example "user phrase: words that a user writes in a request, in quotation marks in a description".

- Rule: 1.8 "When you write a technical noun, use a noun from the glossary or from the base list in `technical-terms.md` (rule 1.8). (advisory)"
- Text: "The specification gives no structure for the body."
- Problem: In skills/writing/agent-instructions/references/agent-skills-spec.md, lines 79 to 95 use the technical noun "body" for the Markdown text of a `SKILL.md` file, and the glossary and the base list of technical-terms.md do not give this noun.
- Correction: Add a warning that recommends a glossary entry for "body", for example "body: the Markdown text after the frontmatter of a `SKILL.md` file".

- Rule: 1.8 "When you write a technical noun, use a noun from the glossary or from the base list in `technical-terms.md` (rule 1.8). (advisory)"
- Text: "A Skills folder of the project is a folder from this table that the project has."
- Problem: In skills/writing/agent-instructions/references/agent-skills-spec.md, lines 11 and 113 use the multi-word noun "Skills folder", which contains the glossary term "Skill" but is not in the glossary or in the base list of technical-terms.md.
- Correction: Add a warning that recommends a glossary entry for "Skills folder", for example "Skills folder: a folder from which a platform loads Skills, for example `.agents/skills/`".
