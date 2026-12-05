Blocking checklist:
1. "When a step needs the result of a later step, put the later step first. (blocking)" - none
2. "When a step or a procedure has a condition, write the condition before the action. (blocking)" - line 42: "Examine the report folder of a reviewer only after its last message."; line 49: "Do not review a file again when its report is in the report folder of that reviewer."; line 208: "Start the reader test only after the self-check stops."; line 229: "Change a tested quote only when a correction changes its text."; line 242: "Also write a closed list for the out-of-scope report when it has a problem of the script."; line 247: "Do not change a file of the readers until all readers and confirmers of the round give their reports."; line 252: "Then do the next reader-test round, if the limit permits it."; line 276: "You can use a loop `for <name> in <words>; do <commands>; done` only when each command in the loop is on this list."; line 324: "Start these steps only after a reader-test round passes."; line 334: "Run the load test only when the change edits the `description` of a Skill."; line 339: "Do not run a test again when it passed."
3. "When a rule has no heading that gives its condition, put the rule in a section whose heading gives the condition. (blocking)" - none
4. "When you add a pointer or change the condition of a pointer, put the pointer in a section whose heading gives the condition. (blocking)" - none
5. "When a pointer is not a sentence, write the pointer as a sentence. (blocking)" - none
6. "When a pointer gives no condition to read its target, add the condition to the pointer, also when the heading gives the condition. (blocking)" - none
7. "When a pointer names its target without a path, write the path. (blocking)" - none

File size:
- references/review.md: 49,320 bytes, 456 lines. Limit: none. `references/loading-rules.md` gives no limit for a reference file.

Text to move: none. The only move rule in the rule files of this reviewer is for a file that loads in each session. This reference file does not load in each session.

Moved text: none. The Changes line gives no moved section.

Pointer conditions (pointer list, references/review.md):
- Lines 14 and 15: not pointers. They give facts about `SKILL.md` and the `references/` folder.
- Line 56: item 3 of "Before each review round". The heading gives the condition, and the sentence starts with the action "Run the check script" at that time.
- Line 61: condition "Before you start the reviewers". Heading "When you start the reviewers" gives a condition. The second sentence on line 61 names this file and is not a pointer.
- Lines 67 to 69: table cells that give the reference files for each reviewer. They are not pointers for the author.
- Line 71: not pointers.
- Line 155: the pointer follows "Before you change a file of the round, run the report form of the check script once for each file in the round list." Heading "During and after a review round" gives a condition.
- Line 201: heading "After the last review round" gives a condition. The sentence is item 2 of the steps "on each correction after review round 2".
- Line 217: an example pointer in the text. It is not a pointer.
- Line 232: not pointers. They name the first file of the readers.
- Line 236: the pointer follows "Before you change a file of the round, run the report form for reader reports one time for the round."
- Line 328: not a pointer. It gives the usual folder of the tests.
- Line 333: the 2 sentences are steps that run and grade each selected test. The time of the step is the condition. Heading "After the reader test: the output tests and the manual checks" gives a condition.
- Line 353: the sentence is step 1 of "Do these steps for each run of a manual check". Heading "When you run a manual check" gives a condition.
- Line 435: the pointer follows "When you write the end-of-run report, add the warning about the checks that you did yourself."
- Line 439: condition "When a reviewer gives a finding". Heading "When a reviewer gives a finding" gives a condition. The target is this file.
- Line 452: not a pointer. It permits a command form.

Pointers that name no file: none.

Findings:

- Rule: "When a step or a procedure has a condition, write the condition before the action. (blocking)"
- Text: "Examine the report folder of a reviewer only after its last message."
- Problem: In references/review.md line 42, the condition "only after its last message" comes after the action "Examine the report folder of a reviewer".
- Correction: "After the last message of a reviewer, examine its report folder. Do not examine the report folder before that message."

- Rule: "When a step or a procedure has a condition, write the condition before the action. (blocking)"
- Text: "Do not review a file again when its report is in the report folder of that reviewer."
- Problem: In references/review.md line 49, the condition "when its report is in the report folder of that reviewer" comes after the action "Do not review a file again".
- Correction: "When the report of a file is in the report folder of that reviewer, do not review the file again."

- Rule: "When a step or a procedure has a condition, write the condition before the action. (blocking)"
- Text: "Start the reader test only after the self-check stops."
- Problem: In references/review.md line 208, the condition "only after the self-check stops" comes after the action "Start the reader test".
- Correction: "After the self-check stops, start the reader test. Do not start it before the self-check stops."

- Rule: "When a step or a procedure has a condition, write the condition before the action. (blocking)"
- Text: "Change a tested quote only when a correction changes its text."
- Problem: In references/review.md line 229, the condition "only when a correction changes its text" comes after the action "Change a tested quote".
- Correction: "When a correction changes the text of a tested quote, change that tested quote. Do not change a tested quote in other cases."

- Rule: "When a step or a procedure has a condition, write the condition before the action. (blocking)"
- Text: "Also write a closed list for the out-of-scope report when it has a problem of the script."
- Problem: In references/review.md line 242, the condition "when it has a problem of the script" comes after the action "Also write a closed list for the out-of-scope report".
- Correction: "When the out-of-scope report has a problem of the script, also write a closed list for that report."

- Rule: "When a step or a procedure has a condition, write the condition before the action. (blocking)"
- Text: "Do not change a file of the readers until all readers and confirmers of the round give their reports."
- Problem: In references/review.md line 247, the condition "until all readers and confirmers of the round give their reports" comes after the action "Do not change a file of the readers".
- Correction: "Before all readers and confirmers of the round give their reports, do not change a file of the readers."

- Rule: "When a step or a procedure has a condition, write the condition before the action. (blocking)"
- Text: "Then do the next reader-test round, if the limit permits it."
- Problem: In references/review.md line 252, the condition "if the limit permits it" comes after the action "do the next reader-test round".
- Correction: "Then, if the limit permits a next reader-test round, do that round."

- Rule: "When a step or a procedure has a condition, write the condition before the action. (blocking)"
- Text: "You can use a loop `for <name> in <words>; do <commands>; done` only when each command in the loop is on this list."
- Problem: In references/review.md line 276, in the reader prompt, the condition "only when each command in the loop is on this list" comes after the action "You can use a loop".
- Correction: "When each command in a loop is on this list, you can use the loop `for <name> in <words>; do <commands>; done`."

- Rule: "When a step or a procedure has a condition, write the condition before the action. (blocking)"
- Text: "Start these steps only after a reader-test round passes."
- Problem: In references/review.md line 324, the condition "only after a reader-test round passes" comes after the action "Start these steps".
- Correction: "After a reader-test round passes, start these steps. Do not start them before a reader-test round passes."

- Rule: "When a step or a procedure has a condition, write the condition before the action. (blocking)"
- Text: "Run the load test only when the change edits the `description` of a Skill."
- Problem: In references/review.md line 334, the condition "only when the change edits the `description` of a Skill" comes after the action "Run the load test".
- Correction: "7. When the change edits the `description` of a Skill, run the load test. In the other cases, do not run it."

- Rule: "When a step or a procedure has a condition, write the condition before the action. (blocking)"
- Text: "Do not run a test again when it passed."
- Problem: In references/review.md line 339, the condition "when it passed" comes after the action "Do not run a test again".
- Correction: "When a test passed, do not run it again."
