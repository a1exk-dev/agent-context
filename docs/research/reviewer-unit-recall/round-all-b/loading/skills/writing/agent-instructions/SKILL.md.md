Blocking checklist:
1. "When the write job has Claude Code and Codex or OpenCode as target platforms, put the text for all target platforms in `AGENTS.md`. (blocking)" - none
2. "When `AGENTS.md` has the text for all target platforms, write in `CLAUDE.md` only the `@AGENTS.md` line and the lines for Claude Code alone. (blocking)" - none
3. "When the write job has one target platform, write only the entry file of that platform. (blocking)" - none
4. "When you move a section, keep its heading at the start of the moved section. (blocking)" - none
5. "When you move a section, write in its old place only a heading that gives the condition and the pointer. (blocking)" - none

File size:
- skills/writing/agent-instructions/SKILL.md: 18,002 bytes. Limit: a maximum of 20,000 bytes. 151 lines. Limit: less than 500 lines.

Findings:

- Rule: "When a section has a specified condition and 3 or more rules, move the section to a reference file. (advisory)"
- Text: "When you run the check script"
- Problem: In skills/writing/agent-instructions/SKILL.md, lines 113-147, the section has the condition heading "When you run the check script" and more than 3 rules (for example lines 123, 124, 128, and 137), and the section is not the numbered steps of the main task, a term, or a pointer.
- Correction: Move the section without a change to `references/check-script.md`. In its old place, keep only "## When you run the check script" and the pointer "When you run the check script, read `references/check-script.md`."

- Rule: "When a section has a specified condition and 3 or more rules, move the section to a reference file. (advisory)"
- Text: "When two sources do not agree"
- Problem: In skills/writing/agent-instructions/SKILL.md, lines 61-85, the section has the condition heading "When two sources do not agree", 3 or more rules (lines 63, 85, and the decisions in the table on lines 74-83), and 25 lines of decisions, and the section is not the numbered steps of the main task, a term, or a pointer.
- Correction: Move the section without a change to `references/source-conflicts.md`. In its old place, keep only "## When two sources do not agree" and the pointer "When two sources do not agree, read `references/source-conflicts.md`." Then change the pointers in `references/end-of-run-report.md` line 48 to the new file.

- Rule: "Tier 4: When the body changes a file or folder that the description does not name, add that name to the description. (advisory)"
- Text: "These files are SKILL.md files and their reference files, AGENTS.md, AGENTS.override.md, CLAUDE.md, CLAUDE.local.md, GLOSSARY.md, CONTEXT.md, MEMORY.md, and Rules."
- Problem: In skills/writing/agent-instructions/SKILL.md, line 22 makes `GLOSSARY-MAP.md` a list file that a job changes (steps 9 and 10 on lines 104-105), but the description on line 3 does not name `GLOSSARY-MAP.md`.
- Correction: These files are SKILL.md files and their reference files, AGENTS.md, AGENTS.override.md, CLAUDE.md, CLAUDE.local.md, GLOSSARY.md, GLOSSARY-MAP.md, CONTEXT.md, MEMORY.md, and Rules.

- Rule: "Tier 4: When the body changes a file or folder that the description does not name, add that name to the description. (advisory)"
- Text: "These files are SKILL.md files and their reference files, AGENTS.md, AGENTS.override.md, CLAUDE.md, CLAUDE.local.md, GLOSSARY.md, CONTEXT.md, MEMORY.md, and Rules."
- Problem: In skills/writing/agent-instructions/SKILL.md, line 80 tells the author to obey the rules for `agents/openai.yaml`, and `references/agent-skills-spec.md` lines 43-46 tell the author to write that file, but the description on line 3 does not name `agents/openai.yaml`.
- Correction: These files are SKILL.md files, their reference files, and their agents/openai.yaml files, AGENTS.md, AGENTS.override.md, CLAUDE.md, CLAUDE.local.md, GLOSSARY.md, CONTEXT.md, MEMORY.md, and Rules.
