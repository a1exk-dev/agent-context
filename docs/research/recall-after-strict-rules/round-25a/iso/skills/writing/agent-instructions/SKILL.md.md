Blocking checklist:
1. "When a step needs the result of a later step, put the later step first. (blocking)" - none
2. "When a step or a procedure has a condition, write the condition before the action. (blocking)" - none
3. "When a rule has no heading that gives its condition, put the rule in a section whose heading gives the condition. (blocking)" - none
4. "When you add a pointer or change the condition of a pointer, put the pointer in a section whose heading gives the condition. (blocking)" - line 12: "When a term is not in this section, find it in `references/technical-terms.md`."
5. "When a pointer is not a sentence, write the pointer as a sentence. (blocking)" - none
6. "When a pointer gives no condition to read its target, add the condition to the pointer, also when the heading gives the condition. (blocking)" - none
7. "When a pointer names its target without a path, write the path. (blocking)" - none

File size:
- skills/writing/agent-instructions/SKILL.md: 18,002 bytes. Limit: a maximum of 20,000 bytes (loading-rules.md, "When you examine the file size").
- skills/writing/agent-instructions/SKILL.md: 151 lines. Limit: less than 500 lines (agent-skills-spec.md, "When you write the body").

Text to move:
- None. The only rule in the rule files of this reviewer that tells you to move text is for a file that loads in each session. SKILL.md loads only when a task makes it necessary.

Moved text:
- None. The Changes line gives no moved section.

Pointers that name no file:
- None.

Conditions of the pointers (heading and sentence):
- Line 12, "Terms in this skill": "When a term is not in this section, find it in `references/technical-terms.md`." - The sentence gives the condition. The heading is a topic heading and gives no condition.
- Line 40, "Terms in this skill": "In the edit job, "When you recommend text to move" in `references/loading-rules.md` gives these sections." - The sentence gives the condition "In the edit job". The heading gives no condition.
- Line 76, "When two sources do not agree": "When a Skill has a known problem, put the known problem where `references/agent-skills-spec.md` tells you." - The heading and the sentence give the condition.
- Line 79, "When two sources do not agree": "When a reference file refers to a different reference file that `SKILL.md` also points to, give the file name." - The heading and the sentence give the condition.
- Line 80, "When two sources do not agree": "When you write or edit a Skill, obey the rules for `agents/openai.yaml` in `references/agent-skills-spec.md`." - The heading and the sentence give the condition.
- Line 81, "When two sources do not agree": "When you examine the file size, use only the limits in `references/loading-rules.md` and `references/agent-skills-spec.md`." - The heading and the sentence give the condition.
- Line 91, "Steps of the write job and the edit job": "Before you select target platforms, read `references/loading-rules.md`." and "Then find the target platforms as `references/loading-rules.md` tells you." - The sentences give the condition.
- Line 92, "Steps of the write job and the edit job": "If the project has a glossary, read `GLOSSARY.md` or `CONTEXT.md`, as "Terms in this skill" tells you." - The sentence gives the condition.
- Line 97, "Steps of the write job and the edit job": "For text that is applicable in each session, write entry-file text in the file that `references/loading-rules.md` gives." - The sentence gives the condition.
- Line 102, "Steps of the write job and the edit job": "Before you write text, read `references/ste-rules.md`, `references/plain-language-rules.md`, and `references/technical-terms.md`.", "If the file that you write or edit is in the folder of a Skill, also read `references/agent-skills-spec.md`.", and the 2 sentences about "When the write job makes a SKILL.md or entry-file text" and "When the edit job changes a SKILL.md or an entry file" - Each sentence gives the condition.
- Line 103, "Steps of the write job and the edit job": "Before the self-check, read `references/review.md`." - The sentence gives the condition.
- Lines 104 to 106, "Steps of the write job and the edit job": the pointers to `references/review.md` - Each sentence gives the condition.
- Line 111, "When a reviewer gives a finding": "When a reviewer or the check script gives a finding, read `references/review.md`." - The heading and the sentence give the condition.
- Line 117, "When you run the check script": "When you do the self-check, `references/review.md` tells you when to run the check script." - The heading and the sentence give the condition.
- Line 140, "When you run the check script": "For the reader reports of a reader-test round, give each file of the readers with its copy, and the tasks file that `references/review.md` gives." - The heading and the sentence give the condition.
- Line 151, "When you write the end-of-run report": "When you write the end-of-run report, read `references/end-of-run-report.md`." - The heading and the sentence give the condition.
- The other sentences in the pointer list for this file (lines 3, 15, 16, 17, 21, 22, 23, 46, 47, 48, 68, 83, 92 "The only exception", 117 "The check script", 123) name a file but are not pointers. They define a term, give an example, or give a location.

Findings:

- Rule: "When you add a pointer or change the condition of a pointer, put the pointer in a section whose heading gives the condition. (blocking)"
- Text: "When a term is not in this section, find it in `references/technical-terms.md`."
- Problem: In skills/writing/agent-instructions/SKILL.md line 12, the pointer is in the section "Terms in this skill", which is a topic heading that gives no condition.
- Correction: Change the heading on line 10 to a heading that gives the condition, for example "## When you find a term of this skill", and keep the pointer "When a term is not in this section, find it in `references/technical-terms.md`."

- Rule: "When 2 parts of a file give different facts or instructions for the same case, change the text so that the 2 parts agree. (advisory)"
- Text: "The **self-check** is the review of the changed sections by one reviewer subagent of each class, in a maximum of 2 rounds."
- Problem: In skills/writing/agent-instructions/SKILL.md line 34, the self-check has one reviewer of each class, but line 103 tells you to start no loading reviewer for a list file.
- Correction: "The **self-check** is the review of the changed sections by one reviewer subagent of each class, in a maximum of 2 rounds. For a list file, the self-check has no loading reviewer."

- Rule: "When text gives a fact that the code, the Git history, or a pointer target also gives, remove the text. (advisory)"
- Text: "Start no confirmers for a reviewer that has no report in a confirm list."
- Problem: In skills/writing/agent-instructions/SKILL.md line 137, the sentence gives the same instruction as item 3 of "During and after a review round" in references/review.md line 156.
- Correction: Remove the sentence "Start no confirmers for a reviewer that has no report in a confirm list."

- Rule: "When text gives a fact that the code, the Git history, or a pointer target also gives, remove the text. (advisory)"
- Text: "Do the vote also when you expect to reject the findings."
- Problem: In skills/writing/agent-instructions/SKILL.md line 103, the sentence gives the same instruction as "When a reviewer has blocking findings" in references/review.md line 169.
- Correction: Remove the sentence "Do the vote also when you expect to reject the findings."

- Rule: "When text gives a fact that the code, the Git history, or a pointer target also gives, remove the text. (advisory)"
- Text: "Do not give a list file to the readers, because a list file gives no task to test."
- Problem: In skills/writing/agent-instructions/SKILL.md line 104, the sentence gives the same instruction as "After the self-check: the reader test" in references/review.md line 212.
- Correction: Remove the sentence "Do not give a list file to the readers, because a list file gives no task to test."

- Rule: "When text gives a fact that the code, the Git history, or a pointer target also gives, remove the text. (advisory)"
- Text: "For a list file, do no output test, no load test, and no manual check."
- Problem: In skills/writing/agent-instructions/SKILL.md line 105, the sentence gives the same instruction as references/review.md line 326, and the first sentence of step 10 on line 105 already sends a list-file job to step 11.
- Correction: Remove the sentence "For a list file, do no output test, no load test, and no manual check."
