Blocking checklist:
1. "When a step needs the result of a later step, put the later step first. (blocking)" - none
2. "When a step or a procedure has a condition, write the condition before the action. (blocking)" - none
3. "When a rule has no heading that gives its condition, put the rule in a section whose heading gives the condition. (blocking)" - none
4. "When you add a pointer or change the condition of a pointer, put the pointer in a section whose heading gives the condition. (blocking)" - none
5. "When a pointer is not a sentence, write the pointer as a sentence. (blocking)" - none
6. "When a pointer gives no condition to read its target, add the condition to the pointer, also when the heading gives the condition. (blocking)" - none
7. "When a pointer names its target without a path, write the path. (blocking)" - none

File size:
- skills/writing/agent-instructions/references/end-of-run-report.md: 6,522 bytes, 69 lines. Limit: none. The table in "When you examine the file size" in loading-rules.md gives no limit for a reference file of a Skill.

Pointer list of the file under review (heading: "When you write the end-of-run report"):
- Line 36: "When you write this item, find these problems in "When a blocking problem stays open at a limit" in `references/review.md`." - pointer. The sentence gives the condition "When you write this item".
- Line 38: "When you write this item, find these findings in item 5 of "During and after a review round" in `references/review.md`." - pointer. The sentence gives the condition "When you write this item".
- Line 48: "Each case where two sources do not agree and that the table in "When two sources do not agree" in `SKILL.md` does not give, with the obeyed tier." - not a pointer. The item names a warning.
- Line 48: "When you write this item, find the known cases in the table in "When two sources do not agree" in `SKILL.md`." - pointer. The sentence gives the condition "When you write this item".
- Line 56: "In the edit job, a Skill that has no `agents/openai.yaml`, with the full text of the recommended file." - not a pointer. The item names a warning.
- Line 63: "In the edit job, before you write the report, read "When you recommend text to move" in `references/loading-rules.md`." - pointer. The sentence gives the condition "In the edit job, before you write the report".
- Line 63: "Then find each extraction candidate in the unchanged parts as "When you recommend text to move" in `references/loading-rules.md` tells you." - pointer. "Then" connects it to the condition of the previous sentence.
- Line 64: "If "When you recommend text to move" in `references/loading-rules.md` gives that section, add it to the Extraction candidates part." - pointer. The sentence and the previous sentence give the condition: a reviewer other than the loading reviewer tells you to move text in an unchanged part.
- Line 67: "For a manual check, also give the evidence that "When you run a manual check" in `references/review.md` tells you to record." - pointer. The sentence gives the condition "For a manual check".

Pointers that name no file: none.

Text to move: none. The file is a reference file. The template in its code block is already in a reference file.

Moved text: none. The Changes line gives "all" for this file and gives no pointer of a moved section.

- Rule: "When text gives a fact that the code, the Git history, or a pointer target also gives, remove the text. (advisory)"
- Text: "Write each extraction candidate in the Extraction candidates part, also when the file is less than its file-size limit."
- Problem: Line 63 of skills/writing/agent-instructions/references/end-of-run-report.md gives the same facts as lines 163 and 167 of the pointer target skills/writing/agent-instructions/references/loading-rules.md ("also when the file size is less than the limit" and "Write each extraction candidate in the Extraction candidates part of the report."), and step 3 on line 9 of the same file also tells you to include each extraction candidate.
- Correction: Remove the sentence. Keep "In the edit job, before you write the report, read "When you recommend text to move" in `references/loading-rules.md`. Then find each extraction candidate in the unchanged parts as "When you recommend text to move" in `references/loading-rules.md` tells you."

- Rule: "When a rule changes the usual work of an agent, add one short cause to the rule. (advisory)"
- Text: "Save the full report to a file in a temporary folder that is not in the project."
- Problem: Step 4 on line 10 of skills/writing/agent-instructions/references/end-of-run-report.md tells the agent to save its report outside the project, but no text in the file or in its pointer targets gives the cause for a folder that is not in the project.
- Correction: "Save the full report to a file in a temporary folder that is not in the project, because the report is not a file of the project."
