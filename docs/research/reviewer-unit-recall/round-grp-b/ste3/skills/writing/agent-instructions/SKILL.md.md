Blocking checklist:
1. "When a sentence tells the reader to do an action, write the sentence in the imperative (rule 5.3). (blocking)" - none
2. "When you write "must", write it only in a condition or in a safety instruction (rule 5.3). (blocking)" - line 31: "**Loading rules** are the rules that a file must obey."
3. "When a sentence gives 2 instructions that do not occur at the same time, write 2 sentences (rule 5.2). (blocking)" - none

File size: skills/writing/agent-instructions/SKILL.md has 18,002 bytes. The limit is 20,000 bytes (loading-rules.md, "When you examine the file size").

- Rule: rule 5.3, "When you write "must", write it only in a condition or in a safety instruction (rule 5.3). (blocking)"
- Text: "**Loading rules** are the rules that a file must obey."
- Problem: In skills/writing/agent-instructions/SKILL.md line 31, "must" is in a definition, not in a condition or in a safety instruction.
- Correction: "**Loading rules** are the rules that a file obeys so that each platform loads the file."

- Rule: "When a section has a specified condition and 3 or more rules, move the section to a reference file. (advisory)"
- Text: "When you run the check script"
- Problem: In skills/writing/agent-instructions/SKILL.md lines 113 to 147, the section has a specified condition in its heading and more than 3 rules, so it is text to move.
- Correction: Move the section to "references/check-script.md". In its old place, write "## When you run the check script" and "When you run the check script, read `references/check-script.md`."

- Rule: "When a section has a specified condition and 3 or more rules, move the section to a reference file. (advisory)"
- Text: "When two sources do not agree"
- Problem: In skills/writing/agent-instructions/SKILL.md lines 61 to 85, the section has a specified condition in its heading and more than 3 rules in its tier list and its table, so it is text to move.
- Correction: Move the section to "references/tiers.md". In its old place, write "## When two sources do not agree" and "When two sources do not agree, read `references/tiers.md`." Then change the pointers in references/end-of-run-report.md line 48 to the new file.
