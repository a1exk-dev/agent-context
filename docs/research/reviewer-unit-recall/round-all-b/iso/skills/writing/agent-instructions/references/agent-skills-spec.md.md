Blocking checklist:
1. "When a step needs the result of a later step, put the later step first. (blocking)" - none
2. "When a step or a procedure has a condition, write the condition before the action. (blocking)" - line 7: "Obey the rules of this file only for a Skill that you write or edit."
3. "When a rule has no heading that gives its condition, put the rule in a section whose heading gives the condition. (blocking)" - none
4. "When you add a pointer or change the condition of a pointer, put the pointer in a section whose heading gives the condition. (blocking)" - none
5. "When a pointer is not a sentence, write the pointer as a sentence. (blocking)" - none
6. "When a pointer gives no condition to read its target, add the condition to the pointer, also when the heading gives the condition. (blocking)" - none
7. "When a pointer names its target without a path, write the path. (blocking)" - none

File size:
- references/agent-skills-spec.md: 10,863 bytes, 119 lines. Limit: none. `references/loading-rules.md` gives no limit for a reference file.

Text to move: none. The only move rule in the rule files of this reviewer is for a file that loads in each session. This reference file does not load in each session.

Moved text: none. The Changes line gives no moved section.

Pointer conditions (pointer list, references/agent-skills-spec.md):
- Line 7: condition "If `SKILL.md` of this skill is not in your context window". Heading "Before you use this file" gives a condition. The second sentence on line 7 is not a pointer.
- Line 15: not a pointer. It tells the agent to write a file.
- Lines 43 to 56: not pointers. They name the file `agents/openai.yaml` that the agent writes.
- Line 97: not a pointer.
- Line 113: condition "Before you select the Skills folder of the project". Heading "When you select the Skills folder of the project" gives a condition. The sentence about the `.claude/` folder is not a pointer.
- Lines 117 to 119: table cells that give Skills folders. They are not pointers.

Pointers that name no file: none.

Findings:

- Rule: "When a step or a procedure has a condition, write the condition before the action. (blocking)"
- Text: "Obey the rules of this file only for a Skill that you write or edit."
- Problem: In references/agent-skills-spec.md line 7, the condition "only for a Skill that you write or edit" comes after the action "Obey the rules of this file".
- Correction: "When you write or edit a Skill, obey the rules of this file. Do not obey them for other files."
