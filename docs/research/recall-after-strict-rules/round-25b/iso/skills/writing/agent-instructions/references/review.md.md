Blocking checklist:
1. "When a step needs the result of a later step, put the later step first. (blocking)" - none
2. "When a step or a procedure has a condition, write the condition before the action. (blocking)" - line 42: "Examine the report folder of a reviewer only after its last message."; line 49: "Do not review a file again when its report is in the report folder of that reviewer."; line 208: "Do not start a reader subagent while a review round continues."; line 229: "Change a tested quote only when a correction changes its text."; line 242: "Also write a closed list for the out-of-scope report when it has a problem of the script."; line 252: "Then do the next reader-test round, if the limit permits it."; line 276: "You can use a loop `for <name> in <words>; do <commands>; done` only when each command in the loop is on this list."; line 334: "Run the load test only when the change edits the `description` of a Skill."; line 339: "Do not run a test again when it passed."
3. "When a rule has no heading that gives its condition, put the rule in a section whose heading gives the condition. (blocking)" - none
4. "When you add a pointer or change the condition of a pointer, put the pointer in a section whose heading gives the condition. (blocking)" - none
5. "When a pointer is not a sentence, write the pointer as a sentence. (blocking)" - none
6. "When a pointer gives no condition to read its target, add the condition to the pointer, also when the heading gives the condition. (blocking)" - none
7. "When a pointer names its target without a path, write the path. (blocking)" - line 188: "Also read the files that the pointers in these files identify."

File sizes:
- skills/writing/agent-instructions/references/review.md: 49,320 bytes, 456 lines. Limit: none. `loading-rules.md` gives limits only for entry files, `SKILL.md`, the glossary, `MEMORY.md`, and `docs/agents/` files. This file is a reference file of a Skill.

Text to move: none. The move rules in `loading-rules.md` are for a `SKILL.md` file and entry-file text. This file is a reference file.

Moved text: none. The Changes line gives "all" for this file and gives no moved section.

Pointer conditions (pointers in the pointer list for this file):
- Line 56, "Before each review round": "Run the check script on the full file of each Markdown file of the review target, as "When you run the check script" in `SKILL.md` tells you." - The heading and item 3 give the condition: at the start of each review round, when you run the check script. Condition given.
- Line 61, "When you start the reviewers": "Before you start the reviewers, find the list files in "Terms in this skill" in `SKILL.md`." - Condition given.
- Lines 67 to 69, "When you start the reviewers": the table cells name the reference files that the author gives to each reviewer. These cells are reference data for the reviewer prompt, not pointers for the reader of this file.
- Line 155, "During and after a review round": "Run it as "When you run the check script" in `SKILL.md` tells you." - The condition is the run of the report form that the previous sentence gives: "Before you change a file of the round". Condition given.
- Line 201, "After the last review round": "Run the check script on the full file of each changed file, as "When you run the check script" in `SKILL.md` tells you." - The heading and line 198 give the condition: each correction after review round 2. Condition given.
- Line 236, "After the self-check: the reader test": "Run the report form for reader reports as "When you run the check script" in `SKILL.md` tells you." - Item 8 gives the condition: "Before you change a file of the round". Condition given.
- Lines 333 and 353: "Run each test as the `README.md` of the tests tells you.", "Then grade each test as that `README.md` tells you.", and "Make the setup of the check in that copy, as the `README.md` of the tests tells you." - Each sentence gives its condition: when you run, grade, or set up a test. The path is the test folder of the project that item 1 finds. Condition given.
- Line 435, "When no subagent is available": "Write it as the Warnings part in `end-of-run-report.md` tells you." - Item 7 gives the condition: "When you write the end-of-run report". The file name is permitted by the table in "When two sources do not agree" in `SKILL.md`. Condition given.
- Line 439, "When a reviewer gives a finding": "When a reviewer gives a finding, correct your text, or reject the finding as `references/review.md` tells you." - Condition given.
- Line 452, "When you save a file or run a command in a round": "You can save the JSON output of the check script with `>`, as `SKILL.md` shows." - Condition given: when you save the JSON output.
- Lines 14, 15, 61 (`review.md`), 71, 217, and 232: these sentences name a file, but they do not tell the agent to read the file. They are not pointers.

Pointers that name no file:
- Line 188: "Also read the files that the pointers in these files identify."

Findings:

- Rule: "When a step or a procedure has a condition, write the condition before the action. (blocking)"
- Text: "Examine the report folder of a reviewer only after its last message."
- Problem: In skills/writing/agent-instructions/references/review.md line 42, the condition "after its last message" comes after the action "Examine the report folder".
- Correction: "After the last message of a reviewer, examine the report folder of that reviewer. Before that message, do not examine the folder."

- Rule: "When a step or a procedure has a condition, write the condition before the action. (blocking)"
- Text: "Do not review a file again when its report is in the report folder of that reviewer."
- Problem: In skills/writing/agent-instructions/references/review.md line 49, the condition "when its report is in the report folder of that reviewer" comes after the action "Do not review a file again".
- Correction: "When the report folder of a reviewer has the report of a file, do not review that file again."

