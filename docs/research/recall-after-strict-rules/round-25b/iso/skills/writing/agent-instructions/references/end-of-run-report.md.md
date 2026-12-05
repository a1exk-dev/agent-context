Blocking checklist:
1. "When a step needs the result of a later step, put the later step first. (blocking)" - none
2. "When a step or a procedure has a condition, write the condition before the action. (blocking)" - none
3. "When a rule has no heading that gives its condition, put the rule in a section whose heading gives the condition. (blocking)" - none
4. "When you add a pointer or change the condition of a pointer, put the pointer in a section whose heading gives the condition. (blocking)" - none
5. "When a pointer is not a sentence, write the pointer as a sentence. (blocking)" - none
6. "When a pointer gives no condition to read its target, add the condition to the pointer, also when the heading gives the condition. (blocking)" - none
7. "When a pointer names its target without a path, write the path. (blocking)" - none

File size:
- skills/writing/agent-instructions/references/end-of-run-report.md: 6,522 bytes. Limit: none. The table in "When you examine the file size" in loading-rules.md gives no limit for a reference file of a Skill.

Text to move:
- None. The file is a reference file. The moved-text rules in loading-rules.md are for a SKILL.md file and for entry-file text.

Pointer conditions (heading of each pointer: "When you write the end-of-run report", which gives a condition):
- Line 36: "When you write this item, find these problems in "When a blocking problem stays open at a limit" in `references/review.md`." - The sentence gives the condition.
- Line 38: "When you write this item, find these findings in item 5 of "During and after a review round" in `references/review.md`." - The sentence gives the condition.
- Line 48: "Each case where two sources do not agree and that the table in "When two sources do not agree" in `SKILL.md` does not give, with the obeyed tier." - Not a pointer. It names the warning item. The next sentence is the pointer.
- Line 48: "When you write this item, find the known cases in the table in "When two sources do not agree" in `SKILL.md`." - The sentence gives the condition.
- Line 56: "In the edit job, a Skill that has no `agents/openai.yaml`, with the full text of the recommended file." - Not a pointer. It names a warning item.
- Line 63: "In the edit job, before you write the report, read "When you recommend text to move" in `references/loading-rules.md`." - The sentence gives the condition.
- Line 63: "Then find each extraction candidate in the unchanged parts as "When you recommend text to move" in `references/loading-rules.md` tells you." - The previous sentence gives the condition, and "Then" connects the two sentences.
- Line 64: "If "When you recommend text to move" in `references/loading-rules.md` gives that section, add it to the Extraction candidates part." - The sentence gives the condition.
- Line 67: "For a manual check, also give the evidence that "When you run a manual check" in `references/review.md` tells you to record." - The sentence gives the condition.

Pointers that name no file:
- None.

Findings:

- Rule: "When a rule gives only the condition of its section heading again, remove that condition from the rule. A pointer is different, because it gives its condition. (advisory)"
- Text: "When you write the report, compare it with each reviewer report."
- Problem: In skills/writing/agent-instructions/references/end-of-run-report.md, line 9 (step 3) starts with "When you write the report", which only gives again the condition of the heading "When you write the end-of-run report" on line 3, and the sentence is not a pointer.
- Correction: "Compare the report with each reviewer report."

- Rule: "When a rule changes the usual work of an agent, add one short cause to the rule. (advisory)"
- Text: "Save the full report to a file in a temporary folder that is not in the project."
- Problem: In skills/writing/agent-instructions/references/end-of-run-report.md, line 10 (step 4) tells the agent to save the report to a temporary folder outside the project, which an agent does not usually do, but no sentence gives the cause for the folder outside the project.
- Correction: "Save the full report to a file in a temporary folder that is not in the project, because the report is not a file of the project."

- Rule: "When a file and its pointer target give different facts or instructions for the same case, change the text so that the 2 files agree. (advisory)"
- Text: "Each finding that a review round tells you to put in a warning."
- Problem: In skills/writing/agent-instructions/references/end-of-run-report.md, line 38 tells the agent to find these findings only in item 5 of "During and after a review round", but item 4 of that section in skills/writing/agent-instructions/references/review.md (line 157) also tells the agent to put each script finding about text that it cannot edit in a warning.
- Correction: "Each finding that a review round tells you to put in a warning. When you write this item, find these findings in items 4 and 5 of "During and after a review round" in `references/review.md`."
