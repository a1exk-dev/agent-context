Blocking checklist:
1. "When a step needs the result of a later step, put the later step first. (blocking)" - none
2. "When a step or a procedure has a condition, write the condition before the action. (blocking)" - none
3. "When a rule has no heading that gives its condition, put the rule in a section whose heading gives the condition. (blocking)" - none (SKILL.md is not a reference file, a `docs/agents/` file, or a file that loads in each session)
4. "When you add a pointer or change the condition of a pointer, put the pointer in a section whose heading gives the condition. (blocking)" - line 12: "When a term is not in this section, find it in `references/technical-terms.md`."; line 40: "In the edit job, "When you recommend text to move" in `references/loading-rules.md` gives these sections."
5. "When a pointer is not a sentence, write the pointer as a sentence. (blocking)" - none
6. "When a pointer gives no condition to read its target, add the condition to the pointer, also when the heading gives the condition. (blocking)" - none
7. "When a pointer names its target without a path, write the path. (blocking)" - none

File size:
- SKILL.md: 18,002 bytes, limit 20,000 bytes (`references/loading-rules.md`). 151 lines, limit less than 500 lines (`references/agent-skills-spec.md`).

Text to move: none. The only move rule in the rule files of this reviewer is for a file that loads in each session. SKILL.md does not load in each session.

Moved text: none. The Changes line gives no moved section.

Pointer conditions (pointer list, SKILL.md):
- Line 3 (description): the sentences list file types. They are not pointers.
- Line 12: condition "When a term is not in this section" in the sentence. The heading "Terms in this skill" gives no condition.
- Lines 15 to 23: the sentences name file types. They are not pointers.
- Line 40: condition "In the edit job" in the sentence. The heading "Terms in this skill" gives no condition.
- Lines 46 to 48: examples of files. They are not pointers.
- Line 68: a tier description. It is not a pointer.
- Line 76: condition "When a Skill has a known problem". Heading "When two sources do not agree" gives a condition.
- Line 79: not a pointer.
- Line 80: condition "When you write or edit a Skill". Heading gives a condition.
- Line 81: condition "When you examine the file size". Heading gives a condition.
- Line 83: not a pointer.
- Line 91: conditions "Before you select target platforms" and "Then". Heading "Steps of the write job and the edit job" gives the job.
- Line 92: condition "If the project has a glossary". The sentence "The only exception is the question at a limit that `references/review.md` gives." is not a pointer.
- Line 97: condition "For text that is applicable in each session", in step 4 "In the write job".
- Line 102: conditions "Before you write text", "If the file that you write or edit is in the folder of a Skill", "In the write job", "In the edit job".
- Lines 103 to 106: conditions "Before the self-check", "In each job", "In the other jobs, after the self-check", "In the other jobs, after the reader test passes", "If a blocking problem stays open at a limit".
- Line 111: condition "When a reviewer or the check script gives a finding". Heading gives a condition.
- Line 117: the first sentence names the script folder and is not a pointer. Condition "When you do the self-check" for the second pointer.
- Line 123: not a pointer.
- Line 140: condition "For the reader reports of a reader-test round".
- Line 151: condition "When you write the end-of-run report". Heading gives a condition.

Pointers that name no file: none.

Findings:

- Rule: "When you add a pointer or change the condition of a pointer, put the pointer in a section whose heading gives the condition. (blocking)"
- Text: "When a term is not in this section, find it in `references/technical-terms.md`."
- Problem: In SKILL.md line 12, the pointer is in the section "Terms in this skill", which is a topic heading and gives no condition.
- Correction: Put the pointer in a section with a condition heading, for example "## When a term is not in "Terms in this skill"", with the sentence "When a term is not in "Terms in this skill", find it in `references/technical-terms.md`."

- Rule: "When you add a pointer or change the condition of a pointer, put the pointer in a section whose heading gives the condition. (blocking)"
- Text: "In the edit job, "When you recommend text to move" in `references/loading-rules.md` gives these sections."
- Problem: In SKILL.md line 40, the pointer is in the section "Terms in this skill", which is a topic heading and gives no condition.
- Correction: Keep only the definition in the term: "An **extraction candidate** is a whole section of an unchanged part that the author recommends to move in the edit job." The pointers in step 7 and in `references/end-of-run-report.md` already give the condition to read `references/loading-rules.md`.

- Rule: "When you add a heading for a rule, use the level of the other condition headings. If the file has no other condition heading, use level 2. (advisory)"
- Text: "### When a reviewer gives a finding"
- Problem: In SKILL.md line 109, this condition heading has level 3, but the other condition headings of the file, for example "## When two sources do not agree" and "## When you run the check script", have level 2.
- Correction: "## When a reviewer gives a finding"

- Rule: "When text gives a fact that the code, the Git history, or a pointer target also gives, remove the text. (advisory)"
- Text: "It examines each rule that ends with "(script check)"."
- Problem: In SKILL.md line 117, the sentence gives the same fact as line 3 of the pointer target `references/review.md`: "The check script of this skill examines each rule that ends with "(script check)"."
- Correction: Remove the sentence "It examines each rule that ends with "(script check)"."