- Rule: "When a step or a procedure has a condition, write the condition before the action. (blocking)"
- Text: "Do not start a reader subagent while a review round continues."
- Problem: In skills/writing/agent-instructions/references/review.md line 208, the condition "while a review round continues" comes after the action "Do not start a reader subagent".
- Correction: "While a review round continues, do not start a reader subagent."

- Rule: "When a step or a procedure has a condition, write the condition before the action. (blocking)"
- Text: "Change a tested quote only when a correction changes its text."
- Problem: In skills/writing/agent-instructions/references/review.md line 229, the condition "only when a correction changes its text" comes after the action "Change a tested quote".
- Correction: "When a correction changes the text of a tested quote, change that tested quote. Do not change the other tested quotes."

- Rule: "When a step or a procedure has a condition, write the condition before the action. (blocking)"
- Text: "Also write a closed list for the out-of-scope report when it has a problem of the script."
- Problem: In skills/writing/agent-instructions/references/review.md line 242, the condition "when it has a problem of the script" comes after the action "write a closed list for the out-of-scope report".
- Correction: "When the out-of-scope report has a problem of the script, also write a closed list for that report."

- Rule: "When a step or a procedure has a condition, write the condition before the action. (blocking)"
- Text: "Then do the next reader-test round, if the limit permits it."
- Problem: In skills/writing/agent-instructions/references/review.md line 252, the condition "if the limit permits it" comes after the action "do the next reader-test round".
- Correction: "Then, if the limit permits one more reader-test round, do the next reader-test round."

- Rule: "When a step or a procedure has a condition, write the condition before the action. (blocking)"
- Text: "You can use a loop `for <name> in <words>; do <commands>; done` only when each command in the loop is on this list."
- Problem: In skills/writing/agent-instructions/references/review.md line 276, in the reader prompt, the condition "only when each command in the loop is on this list" comes after the permitted action.
- Correction: "When each command in a loop is on this list, you can use the loop `for <name> in <words>; do <commands>; done`. Do not use other loops."

- Rule: "When a step or a procedure has a condition, write the condition before the action. (blocking)"
- Text: "Run the load test only when the change edits the `description` of a Skill."
- Problem: In skills/writing/agent-instructions/references/review.md line 334, the condition "only when the change edits the `description` of a Skill" comes after the action "Run the load test".
- Correction: "When the change edits the `description` of a Skill, run the load test. For other changes, do not run the load test."

- Rule: "When a step or a procedure has a condition, write the condition before the action. (blocking)"
- Text: "Do not run a test again when it passed."
- Problem: In skills/writing/agent-instructions/references/review.md line 339, the condition "when it passed" comes after the action "Do not run a test again".
- Correction: "When a test passed, do not run that test again."

- Rule: "When a pointer names its target without a path, write the path. (blocking)"
- Text: "Also read the files that the pointers in these files identify."
- Problem: In skills/writing/agent-instructions/references/review.md line 188, the confirmer prompt tells the confirmer to read files but gives no path, and the confirmer prompt has no line that gives the pointer targets, as the reviewer prompt does on line 93.
- Correction: Add the line "Pointer targets: <absolute paths of the files that the pointers in the files under review identify, or "none">" after the Findings line, and write "Also read each file in the Pointer targets line."

- Rule: "When 2 parts of a file give different facts or instructions for the same case, change the text so that the 2 parts agree. (advisory)"
- Text: "A reviewer also fails when its last message does not give the report path of each file in the round list."
- Problem: In skills/writing/agent-instructions/references/review.md line 42, a loading reviewer fails when it gives no report for a file in the round list, but line 61 says that the loading reviewer gives no report for a list file, and line 31 puts each file in the `Changes:` line in the round list, so a job that changes a list file and a different file gives 2 different instructions for the same loading reviewer.
- Correction: "A reviewer also fails when its last message does not give the report path of each file in the `Changes:` line of its prompt."

- Rule: "When text gives a fact that the code, the Git history, or a pointer target also gives, remove the text. (advisory)"
- Text: "The check script of this skill examines each rule that ends with "(script check)"."
- Problem: In skills/writing/agent-instructions/references/review.md line 3, the sentence gives the same fact as skills/writing/agent-instructions/SKILL.md line 117, which is a pointer target of this file.
- Correction: Remove the sentence and start line 3 with "The rules that end with "(script check)" are countable."

- Rule: "When a rule gives only the condition of its section heading again, remove that condition from the rule. A pointer is different, because it gives its condition. (advisory)"
- Text: "Start the reader test only after the self-check stops."
- Problem: In skills/writing/agent-instructions/references/review.md line 208, the sentence gives the condition of the heading "After the self-check: the reader test" on line 206 again.
- Correction: Remove the sentence, and keep "While a review round continues, do not start a reader subagent."
