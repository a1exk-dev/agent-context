Blocking checklist:
1. "When a step needs the result of a later step, put the later step first. (blocking)" - none
2. "When a step or a procedure has a condition, write the condition before the action. (blocking)" - line 49: "Examine only the rules that you add or change for these cases."
3. "When a rule has no heading that gives its condition, put the rule in a section whose heading gives the condition. (blocking)" - none
4. "When you add a pointer or change the condition of a pointer, put the pointer in a section whose heading gives the condition. (blocking)" - none
5. "When a pointer is not a sentence, write the pointer as a sentence. (blocking)" - none
6. "When a pointer gives no condition to read its target, add the condition to the pointer, also when the heading gives the condition. (blocking)" - none
7. "When a pointer names its target without a path, write the path. (blocking)" - none

File size:
- skills/writing/agent-instructions/references/plain-language-rules.md: 10,915 bytes, 145 lines. Limit: none. The table in "When you examine the file size" in loading-rules.md gives no limit for a reference file of a Skill.

Pointer list:
- Line 3, "Plain-language rules": "The rules are not applicable to text for persons, for example `README.md`, `CHANGELOG.md`, and commit messages." - Not a pointer. The paths are examples.
- Line 11, "Before you use this file": "If `SKILL.md` of this skill is not in your context window, read it before you use this file." - Pointer. The sentence and the heading give the condition.
- Line 11, "Before you use this file": "`SKILL.md` defines the terms, the tiers, and the end-of-run report." - Not a pointer. It gives the cause of the previous pointer.
- Line 60, "When you put the text in sections and lists": "In reference files, `docs/agents/` files, and files that load in each session, obey the next rule." - Not a pointer. The path gives a file type.
- Line 68, "When you put the text in sections and lists": "When you add an entry to the glossary or `MEMORY.md`, write the entry in the format of the other entries of the file." - Not a pointer. The path gives the file that the rule is for.
- Line 71, "When you put the text in sections and lists": "The rule for the entries of the glossary and `MEMORY.md` replaces the heading rules of this section for these files." - Not a pointer.
- Line 115, "When you select the words and the tone": "When you select a word or write a sentence, obey the rules in `ste-rules.md`." - Pointer. The sentence and the heading give the condition.
- Line 142, "When you test the text": "When you do the self-check or the reader test, read `review.md`." - Pointer. The sentence and the heading give the condition.

Pointers that name no file: none.

Text to move: none. The move rules in loading-rules.md are for a SKILL.md and for entry-file text, and this file is a reference file.

Moved text: none.

Findings:

- Rule: "When a step or a procedure has a condition, write the condition before the action. (blocking)"
- Text: "Examine only the rules that you add or change for these cases."
- Problem: In skills/writing/agent-instructions/references/plain-language-rules.md line 49, the condition "for these cases" comes after the action, and the agent can also read it as a part of "add or change".
- Correction: "When you use the 2 rules about a short cause, examine only the rules that you add or change."

- Rule: "When a file and its pointer target give different facts or instructions for the same case, change the text so that the 2 files agree. (advisory)"
- Text: "This rule is also applicable when you write the word in lowercase letters, and in the definition of that term."
- Problem: Line 117 forbids a different meaning for a glossary word also in lowercase, but the pointer target ste-rules.md (line 75) permits the base-list term "rule" in lowercase with its base-list meaning when the glossary has "Rule", and this file uses "rule" in lowercase with that meaning.
- Correction: "This rule is also applicable when you write the word in lowercase letters, and in the definition of that term. Exception: you can write the base-list term \"rule\" in lowercase, as `ste-rules.md` tells you."

- Rule: "When text gives a fact that the code, the Git history, or a pointer target also gives, remove the text. (advisory)"
- Text: "After the self-check, new reader subagents examine the text in the reader test."
- Problem: Line 144 gives the same fact as the pointer target SKILL.md line 35, which defines the reader test as a dry run by new reader subagents after the self-check.
- Correction: Remove the sentence.

- Rule: "When text gives a fact that the code, the Git history, or a pointer target also gives, remove the text. (advisory)"
- Text: "When the user tells you that an agent did not obey an instruction, make one typical task of the reader test from that problem."
- Problem: Line 145 gives the same instruction as the pointer target review.md line 215 ("If the user told you that an agent did not obey an instruction, make one task from that problem."), and the pointer on line 142 already sends the agent to review.md for the reader test.
- Correction: "After agents use the file, the edit job examines the text again."

- Rule: "When a sentence speaks to a person and not to the agent, remove the sentence. (advisory)"
- Text: "These principles agree with the plain-language definition of the International Plain Language Federation: https://www.iplfederation.org/plain-language-definitions/."
- Problem: Line 7 gives background about the source for a person who examines the file, and the sentence changes no action of the agent.
- Correction: Remove the sentence.

- Rule: "When the agent must make a decision to obey a rule, add one short cause to the rule. (advisory)"
- Text: "When you add a section for a rule, put the new section after the last section of the file."
- Problem: Line 75 tells the agent to put a new section at the end and not at the place of its subject, but it gives no cause, so the agent can decide that a different place is better.
- Correction: "When you add a section for a rule, put the new section after the last section of the file, because then the other sections stay in their places."

- Rule: "When a rule changes the usual work of an agent, add one short cause to the rule. (advisory)"
- Text: "When a pointer gives no condition to read its target, add the condition to the pointer, also when the heading gives the condition. (blocking)"
- Problem: Line 100 tells the agent to write the condition again in a pointer under a condition heading, which line 76 tells the agent not to do for other rules, but line 100 gives no cause.
- Correction: "When a pointer gives no condition to read its target, add the condition to the pointer, also when the heading gives the condition, because an agent can find the pointer without its heading. (blocking)"
