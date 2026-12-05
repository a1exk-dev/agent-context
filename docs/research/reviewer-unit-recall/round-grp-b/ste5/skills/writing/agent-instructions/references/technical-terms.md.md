Blocking checklist:
1. "When a step makes a visible change that you can undo, start the step with a condition, also when the heading gives a condition. (blocking)" - none
2. "When a step has a risk, put a safety instruction directly before the step, as a different list item (rule 7.1). (blocking)" - none
3. "When a task or a project file makes approval necessary for a step, start the step with that condition, also after a CAUTION. (blocking)" - line 37: "Do not write the term or the glossary entry until the user gives approval."

File size:
- /home/a1exk/Projects/agent-context-297/skills/writing/agent-instructions/references/technical-terms.md: 10,051 bytes. Limit: no limit for a reference file (loading-rules.md gives no limit for this file type).

Findings:

- Rule: "When a task or a project file makes approval necessary for a step, start the step with that condition, also after a CAUTION. (blocking)"
- Text: "Do not write the term or the glossary entry until the user gives approval."
- Problem: In /home/a1exk/Projects/agent-context-297/skills/writing/agent-instructions/references/technical-terms.md line 37 (step 3 of "When a technical noun is not in the base list or in the glossary"), the step to write the term or the glossary entry needs the approval of the user, but the step starts with "Do not write" and gives the approval condition at the end.
- Correction: "3. When the user gives approval, write the term or the glossary entry. Until the user gives approval, use a term from the base list or the glossary, or write a different sentence."
