Blocking checklist:
1. "When a step needs the result of a later step, put the later step first. (blocking)" - none
2. "When a step or a procedure has a condition, write the condition before the action. (blocking)" - none
3. "When a rule has no heading that gives its condition, put the rule in a section whose heading gives the condition. (blocking)" - none
4. "When you add a pointer or change the condition of a pointer, put the pointer in a section whose heading gives the condition. (blocking)" - line 12: "When a term is not in this section, find it in `references/technical-terms.md`."
5. "When a pointer is not a sentence, write the pointer as a sentence. (blocking)" - none
6. "When a pointer gives no condition to read its target, add the condition to the pointer, also when the heading gives the condition. (blocking)" - none
7. "When a pointer names its target without a path, write the path. (blocking)" - none

File size:
- skills/writing/agent-instructions/SKILL.md: 18,002 bytes and 151 lines. Limit: a maximum of 20,000 bytes (loading-rules.md) and less than 500 lines (agent-skills-spec.md).

Text to move:
- none for the rules of this reviewer.

Pointer conditions (pointer list of the check script, SKILL.md):
- Line 3, frontmatter: the sentences name the files that the Skill is for. They are not pointers.
- Line 12, "Terms in this skill": the sentence gives the condition "When a term is not in this section". The heading is a topic heading and gives no condition.
- Lines 15, 16, 17, 21, 22, 23, "Terms in this skill": the sentences define terms. They are not pointers.
- Line 40, "Terms in this skill": the sentence tells where the sections are defined. It is not a pointer to read. Line 63 of references/end-of-run-report.md gives the condition to read this section.
- Lines 46, 47, 48, "Files that are not Agent instructions": the paths are examples. They are not pointers.
- Line 68, "When two sources do not agree": the sentence describes tier 4. It is not a pointer to read.
- Lines 76, 80, 81, "When two sources do not agree": the heading and each sentence give the condition ("When a Skill has a known problem", "When you write or edit a Skill", "When you examine the file size").
- Lines 79, 80 (first cell), 83: the sentences name cases. They are not pointers.
- Line 91, "Steps of the write job and the edit job": "Before you select target platforms" gives the condition. The second sentence starts with "Then".
- Line 92: "If the project has a glossary" gives the condition. The sentence "The only exception is the question at a limit that `references/review.md` gives." names the source of a fact. It is not a pointer to read.
- Line 97: "For text that is applicable in each session" gives the condition.
- Line 102: "Before you write text", "If the file that you write or edit is in the folder of a Skill", "In the write job", and "In the edit job" give the conditions.
- Line 103: "Before the self-check", "Then", and "In each job" give the conditions.
- Line 104: "In the other jobs, after the self-check" gives the condition.
- Line 105: "In the other jobs, after the reader test passes" gives the condition.
- Line 106: "If a blocking problem stays open at a limit" gives the condition.
- Line 111, "When a reviewer gives a finding": the heading and "When a reviewer or the check script gives a finding" give the condition.
- Lines 117, 123, 140, "When you run the check script": the heading gives the condition. Line 117 also gives "When you do the self-check". Line 140 also gives "For the reader reports of a reader-test round".
- Line 151, "When you write the end-of-run report": the heading and the sentence give the condition.

Pointers that name no file:
- none

Findings:

- Rule: "When you add a pointer or change the condition of a pointer, put the pointer in a section whose heading gives the condition. (blocking)"
- Text: "When a term is not in this section, find it in `references/technical-terms.md`."
- Problem: In skills/writing/agent-instructions/SKILL.md, line 12, the pointer is in the section "Terms in this skill" (line 10), which is a topic heading and gives no condition.
- Correction: Remove the sentence from line 12. Add a new section after the terms list: "### When a term is not in this section" with the pointer "When a term is not in "Terms in this skill", read `references/technical-terms.md`."

- Rule: "When a rule changes the usual work of an agent, add one short cause to the rule. (advisory)"
- Text: "For a list file, start no loading reviewer in the self-check."
- Problem: In skills/writing/agent-instructions/SKILL.md, line 103, the rule changes the usual self-check of 3 reviewers but gives no cause, and references/review.md line 61 also gives no cause.
- Correction: "For a list file, start no loading reviewer in the self-check, because the loading rules give no file-size limit and no text to move for a list file."

- Rule: "When 2 parts of a file give different facts or instructions for the same case, change the text so that the 2 parts agree. (advisory)"
- Text: "The **self-check** is the review of the changed sections by one reviewer subagent of each class, in a maximum of 2 rounds."
- Problem: In skills/writing/agent-instructions/SKILL.md, line 34 says that the self-check has one reviewer of each class, but line 103 says that the self-check of a list file has no loading reviewer.
- Correction: "The **self-check** is the review of the changed sections by one reviewer subagent of each class, in a maximum of 2 rounds. For a list file, the self-check has no loading reviewer."
