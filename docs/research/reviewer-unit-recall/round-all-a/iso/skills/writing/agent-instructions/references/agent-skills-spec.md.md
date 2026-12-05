Blocking checklist:
1. "When a step needs the result of a later step, put the later step first. (blocking)" - line 11: "Select the Skills folder of the project first, as the section "When you select the Skills folder of the project" tells you."
2. "When a step or a procedure has a condition, write the condition before the action. (blocking)" - none
3. "When a rule has no heading that gives its condition, put the rule in a section whose heading gives the condition. (blocking)" - none
4. "When you add a pointer or change the condition of a pointer, put the pointer in a section whose heading gives the condition. (blocking)" - none
5. "When a pointer is not a sentence, write the pointer as a sentence. (blocking)" - none
6. "When a pointer gives no condition to read its target, add the condition to the pointer, also when the heading gives the condition. (blocking)" - none
7. "When a pointer names its target without a path, write the path. (blocking)" - none

File size: 10,863 bytes and 119 lines. Limit: loading-rules.md gives no file-size limit for a reference file.

- Rule: "When a step needs the result of a later step, put the later step first. (blocking)"
- Text: "Select the Skills folder of the project first, as the section "When you select the Skills folder of the project" tells you."
- Problem: In skills/writing/agent-instructions/references/agent-skills-spec.md line 11, the folder and frontmatter rules need the Skills folder that the last section (line 111) selects, but that section comes after them.
- Correction: Move the section "## When you select the Skills folder of the project" before "## When you write the folder and the frontmatter", and remove the sentence on line 11.
