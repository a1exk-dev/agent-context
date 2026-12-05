Blocking checklist:
1. "When a step needs the result of a later step, put the later step first. (blocking)" - none
2. "When a step or a procedure has a condition, write the condition before the action. (blocking)" - none
3. "When a rule has no heading that gives its condition, put the rule in a section whose heading gives the condition. (blocking)" - none
4. "When you add a pointer or change the condition of a pointer, put the pointer in a section whose heading gives the condition. (blocking)" - none
5. "When a pointer is not a sentence, write the pointer as a sentence. (blocking)" - none
6. "When a pointer gives no condition to read its target, add the condition to the pointer, also when the heading gives the condition. (blocking)" - none
7. "When a pointer names its target without a path, write the path. (blocking)" - none

File size:
- skills/writing/agent-instructions/references/agent-skills-spec.md: 10,863 bytes. Limit: none. The table in "When you examine the file size" in loading-rules.md gives no limit for a reference file.

Pointer conditions (pointer list of skills/writing/agent-instructions/references/agent-skills-spec.md):
- Line 7, heading "Before you use this file": "If `SKILL.md` of this skill is not in your context window, read it before you use this file." - pointer. The heading and the sentence give the condition.
- Line 7: "`SKILL.md` defines the terms, the tiers, and the end-of-run report." - not a pointer. It gives the cause of the pointer before it.
- Line 15, and lines 43, 44, 45, 47, 53, 56: these sentences name a file that the agent writes or edits (`SKILL.md`, `agents/openai.yaml`). They are not pointers.
- Line 97: "Tier 4: Write less than 500 lines in `SKILL.md`." - not a pointer.
- Line 113, heading "When you select the Skills folder of the project": "Before you select the Skills folder of the project, find the target platforms as `loading-rules.md` tells you." - pointer. The heading and the sentence give the condition. The file name without the `references/` folder is permitted, because the table in "When two sources do not agree" in SKILL.md tells the author to give the file name.
- Line 113: "A `.claude/` folder without a `skills/` folder is not a Skills folder." - not a pointer.
- Lines 117, 118, 119: the table cells give the Skills folders of the platforms. They are not pointers.

Pointers that name no file: none.

- Rule: "When a rule is applicable only to some tasks of its file, start the rule with the condition of these tasks. (advisory)"
- Text: "Tier 1: Give `compatibility` a maximum of 500 characters."
- Problem: In skills/writing/agent-instructions/references/agent-skills-spec.md line 19, the rule is applicable only when the author writes `compatibility`, which line 21 and line 22 permit only when the user tells the author to write it, but the rule does not start with that condition.
- Correction: "Tier 1: When you write `compatibility`, give it a maximum of 500 characters. When you write `metadata`, write each key and each value as text. (script check)"

- Rule: "When 2 parts of a file give different facts or instructions for the same case, change the text so that the 2 parts agree. (advisory)"
- Text: "Tier 1: If the user tells you to write a field that is not permitted, do not write it."
- Problem: In skills/writing/agent-instructions/references/agent-skills-spec.md, line 21 calls `disable-model-invocation` "not in the list of permitted fields", so line 23 tells the author not to write it when the user asks, but lines 18 and 21 tell the author to write `disable-model-invocation: true` in a Manual-only Skill.
- Correction: "Tier 1: If the user tells you to write a field that is not permitted, do not write it. This rule is not applicable to `disable-model-invocation: true` in a Manual-only Skill."

- Rule: "When the agent must make a decision to obey a rule, add one short cause to the rule. (advisory)"
- Text: "When a step has a high risk of an error, give it more limits."
- Problem: In skills/writing/agent-instructions/references/agent-skills-spec.md line 101, the author must decide which step has a high risk and how many limits to add, but the rule gives no cause.
- Correction: "When a step has a high risk of an error, give the step more limits, because each limit removes one incorrect method that a reader agent can select."

- Rule: "When items are rules in no sequence, write the items as bullets. (advisory)"
- Text: "Tier 1: When the target platforms include Claude Code and Codex, use the Skills folder of the project."
- Problem: In skills/writing/agent-instructions/references/agent-skills-spec.md line 113, one paragraph gives 4 rules and 2 definitions (find the target platforms, use the Skills folder, the definition of a Skills folder, the `.claude/` exception, ask the user, add a warning), so a reader agent can miss one of them.
- Correction: Keep the sentence "Before you select the Skills folder of the project, find the target platforms as `loading-rules.md` tells you." first. Then write each other rule as a bullet, for example "- Tier 1: When the target platforms include Claude Code and Codex, use the Skills folder of the project." and "- If the project has 2 or more of these folders, or none of these folders, ask the user one time which folder to use."
