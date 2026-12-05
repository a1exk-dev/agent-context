Blocking checklist:
1. "When a sentence tells the reader to do an action, write the sentence in the imperative (rule 5.3). (blocking)" - none
2. "When you write "must", write it only in a condition or in a safety instruction (rule 5.3). (blocking)" - line 31: "**Loading rules** are the rules that a file must obey."
3. "When a sentence gives 2 instructions that do not occur at the same time, write 2 sentences (rule 5.2). (blocking)" - none

File size:
- /home/a1exk/Projects/agent-context-297/skills/writing/agent-instructions/SKILL.md: 18,002 bytes, 151 lines. Limit: a maximum of 20,000 bytes (loading-rules.md) and less than 500 lines (agent-skills-spec.md).

Findings:

- Rule: 5.3 "When you write "must", write it only in a condition or in a safety instruction (rule 5.3). (blocking)"
- Text: "**Loading rules** are the rules that a file must obey."
- Problem: In /home/a1exk/Projects/agent-context-297/skills/writing/agent-instructions/SKILL.md line 31, "must" is in a definition, not in a condition or in a safety instruction.
- Correction: "**Loading rules** are the rules that a platform and `skills-ref validate` apply to a file."
