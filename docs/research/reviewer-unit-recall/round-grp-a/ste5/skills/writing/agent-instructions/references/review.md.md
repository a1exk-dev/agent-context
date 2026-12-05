Blocking checklist:
1. "When a step makes a visible change that you can undo, start the step with a condition, also when the heading gives a condition. (blocking)" - none
2. "When a step has a risk, put a safety instruction directly before the step, as a different list item (rule 7.1). (blocking)" - none
3. "When a task or a project file makes approval necessary for a step, start the step with that condition, also after a CAUTION. (blocking)" - none

File size:
- skills/writing/agent-instructions/references/review.md: 49,320 bytes. Limit: none. loading-rules.md gives no file-size limit for a reference file.

Findings:

- Rule: "When a safety instruction is for a risk of damage, start it with the signal word CAUTION. (advisory)"
- Text: "Do not use a specified path, because a different session can use the same path."
- Problem: In skills/writing/agent-instructions/references/review.md, line 54, the sentence prevents a session from writing over the round folder of a different session, which is a risk of data loss, but the sentence does not start with CAUTION.
- Correction: "CAUTION: Do not use a specified path. A different session can use the same path and write over its files."
