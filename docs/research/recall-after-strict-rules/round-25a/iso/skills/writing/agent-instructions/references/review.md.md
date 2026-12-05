Blocking checklist:
1. "When a step needs the result of a later step, put the later step first. (blocking)" - none
2. "When a step or a procedure has a condition, write the condition before the action. (blocking)" - line 42: "Examine the report folder of a reviewer only after its last message."; line 49: "Do not review a file again when its report is in the report folder of that reviewer."; line 208: "Start the reader test only after the self-check stops."; line 208: "Do not start a reader subagent while a review round continues."; line 229: "Change a tested quote only when a correction changes its text."; line 242: "Also write a closed list for the out-of-scope report when it has a problem of the script."; line 242: "Write "yes" when the step obeys its quote for the task."; line 247: "Do not change a file of the readers until all readers and confirmers of the round give their reports."; line 324: "Start these steps only after a reader-test round passes."; line 326: "Select no output test, no load test, and no manual check for a list file."; line 334: "Run the load test only when the change edits the `description` of a Skill."; line 339: "Do not run a test again when it passed."
3. "When a rule has no heading that gives its condition, put the rule in a section whose heading gives the condition. (blocking)" - none
4. "When you add a pointer or change the condition of a pointer, put the pointer in a section whose heading gives the condition. (blocking)" - none
5. "When a pointer is not a sentence, write the pointer as a sentence. (blocking)" - none
6. "When a pointer gives no condition to read its target, add the condition to the pointer, also when the heading gives the condition. (blocking)" - none
7. "When a pointer names its target without a path, write the path. (blocking)" - line 188: "Also read the files that the pointers in these files identify."

File size:
- skills/writing/agent-instructions/references/review.md: 49,320 bytes, 456 lines. Limit: none. The table in "When you examine the file size" in loading-rules.md gives no limit for a reference file of a Skill.

Text to move:
- None. The move rules in "When the write job makes a SKILL.md or entry-file text" in loading-rules.md are for a `SKILL.md` file and entry-file text. This file is a reference file.

Moved text:
- None. The Changes line gives "all" and no moved section.

Pointer conditions:
- Line 56, heading "Before each review round": "Run the check script on the full file of each Markdown file of the review target, as "When you run the check script" in `SKILL.md` tells you." The action "Run the check script" and the heading give the condition.
- Line 61, heading "When you start the reviewers": "Before you start the reviewers, find the list files in "Terms in this skill" in `SKILL.md`." The sentence and the heading give the condition.
- Line 155, heading "During and after a review round": "Run it as "When you run the check script" in `SKILL.md` tells you." The action "Run it" (the report form, before you change a file of the round) and the heading give the condition.
- Line 201, heading "After the last review round": "Run the check script on the full file of each changed file, as "When you run the check script" in `SKILL.md` tells you." The action and the heading give the condition.
- Line 236, heading "After the self-check: the reader test": "Run the report form for reader reports as "When you run the check script" in `SKILL.md` tells you." The action and the heading give the condition.
- Lines 333 and 353, headings "After the reader test: the output tests and the manual checks" and "When you run a manual check": "Run each test as the `README.md` of the tests tells you.", "Then grade each test as that `README.md` tells you.", and "Make the setup of the check in that copy, as the `README.md` of the tests tells you." The actions and the headings give the condition. Item 1 on line 328 identifies the folder of the tests.
- Line 435, heading "When no subagent is available": "Write it as the Warnings part in `end-of-run-report.md` tells you." The sentence before it, "When you write the end-of-run report, add the warning about the checks that you did yourself.", and the heading give the condition.
- Line 439, heading "When a reviewer gives a finding": "When a reviewer gives a finding, correct your text, or reject the finding as `references/review.md` tells you." The sentence and the heading give the condition. The target is this file.
- Line 452, heading "When you save a file or run a command in a round": "You can save the JSON output of the check script with `>`, as `SKILL.md` shows." The sentence and the heading give the condition.
- Prompt lines 96 and 100: "Before the review, read the file in the Report requirements line." and "Before you give a finding, read each file in the Pointer targets line and each file that a sentence in the pointer list names." The sentences give the condition. The prompt lines Report requirements and Pointer targets, and the JSON file, give the absolute paths.
- The other sentences in the pointer list for this file (lines 14, 15, 61 "Where `review.md` gives ...", 67, 68, 69, 71, 217, 232, 328) name a file as a fact, an example, a location, or table data. They are not pointers.

Pointers that name no file:
- Line 188 (confirmer prompt): "Also read the files that the pointers in these files identify." The confirmer prompt has no line that gives the paths of these files. A finding follows.
- Line 268 (reader prompt): "Read the files that the instruction tells you to read for this task." This sentence is not a pointer to a specified file. The reader test examines whether the reader finds the pointers itself, so a path would change the test.
- The section names in quotation marks without a path (for example lines 12, 44, 155, 157, 236, 425) are sections of this file.

Findings:

- Rule: "When a step or a procedure has a condition, write the condition before the action. (blocking)"
- Text: "Examine the report folder of a reviewer only after its last message."
- Problem: In skills/writing/agent-instructions/references/review.md line 42, the condition "only after its last message" comes after the action "Examine the report folder of a reviewer".
- Correction: "After the last message of a reviewer, examine its report folder. Before that message, do not examine it."

