Blocking checklist:
1. "When a step makes a visible change that you can undo, start the step with a condition, also when the heading gives a condition. (blocking)" - none
2. "When a step has a risk, put a safety instruction directly before the step, as a different list item (rule 7.1). (blocking)" - none
3. "When a task or a project file makes approval necessary for a step, start the step with that condition, also after a CAUTION. (blocking)" - line 168: "Move an extraction candidate only after the user gives approval."

File size:
- skills/writing/agent-instructions/references/loading-rules.md: 14,818 bytes. Limit: none. loading-rules.md gives no file-size limit for a reference file.

Findings:

- Rule: "When a task or a project file makes approval necessary for a step, start the step with that condition, also after a CAUTION. (blocking)"
- Text: "Move an extraction candidate only after the user gives approval."
- Problem: In skills/writing/agent-instructions/references/loading-rules.md, line 168, the step needs the approval of the user, but the step starts with the action "Move" and gives the approval condition at the end.
- Correction: "When the user gives approval for an extraction candidate, move that extraction candidate."
