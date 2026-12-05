Blocking checklist:
1. "When a sentence tells the reader to do an action, write the sentence in the imperative (rule 5.3). (blocking)" - line 344: "The test driver starts the session, sends the request of the check, and gives the answers that the check gives."
2. "When you write "must", write it only in a condition or in a safety instruction (rule 5.3). (blocking)" - line 105: "Do not use `cd`, `*`, or a loop to read files, because the tool calls must show each file that you read."; line 155: "Do not use `*`, because the command must show which reports the script examined."
3. "When a sentence gives 2 instructions that do not occur at the same time, write 2 sentences (rule 5.2). (blocking)" - line 344: "The test driver starts the session, sends the request of the check, and gives the answers that the check gives."

File size: skills/writing/agent-instructions/references/review.md has 49,320 bytes. loading-rules.md gives no file-size limit for a reference file.

- Rule: rule 5.3, "When a sentence tells the reader to do an action, write the sentence in the imperative (rule 5.3). (blocking)"
- Text: "The test driver starts the session, sends the request of the check, and gives the answers that the check gives."
- Problem: In skills/writing/agent-instructions/references/review.md line 344, the reader is the test driver, and the sentence tells the reader to do actions, but it is a statement, not an imperative.
- Correction: "Start the session. Then send the request of the check. Give only the answers that the check gives."

- Rule: rule 5.3, "When you write "must", write it only in a condition or in a safety instruction (rule 5.3). (blocking)"
- Text: "Do not use `cd`, `*`, or a loop to read files, because the tool calls must show each file that you read."
- Problem: In skills/writing/agent-instructions/references/review.md line 105, in the reviewer prompt, "must" is in a cause, not in a condition or in a safety instruction.
- Correction: "Do not use `cd`, `*`, or a loop to read files, because then the tool calls do not show each file that you read."

- Rule: rule 5.3, "When you write "must", write it only in a condition or in a safety instruction (rule 5.3). (blocking)"
- Text: "Do not use `*`, because the command must show which reports the script examined."
- Problem: In skills/writing/agent-instructions/references/review.md line 155, "must" is in a cause, not in a condition or in a safety instruction.
- Correction: "Do not use `*`, because then the command does not show which reports the script examined."

- Rule: rule 5.2, "When a sentence gives 2 instructions that do not occur at the same time, write 2 sentences (rule 5.2). (blocking)"
- Text: "The test driver starts the session, sends the request of the check, and gives the answers that the check gives."
- Problem: In skills/writing/agent-instructions/references/review.md line 344, one sentence gives 3 actions of the test driver that occur one after the other.
- Correction: "Start the session. Then send the request of the check. Give only the answers that the check gives."
