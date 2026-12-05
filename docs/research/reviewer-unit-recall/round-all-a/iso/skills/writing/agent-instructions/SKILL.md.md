Blocking checklist:
1. "When a step needs the result of a later step, put the later step first. (blocking)" - none
2. "When a step or a procedure has a condition, write the condition before the action. (blocking)" - none
3. "When a rule has no heading that gives its condition, put the rule in a section whose heading gives the condition. (blocking)" - none
4. "When you add a pointer or change the condition of a pointer, put the pointer in a section whose heading gives the condition. (blocking)" - line 12: "When a term is not in this section, find it in `references/technical-terms.md`."
5. "When a pointer is not a sentence, write the pointer as a sentence. (blocking)" - none
6. "When a pointer gives no condition to read its target, add the condition to the pointer, also when the heading gives the condition. (blocking)" - none
7. "When a pointer names its target without a path, write the path. (blocking)" - none

File size: 18,002 bytes and 151 lines. Limit: 20,000 bytes (loading-rules.md) and less than 500 lines (agent-skills-spec.md).

- Rule: "When you add a pointer or change the condition of a pointer, put the pointer in a section whose heading gives the condition. (blocking)"
- Text: "When a term is not in this section, find it in `references/technical-terms.md`."
- Problem: In skills/writing/agent-instructions/SKILL.md line 12, the pointer is in the section "## Terms in this skill" (line 10), which is a topic heading that gives no condition.
- Correction: After the terms, add a section "## When a term is not in "Terms in this skill"" with the pointer "When a term is not in "Terms in this skill", find it in `references/technical-terms.md`."

- Rule: "When you add a heading for a rule, use the level of the other condition headings. If the file has no other condition heading, use level 2. (advisory)"
- Text: "### When a reviewer gives a finding"
- Problem: In skills/writing/agent-instructions/SKILL.md line 109, the condition heading has level 3, but the other condition headings on lines 61, 113, and 149 have level 2.
- Correction: "## When a reviewer gives a finding"

- Rule: "When 2 parts of a file give different facts or instructions for the same case, change the text so that the 2 parts agree. (advisory)"
- Text: "The **self-check** is the review of the changed sections by one reviewer subagent of each class, in a maximum of 2 rounds."
- Problem: In skills/writing/agent-instructions/SKILL.md, line 34 gives one reviewer of each class in each self-check, but line 103 tells you to start no loading reviewer for a list file.
- Correction: "The **self-check** is the review of the changed sections by the reviewer subagents, in a maximum of 2 rounds. For a list file, the self-check has no loading reviewer."
