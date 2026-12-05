Blocking checklist:
1. "When a sentence tells the reader to do an action, write the sentence in the imperative (rule 5.3). (blocking)" - line 445: "The main agent obeys this section."
2. "When you write "must", write it only in a condition or in a safety instruction (rule 5.3). (blocking)" - line 105: "Do not use `cd`, `*`, or a loop to read files, because the tool calls must show each file that you read."; line 155: "Do not use `*`, because the command must show which reports the script examined."; line 346: "Put the check in a warning, and write that the user must run it."
3. "When a sentence gives 2 instructions that do not occur at the same time, write 2 sentences (rule 5.2). (blocking)" - line 346: "Put the check in a warning, and write that the user must run it."

File size:
- /home/a1exk/Projects/agent-context-297/skills/writing/agent-instructions/references/review.md: 49,320 bytes, 456 lines. Limit: none. "When you examine the file size" in loading-rules.md gives no limit for a reference file of a Skill.

Findings:

- Rule: 5.3 "When a sentence tells the reader to do an action, write the sentence in the imperative (rule 5.3). (blocking)"
- Text: "The main agent obeys this section."
- Problem: In /home/a1exk/Projects/agent-context-297/skills/writing/agent-instructions/references/review.md line 445, the sentence tells the reader, the main agent, to obey the section, but it is a statement and not an imperative.
- Correction: "When you are the main agent, obey this section."

- Rule: 5.3 "When you write "must", write it only in a condition or in a safety instruction (rule 5.3). (blocking)"
- Text: "Do not use `cd`, `*`, or a loop to read files, because the tool calls must show each file that you read."
- Problem: In /home/a1exk/Projects/agent-context-297/skills/writing/agent-instructions/references/review.md line 105, "must" is in a cause, not in a condition or in a safety instruction.
- Correction: "Do not use `cd`, `*`, or a loop to read files, because then the tool calls do not show each file that you read."

- Rule: 5.3 "When you write "must", write it only in a condition or in a safety instruction (rule 5.3). (blocking)"
- Text: "Do not use `*`, because the command must show which reports the script examined."
- Problem: In /home/a1exk/Projects/agent-context-297/skills/writing/agent-instructions/references/review.md line 155, "must" is in a cause, not in a condition or in a safety instruction.
- Correction: "Do not use `*`, because then the command does not show which reports the script examined."

- Rule: 5.3 "When you write "must", write it only in a condition or in a safety instruction (rule 5.3). (blocking)"
- Text: "Put the check in a warning, and write that the user must run it."
- Problem: In /home/a1exk/Projects/agent-context-297/skills/writing/agent-instructions/references/review.md line 346, "must" gives an instruction to the user, not a condition or a safety instruction.
- Correction: "Put the check in a warning. In that warning, tell the user to run the check."

- Rule: 5.2 "When a sentence gives 2 instructions that do not occur at the same time, write 2 sentences (rule 5.2). (blocking)"
- Text: "Put the check in a warning, and write that the user must run it."
- Problem: In /home/a1exk/Projects/agent-context-297/skills/writing/agent-instructions/references/review.md line 346, one sentence gives 2 instructions in a sequence: put the check in a warning, then write a text for the user.
- Correction: "Put the check in a warning. In that warning, tell the user to run the check."
