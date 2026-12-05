Blocking checklist:
1. "When a sentence without a word has 2 meanings, write that word (rule 4.2). (blocking)" - line 3: "an instruction or does not obey a rule, use this skill"
2. "When "with" can have two meanings in a sentence, write a different sentence (GR-2). (blocking)" - none
3. "When a pronoun, for example "it", "they", or "this", can refer to 2 or more items, write the noun in place of the pronoun (GR-3 and GR-4). (blocking)" - none

File size:
- skills/writing/agent-instructions/SKILL.md: 18,002 bytes, 151 lines. Limit: 20,000 bytes (loading-rules.md), less than 500 lines (agent-skills-spec.md).

Findings:

- Rule: rule 4.2 "When a sentence without a word has 2 meanings, write that word (rule 4.2). (blocking)"
- Text: "an instruction or does not obey a rule, use this skill"
- Problem: In skills/writing/agent-instructions/SKILL.md line 3 (the `description`), the verb "does not obey" has no subject, so its subject can be "the agent" in the quoted phrase or "a user" at the start of the sentence.
- Correction: When a user tells you that \"the agent keeps ignoring\" an instruction or that the agent does not obey a rule, use this skill.
