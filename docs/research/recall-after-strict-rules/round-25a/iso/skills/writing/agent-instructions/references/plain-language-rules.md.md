Blocking checklist:
1. "When a step needs the result of a later step, put the later step first. (blocking)" - none
2. "When a step or a procedure has a condition, write the condition before the action. (blocking)" - none
3. "When a rule has no heading that gives its condition, put the rule in a section whose heading gives the condition. (blocking)" - none
4. "When you add a pointer or change the condition of a pointer, put the pointer in a section whose heading gives the condition. (blocking)" - none
5. "When a pointer is not a sentence, write the pointer as a sentence. (blocking)" - none
6. "When a pointer gives no condition to read its target, add the condition to the pointer, also when the heading gives the condition. (blocking)" - none
7. "When a pointer names its target without a path, write the path. (blocking)" - none

File size:
- skills/writing/agent-instructions/references/plain-language-rules.md: 10,915 bytes, 145 lines. Limit: none. loading-rules.md "When you examine the file size" gives no limit for a reference file of a Skill.

Pointer list (skills/writing/agent-instructions/references/plain-language-rules.md):
- Line 3, heading "Plain-language rules": "The rules are not applicable to text for persons, for example `README.md`, `CHANGELOG.md`, and commit messages." - not a pointer. The sentence gives examples of files and does not tell the agent to read them.
- Line 11, heading "Before you use this file": "If `SKILL.md` of this skill is not in your context window, read it before you use this file." - pointer. The heading and the sentence give the condition.
- Line 11, heading "Before you use this file": "`SKILL.md` defines the terms, the tiers, and the end-of-run report." - not a pointer. The sentence gives the content of the target of the previous pointer.
- Line 60, heading "When you put the text in sections and lists": "In reference files, `docs/agents/` files, and files that load in each session, obey the next rule." - not a pointer. The sentence gives the files for the next rule.
- Line 68, heading "When you put the text in sections and lists": "When you add an entry to the glossary or `MEMORY.md`, write the entry in the format of the other entries of the file." - not a pointer. The sentence names the file to change.
- Line 71, heading "When you put the text in sections and lists": "The rule for the entries of the glossary and `MEMORY.md` replaces the heading rules of this section for these files." - not a pointer.
- Line 115, heading "When you select the words and the tone": "When you select a word or write a sentence, obey the rules in `ste-rules.md`." - pointer. The heading and the sentence give the condition.
- Line 142, heading "When you test the text": "When you do the self-check or the reader test, read `review.md`." - pointer. The heading and the sentence give the condition.

Pointers that name no file: none.

Text to move: none. The file is a reference file, and the rules in loading-rules.md that tell you to move text are for a SKILL.md file and entry-file text.

Moved text: none.

- Rule: "When a rule is applicable only to some tasks of its file, start the rule with the condition of these tasks. (advisory)"
- Text: "Examine only the rules that you add or change for these cases."
- Problem: In skills/writing/agent-instructions/references/plain-language-rules.md line 49, the condition "for these cases" is at the end of the rule, and the rule does not start with its condition.
- Correction: "For the 2 rules about a cause, examine only the rules that you add or change."

- Rule: "When text gives a fact that the code, the Git history, or a pointer target also gives, remove the text. (advisory)"
- Text: "During the write job or the edit job, the self-check examines the text."
- Problem: In skills/writing/agent-instructions/references/plain-language-rules.md line 143, the sentence gives a fact that the pointer target SKILL.md also gives in step 8 of "Steps of the write job and the edit job" (line 103).
- Correction: Remove the sentence. Keep the pointer "When you do the self-check or the reader test, read `review.md`." on line 142.

- Rule: "When text gives a fact that the code, the Git history, or a pointer target also gives, remove the text. (advisory)"
- Text: "After the self-check, new reader subagents examine the text in the reader test."
- Problem: In skills/writing/agent-instructions/references/plain-language-rules.md line 144, the sentence gives a fact that the pointer target review.md also gives in "After the self-check: the reader test" (line 208) and that SKILL.md gives on line 35.
- Correction: Remove the sentence. Keep the pointer "When you do the self-check or the reader test, read `review.md`." on line 142.

- Rule: "When text gives a fact that the code, the Git history, or a pointer target also gives, remove the text. (advisory)"
- Text: "When the user tells you that an agent did not obey an instruction, make one typical task of the reader test from that problem."
- Problem: In skills/writing/agent-instructions/references/plain-language-rules.md line 145, the sentence gives the instruction that the pointer target review.md also gives on line 215: "If the user told you that an agent did not obey an instruction, make one task from that problem."
- Correction: Remove the sentence. Keep "After agents use the file, the edit job examines the text again." on line 145.
