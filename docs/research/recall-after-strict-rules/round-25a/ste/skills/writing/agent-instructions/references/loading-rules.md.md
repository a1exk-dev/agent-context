Blocking checklist:
1. "When you select a term for an item, select a term that names no other item in the file (rule 1.11). (blocking)" - line 115: "Name the reference file only in this pointer, one time in the file."
2. "When you name an item again, use the term that you used the first time (rule 6.2). (blocking)" - none
3. "When a sentence without a word has 2 meanings, write that word (rule 4.2). (blocking)" - line 35: "When the write job has Claude Code and Codex or OpenCode as target platforms, put the text for all target platforms in `AGENTS.md`."; line 150: "When you move a section, write in its old place only a heading that gives the condition and the pointer."
4. "When "with" can have two meanings in a sentence, write a different sentence (GR-2). (blocking)" - none
5. "When a pronoun, for example "it", "they", or "this", can refer to 2 or more items, write the noun in place of the pronoun (GR-3 and GR-4). (blocking)" - none
6. "When a sentence tells the reader to do an action, write the sentence in the imperative (rule 5.3). (blocking)" - line 31: "The warning gives the platforms that do not read the feature and the alternative that all three platforms read."
7. "When you write "must", write it only in a condition or in a safety instruction (rule 5.3). (blocking)" - none
8. "When a sentence gives 2 instructions that do not occur at the same time, write 2 sentences (rule 5.2). (blocking)" - none
9. "When a note gives an instruction, a requirement, or a limit, move that text into a step or a rule (rule 5.5). (blocking)" - none
10. "When a note gives information that prevents damage, move that information into a CAUTION. (blocking)" - none
11. "When a step makes a visible change that you can undo, start the step with a condition, also when the heading gives a condition. (blocking)" - none
12. "When a step has a risk, put a safety instruction directly before the step, as a different list item (rule 7.1). (blocking)" - none
13. "When a task or a project file makes approval necessary for a step, start the step with that condition, also after a CAUTION. (blocking)" - none

File sizes:
- skills/writing/agent-instructions/references/loading-rules.md: 14,818 bytes. Limit: none. "When you examine the file size" gives limits only for entry files and `SKILL.md`, and this file is a reference file.

Texts to move: none. The file is a reference file, and "When you recommend text to move" is applicable only to entry files and Skills.
Moved texts: none.

Findings:

- Rule: 1.11 "When you select a term for an item, select a term that names no other item in the file (rule 1.11). (blocking)"
- Text: "Name the reference file only in this pointer, one time in the file."
- Problem: In skills/writing/agent-instructions/references/loading-rules.md, line 111 uses "the file" for the reference file ("write one pointer to the file that gives the condition to read the file"), but line 115 uses "the file" for the file that contains the pointer, so an agent can read line 115 as "name the reference file one time in the reference file".
- Correction: "Name the reference file only in this pointer, one time in the file that contains the pointer."

- Rule: 4.2 "When a sentence without a word has 2 meanings, write that word (rule 4.2). (blocking)"
- Text: "When the write job has Claude Code and Codex or OpenCode as target platforms, put the text for all target platforms in `AGENTS.md`."
- Problem: In skills/writing/agent-instructions/references/loading-rules.md, line 35, "Claude Code and Codex or OpenCode" can mean "Claude Code, and also Codex or OpenCode" or "Claude Code and Codex, or OpenCode alone", and the second meaning does not include the case Claude Code and OpenCode.
- Correction: "When the write job has Claude Code and also Codex, OpenCode, or both as target platforms, put the text for all target platforms in `AGENTS.md`."

- Rule: 4.2 "When a sentence without a word has 2 meanings, write that word (rule 4.2). (blocking)"
- Text: "When you move a section, write in its old place only a heading that gives the condition and the pointer."
- Problem: In skills/writing/agent-instructions/references/loading-rules.md, line 150, "a heading that gives the condition and the pointer" can mean one heading that gives the condition and the pointer, or a heading and also a pointer sentence, and only the Pass example on line 151 shows the second meaning.
- Correction: "When you move a section, write only 2 items in its old place: a heading that gives the condition, and the pointer."

- Rule: 5.3 "When a sentence tells the reader to do an action, write the sentence in the imperative (rule 5.3). (blocking)"
- Text: "The warning gives the platforms that do not read the feature and the alternative that all three platforms read."
- Problem: In skills/writing/agent-instructions/references/loading-rules.md, line 31, the sentence tells the agent what to write in the warning, but it is a statement, not an imperative.
- Correction: "In the warning, give the platforms that do not read the feature and the alternative that all three platforms read."

- Rule: 1.8 "When you write a technical noun, use a noun from the glossary or from the base list in `technical-terms.md` (rule 1.8). (advisory)"
- Text: "For a Rule, use the file-size limit and the extraction recommendation of the entry file that contains its text."
- Problem: In skills/writing/agent-instructions/references/loading-rules.md, line 177, "extraction recommendation" is a technical noun that is not in the glossary, in the base list, or in "Terms in this skill" in SKILL.md, which gives only "extraction candidate".
- Correction: "For a Rule, use the file-size limit of the entry file that contains its text. Also find the extraction candidates of that entry file."
