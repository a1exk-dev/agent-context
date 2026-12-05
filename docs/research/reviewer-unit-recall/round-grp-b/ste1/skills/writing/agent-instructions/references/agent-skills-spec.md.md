Blocking checklist:
1. "When you select a term for an item, select a term that names no other item in the file (rule 1.11). (blocking)" - none
2. "When you name an item again, use the term that you used the first time (rule 6.2). (blocking)" - none

File size: skills/writing/agent-instructions/references/agent-skills-spec.md has 10,863 bytes and 119 lines. references/loading-rules.md gives no file-size limit for a reference file of a Skill.

Findings:

- Rule: 1.8 "When you write a technical noun, use a noun from the glossary or from the base list in `technical-terms.md` (rule 1.8). (advisory)"
- Text: "When the body gives a task that the description does not give, add the condition of that task to the description."
- Problem: In skills/writing/agent-instructions/references/agent-skills-spec.md, line 79 and lines 82 to 95 use the technical noun "body", which is not in the base list of references/technical-terms.md, in "Terms in this skill" of SKILL.md, or in the glossary, and line 15 names the same item "the Markdown text after the frontmatter".
- Correction: "When the Markdown text after the frontmatter gives a task that the description does not give, add the condition of that task to the description."