- Rule: "When a step or a procedure has a condition, write the condition before the action. (blocking)"
- Text: "Do not review a file again when its report is in the report folder of that reviewer."
- Problem: In skills/writing/agent-instructions/references/review.md line 49, the condition "when its report is in the report folder of that reviewer" comes after the action "Do not review a file again".
- Correction: "When the report of a file is in the report folder of that reviewer, do not review that file again."

- Rule: "When a step or a procedure has a condition, write the condition before the action. (blocking)"
- Text: "Start the reader test only after the self-check stops."
- Problem: In skills/writing/agent-instructions/references/review.md line 208, the condition "only after the self-check stops" comes after the action "Start the reader test".
- Correction: "After the self-check stops, start the reader test. Do not start it before that time."

- Rule: "When a step or a procedure has a condition, write the condition before the action. (blocking)"
- Text: "Do not start a reader subagent while a review round continues."
- Problem: In skills/writing/agent-instructions/references/review.md line 208, the condition "while a review round continues" comes after the action "Do not start a reader subagent".
- Correction: "While a review round continues, do not start a reader subagent."

- Rule: "When a step or a procedure has a condition, write the condition before the action. (blocking)"
- Text: "Change a tested quote only when a correction changes its text."
- Problem: In skills/writing/agent-instructions/references/review.md line 229, the condition "only when a correction changes its text" comes after the action "Change a tested quote".
- Correction: "When a correction changes the text of a tested quote, change that tested quote. In the other cases, keep the tested quote."

- Rule: "When a step or a procedure has a condition, write the condition before the action. (blocking)"
- Text: "Also write a closed list for the out-of-scope report when it has a problem of the script."
- Problem: In skills/writing/agent-instructions/references/review.md line 242, the condition "when it has a problem of the script" comes after the action "Also write a closed list for the out-of-scope report".
- Correction: "When the out-of-scope report has a problem of the script, also write a closed list for that report."

- Rule: "When a step or a procedure has a condition, write the condition before the action. (blocking)"
- Text: "Write "yes" when the step obeys its quote for the task."
- Problem: In skills/writing/agent-instructions/references/review.md line 242, the condition "when the step obeys its quote for the task" comes after the action "Write "yes"".
- Correction: "When the step obeys its quote for the task, write "yes"."

- Rule: "When a step or a procedure has a condition, write the condition before the action. (blocking)"
- Text: "Do not change a file of the readers until all readers and confirmers of the round give their reports."
- Problem: In skills/writing/agent-instructions/references/review.md line 247, the condition "until all readers and confirmers of the round give their reports" comes after the action "Do not change a file of the readers".
- Correction: "Before all readers and confirmers of the round give their reports, do not change a file of the readers."

- Rule: "When a step or a procedure has a condition, write the condition before the action. (blocking)"
- Text: "Start these steps only after a reader-test round passes."
- Problem: In skills/writing/agent-instructions/references/review.md line 324, the condition "only after a reader-test round passes" comes after the action "Start these steps".
- Correction: "After a reader-test round passes, start these steps. Do not start them before that time."

- Rule: "When a step or a procedure has a condition, write the condition before the action. (blocking)"
- Text: "Select no output test, no load test, and no manual check for a list file."
- Problem: In skills/writing/agent-instructions/references/review.md line 326, the condition "for a list file" comes after the action "Select no output test, no load test, and no manual check".
- Correction: "For a list file, select no output test, no load test, and no manual check."

- Rule: "When a step or a procedure has a condition, write the condition before the action. (blocking)"
- Text: "Run the load test only when the change edits the `description` of a Skill."
- Problem: In skills/writing/agent-instructions/references/review.md line 334, the condition "only when the change edits the `description` of a Skill" comes after the action "Run the load test".
- Correction: "7. When the change edits the `description` of a Skill, run the load test. In the other cases, do not run it."

- Rule: "When a step or a procedure has a condition, write the condition before the action. (blocking)"
- Text: "Do not run a test again when it passed."
- Problem: In skills/writing/agent-instructions/references/review.md line 339, the condition "when it passed" comes after the action "Do not run a test again".
- Correction: "When a test passed, do not run that test again."

- Rule: "When a pointer names its target without a path, write the path. (blocking)"
- Text: "Also read the files that the pointers in these files identify."
- Problem: In skills/writing/agent-instructions/references/review.md line 188, the confirmer prompt tells the confirmer to read the pointer targets, but the prompt gives no path of these files, so each confirmer must find the pointers itself and can miss a target.
- Correction: Add the line "Pointer targets: <absolute paths of the files that the pointers in the files under review identify, or "none">" after the Findings line of the confirmer prompt, and write "Also read each file in the Pointer targets line."

- Rule: "When you add a heading for a rule, use the level of the other condition headings. If the file has no other condition heading, use level 2. (advisory)"
- Text: "### During and after a review round"
- Problem: In skills/writing/agent-instructions/references/review.md line 152, the condition heading has level 3 while the other condition headings, for example "## When you start the reviewers" on line 59, have level 2, so the review-round steps (lines 152 to 204) are in the section "When you start the reviewers", whose condition does not agree with them.
- Correction: "## During and after a review round"

- Rule: "When a rule changes the usual work of an agent, add one short cause to the rule. (advisory)"
- Text: "Do not make the copy in a tool call that saves a report."
- Problem: In skills/writing/agent-instructions/references/review.md line 55, the rule limits the usual work of the agent, but it gives no cause.
- Correction: "Do not make the copy in a tool call that saves a report, because each tool call that saves a report must save only that report."
