Blocking checklist:
1. "When a step needs the result of a later step, put the later step first. (blocking)" - none
2. "When a step or a procedure has a condition, write the condition before the action. (blocking)" - none
3. "When a rule has no heading that gives its condition, put the rule in a section whose heading gives the condition. (blocking)" - none
4. "When you add a pointer or change the condition of a pointer, put the pointer in a section whose heading gives the condition. (blocking)" - none
5. "When a pointer is not a sentence, write the pointer as a sentence. (blocking)" - none
6. "When a pointer gives no condition to read its target, add the condition to the pointer, also when the heading gives the condition. (blocking)" - none
7. "When a pointer names its target without a path, write the path. (blocking)" - none

File size:
- skills/writing/agent-instructions/references/agent-skills-spec.md: 10,863 bytes, 119 lines. Limit: none. loading-rules.md and agent-skills-spec.md give no file-size limit for a reference file.

Pointer list (pointers in this file):
- Line 7, heading "Before you use this file": "If `SKILL.md` of this skill is not in your context window, read it before you use this file." - The sentence and the heading give the condition.
- Line 113, heading "When you select the Skills folder of the project": "Before you select the Skills folder of the project, find the target platforms as `loading-rules.md` tells you." - The sentence and the heading give the condition. SKILL.md line 79 permits the file name without the folder.
- Lines 7, 15, 43, 44, 45, 47, 53, 56, 97, 113, 117, 118, and 119: these sentences name a file or a folder, but they do not tell the agent to read a file. They are not pointers.

Pointers that name no file: none.

Text to move: none. The file is a reference file, and the Changes line gives no moved section.

Findings:

- Rule: "When a file and its pointer target give different facts or instructions for the same case, change the text so that the 2 files agree. (advisory)"
- Text: "Tier 1: If the user tells you to write a field that is not permitted, do not write it."
- Problem: Line 23 of agent-skills-spec.md tells the agent not to write a frontmatter field that is not permitted when the user tells it to, but lines 27 and 31 of loading-rules.md (the pointer target on line 113) tell the agent to write frontmatter that only Claude Code reads when the user tells it clearly to write it.
- Correction: "Tier 1: If the user tells you to write a field that is not permitted, do not write it. This rule replaces the rule in `loading-rules.md` for a feature that only one platform reads."

- Rule: "When 2 parts of a file give different facts or instructions for the same case, change the text so that the 2 parts agree. (advisory)"
- Text: "In each other Skill, write `allow_implicit_invocation: true`."
- Problem: Line 46 of agent-skills-spec.md tells the agent to write this value in each Skill that is not a Manual-only Skill, but line 44 tells the agent not to write `agents/openai.yaml` in the edit job for such a Skill that has no `agents/openai.yaml`.
- Correction: "In the `agents/openai.yaml` file of each other Skill, write `allow_implicit_invocation: true`."

- Rule: "When 2 parts of a file give different facts or instructions for the same case, change the text so that the 2 parts agree. (advisory)"
- Text: "Each rule starts with its tier."
- Problem: Line 3 of agent-skills-spec.md tells that each rule starts with its tier, but the rules on lines 28, 85, 101, and 105 start with no tier.
- Correction: Add the tier to each of these rules, for example "Tier 4: When a step has a high risk of an error, give it more limits." on line 101 and "Tier 4: Write no "Gotchas" section." on line 105.

- Rule: "When the agent must make a decision to obey a rule, add one short cause to the rule. (advisory)"
- Text: "When a step has a high risk of an error, give it more limits."
- Problem: Line 101 of agent-skills-spec.md makes the agent decide which step has a high risk and which limits to add, but gives no cause.
- Correction: "When a step has a high risk of an error, give it more limits, because each limit removes an incorrect way to do the step."

- Rule: "When a rule changes the usual work of an agent, add one short cause to the rule. (advisory)"
- Text: "Tier 4: When a step gives 2 or more methods for the same result, keep one method and remove the other methods."
- Problem: Line 98 of agent-skills-spec.md tells the agent to remove methods that a usual Skill text gives, but gives no cause.
- Correction: "Tier 4: When a step gives 2 or more methods for the same result, keep one method and remove the other methods, because each method that you add gives the reader a decision."

- Rule: "When items are rules in no sequence, write the items as bullets. (advisory)"
- Text: "Tier 4: Write each script so that it operates without input from a person while it runs."
- Problem: Line 109 of agent-skills-spec.md gives 4 rules for a script in one paragraph, not as bullets.
- Correction: "- Tier 4: Write each script so that it operates without input from a person while it runs." Then give "Give it `--help`.", "Give it clear error messages and structured output.", and "Use specified versions of the packages that it uses." as different bullets with "Tier 4:".

- Rule: "When items are steps in a sequence, write the items as a numbered list. (advisory)"
- Text: "Before you select the Skills folder of the project, find the target platforms as `loading-rules.md` tells you."
- Problem: Line 113 of agent-skills-spec.md gives a sequence of steps (find the target platforms, select the Skills folder, ask the user when the project has 2 or more folders or none, add a warning) in one paragraph between facts and definitions.
- Correction: "1. Find the target platforms as `loading-rules.md` tells you. 2. Tier 1: When the target platforms include Claude Code and Codex, use the Skills folder of the project. 3. If the project has 2 or more of these folders, or none of these folders, ask the user one time which folder to use. 4. For each Skill that you write for these target platforms, add a warning that gives the platform that does not load the Skill."

- Rule: "When text gives a fact that the code, the Git history, or a pointer target also gives, remove the text. (advisory)"
- Text: "The word rules are not applicable to a quoted user phrase. A quoted user phrase counts as 1 word."
- Problem: Line 78 of agent-skills-spec.md gives facts that the pointer target ste-rules.md also gives on line 13 (word rules are not applicable to user phrases in quotation marks) and line 122 (quoted text counts as 1 word).
- Correction: Remove line 78.
