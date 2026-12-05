Blocking checklist:
1. "When a step needs the result of a later step, put the later step first. (blocking)" - none
2. "When a step or a procedure has a condition, write the condition before the action. (blocking)" - line 49: "Do not review a file again when its report is in the report folder of that reviewer."; line 208: "Do not start a reader subagent while a review round continues."; line 326: "Select no output test, no load test, and no manual check for a list file."; line 334: "Run the load test only when the change edits the `description` of a Skill."; line 339: "Do not run a test again when it passed."
3. "When a rule has no heading that gives its condition, put the rule in a section whose heading gives the condition. (blocking)" - none
4. "When you add a pointer or change the condition of a pointer, put the pointer in a section whose heading gives the condition. (blocking)" - none
5. "When a pointer is not a sentence, write the pointer as a sentence. (blocking)" - none
6. "When a pointer gives no condition to read its target, add the condition to the pointer, also when the heading gives the condition. (blocking)" - none
7. "When a pointer names its target without a path, write the path. (blocking)" - line 439: "When a reviewer gives a finding, correct your text, or reject the finding as `references/review.md` tells you."

File size: 49,320 bytes and 456 lines. Limit: loading-rules.md gives no file-size limit for a reference file.

- Rule: "When a step or a procedure has a condition, write the condition before the action. (blocking)"
- Text: "Do not review a file again when its report is in the report folder of that reviewer."
- Problem: In skills/writing/agent-instructions/references/review.md line 49, the condition "when its report is in the report folder of that reviewer" comes after the action.
- Correction: "When the report of a file is in the report folder of that reviewer, do not review that file again."

- Rule: "When a step or a procedure has a condition, write the condition before the action. (blocking)"
- Text: "Do not start a reader subagent while a review round continues."
- Problem: In skills/writing/agent-instructions/references/review.md line 208, the condition "while a review round continues" comes after the action.
- Correction: "While a review round continues, do not start a reader subagent."

- Rule: "When a step or a procedure has a condition, write the condition before the action. (blocking)"
- Text: "Select no output test, no load test, and no manual check for a list file."
- Problem: In skills/writing/agent-instructions/references/review.md line 326, the condition "for a list file" comes after the action.
- Correction: "For a list file, select no output test, no load test, and no manual check."

- Rule: "When a step or a procedure has a condition, write the condition before the action. (blocking)"
- Text: "Run the load test only when the change edits the `description` of a Skill."
- Problem: In skills/writing/agent-instructions/references/review.md line 334, the condition "only when the change edits the `description` of a Skill" comes after the action.
- Correction: "When the change edits the `description` of a Skill, run the load test. For other changes, do not run the load test."

- Rule: "When a step or a procedure has a condition, write the condition before the action. (blocking)"
- Text: "Do not run a test again when it passed."
- Problem: In skills/writing/agent-instructions/references/review.md line 339, the condition "when it passed" comes after the action.
- Correction: "When a test passed, do not run that test again."

- Rule: "When a pointer names its target without a path, write the path. (blocking)"
- Text: "When a reviewer gives a finding, correct your text, or reject the finding as `references/review.md` tells you."
- Problem: In skills/writing/agent-instructions/references/review.md line 439, the pointer is in `review.md` and names `review.md` again, so it does not identify the part that tells how to reject a finding (item 4 of "During and after a review round", line 157).
- Correction: "When a reviewer gives a finding, correct your text, or reject the finding as item 4 of "During and after a review round" tells you."

- Rule: "When you add a heading for a rule, use the level of the other condition headings. If the file has no other condition heading, use level 2. (advisory)"
- Text: "### During and after a review round"
- Problem: In skills/writing/agent-instructions/references/review.md line 152, the condition heading has level 3 under "## When you start the reviewers", but other condition headings, for example "## Before each review round" on line 52, have level 2.
- Correction: "## During and after a review round"
