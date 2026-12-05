Blocking checklist:
1. "When you select a term for an item, select a term that names no other item in the file (rule 1.11). (blocking)" - line 27: "These problems come from a check other than the confirmer."
2. "When you name an item again, use the term that you used the first time (rule 6.2). (blocking)" - line 25: "When you accept a confirmed finding for a blocking rule in the changed text, the review round of that finding fails."

File size: 18,002 bytes and 151 lines. Limit: a maximum of 20,000 bytes (loading-rules.md) and less than 500 lines (agent-skills-spec.md).

- Rule: 1.11 "When you select a term for an item, select a term that names no other item in the file (rule 1.11). (blocking)"
- Text: "These problems come from a check other than the confirmer."
- Problem: In skills/writing/agent-instructions/SKILL.md line 27, "check" names a reviewer subagent or a reader subagent, but line 22 uses "check" for steps 8 to 10, line 37 uses "manual check" for a test of the project, and line 107 uses "check" for each skipped step of the job.
- Correction: "These problems come from a reviewer subagent or a reader subagent, not from the confirmer."

- Rule: 6.2 "When you name an item again, use the term that you used the first time (rule 6.2). (blocking)"
- Text: "When you accept a confirmed finding for a blocking rule in the changed text, the review round of that finding fails."
- Problem: In skills/writing/agent-instructions/SKILL.md, line 25 names the text that the job changed "the changed text", line 34 names it "the changed sections", and line 39 defines the term "changed part" for this text, so the reader cannot know that the 3 terms name one item.
- Correction: Use one term in lines 25, 34, and 39, for example "When you accept a confirmed finding for a blocking rule in the changed part, the review round of that finding fails." Then define "changed part" for the write job also: "In the write job, the changed part is all text of each new file."
