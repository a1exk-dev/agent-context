Blocking checklist:
1. "When you select a term for an item, select a term that names no other item in the file (rule 1.11). (blocking)" - none
2. "When you name an item again, use the term that you used the first time (rule 6.2). (blocking)" - line 34: "the review of the changed sections by one reviewer subagent of each class"

File size: skills/writing/agent-instructions/SKILL.md has 18,002 bytes and 151 lines. The limit is 20,000 bytes (references/loading-rules.md) and less than 500 lines (references/agent-skills-spec.md, tier 4).

Findings:

- Rule: 6.2 "When you name an item again, use the term that you used the first time (rule 6.2). (blocking)"
- Text: "the review of the changed sections by one reviewer subagent of each class"
- Problem: In skills/writing/agent-instructions/SKILL.md, line 25 names the text that a review round examines "the changed text", but line 34 names the same item "the changed sections", and line 39 adds the similar term "changed part" for a different item, so the reader cannot know if 2 or 3 items are named.
- Correction: "The **self-check** is the review of the changed text by each of the 3 reviewer subagents, in a maximum of 2 rounds."

- Rule: 1.8 "When you write a technical noun, use a noun from the glossary or from the base list in `technical-terms.md` (rule 1.8). (advisory)"
- Text: "one reviewer subagent of each class"
- Problem: In skills/writing/agent-instructions/SKILL.md, line 34, the technical noun "class" (a type of reviewer subagent) is not in "Terms in this skill", in the base list of references/technical-terms.md, or in the glossary, and line 32 already names the reviewers "the 3 reviewer subagents".
- Correction: "by each of the 3 reviewer subagents"
