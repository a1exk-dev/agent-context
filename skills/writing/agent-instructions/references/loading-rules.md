# Loading rules

This file gives the loading rules, which are tier 1, and the steps that use them. The loading rules are applicable to each Agent instruction. They are not applicable to other files, for example `README.md` or `.claude/settings.json`.

## Before you use this file

If `SKILL.md` of this skill is not in your context window, read it before you use this file. `SKILL.md` defines the terms, the tiers, and the end-of-run report.

## When you find the target platforms

When you find the target platforms, examine the project files for these signals:

| Signal | Target platforms |
|---|---|
| `CLAUDE.md` or `.claude/` | Claude Code |
| `AGENTS.md` or `.agents/` | Codex and OpenCode |
| `.opencode/` or `opencode.json` | OpenCode |

A folder is a signal also when it contains only `.gitkeep`. A request that gives one target platform agrees with the signals when the signals include that platform.

If you find no signal, or a signal does not agree with the request, speak to the Operator one time. Get the names of the target platforms from the Operator. The project selects its target platforms. Do not add a platform that is not a target platform of the project.

## When you select a feature

Write only features that Codex, OpenCode, and Claude Code all read. This rule is also applicable when Claude Code is the only target platform, because the project can add a target platform later.

- Do not write `.claude/rules/`, frontmatter that only Claude Code reads, or `AGENTS.override.md`. (script check)
- When you write a Manual-only Skill, read "When you write the folder and the frontmatter" in `agent-skills-spec.md`. That section gives the exception for `disable-model-invocation`.
- Write no `@path` line, but you can write the `@AGENTS.md` line in `CLAUDE.md`. (script check)

When the Operator tells you clearly to write a feature that only one platform reads, write it. This rule is also applicable to the items in the list above, but not to the frontmatter of a Skill. For the frontmatter of a Skill, obey "When you write the folder and the frontmatter" in `agent-skills-spec.md`. For an `@path` line, put the line in `CLAUDE.md` after the `@AGENTS.md` line. Then add a warning. The warning gives the platforms that do not read the feature and the alternative that all three platforms read. For an `@path` line in `CLAUDE.md`, the alternative is a pointer in `AGENTS.md`. If `AGENTS.md` has a pointer to the same file, the alternative is a change to the condition of that pointer. When the Operator wants the file in each session, use the condition "At the start of each session". When two rules give a warning for the same feature, write one warning.

## When you write or edit an entry file

- When the write job has Claude Code and Codex or OpenCode as target platforms, put the text for all target platforms in `AGENTS.md`. (blocking)
  - Pass: `AGENTS.md: "Run the check before each commit."`
  - Fail: `CLAUDE.md: "Run the check before each commit."`
- When `AGENTS.md` has the text for all target platforms, write in `CLAUDE.md` only the `@AGENTS.md` line and the lines for Claude Code alone. (blocking)
  - Pass: `CLAUDE.md: "@AGENTS.md"`
  - Fail: `CLAUDE.md: "@AGENTS.md" and "Run the check before each commit."`
- When the write job has one target platform, write only the entry file of that platform. (blocking)
  - Pass: `Codex only: AGENTS.md`
  - Fail: `Codex only: AGENTS.md and CLAUDE.md`
- If the entry-file layout gives no copy of the text to a target platform, add a warning.
- Put Rule text in `AGENTS.md` or `CLAUDE.md`. Do not put it in `.claude/rules/`. (script check)

## When you examine the file size

| File | Limit |
|---|---|
| Entry files | The entry files from the project root to the file have a total file size of less than 32 KiB. This total is the Codex limit. A file that an `@path` line loads is not in this total, except when it is an entry file. Each entry file has less than 200 lines. These limits are applicable to all target platforms. (script check) |
| Skills | `SKILL.md` has a maximum of 20,000 bytes. Measure the bytes with the command after this table. 20,000 bytes are approximately 5,000 tokens. When Claude Code makes the context window smaller, it keeps only the first 5,000 tokens of a Skill. (script check) |
| The glossary, `MEMORY.md`, and `docs/agents/` files | No limit |

```sh
wc -c SKILL.md
```

In the write job, use "When the write job makes a SKILL.md or entry-file text" for a file size that is more than the limit. In the edit job, use "When the edit job changes a SKILL.md or an entry file".

## When the write job makes a SKILL.md or entry-file text

Move text to reference files from a new `SKILL.md` and from new entry-file text. The agent reads a reference file only when a task makes it necessary. Before you write, plan the file layout. Before the self-check, write the reference files and their pointers. The file-size rules after the numbered list are tier 1. The other rules in this section that tell you to move text are tier 4. Do not move text from a Rule. If a new Rule makes the entry files more than a limit in "When you examine the file size", add a warning.

1. Except for the text that item 2 gives, move this text to a reference file:
   - When the text is a template, a prompt in a code block, or a full-task example, move the text to a reference file. (advisory)
     - Pass: `SKILL.md: "Use the template in references/pr-template.md."`
     - Fail: `SKILL.md: a 6-line pull request template in a code block`
   - Move this text also when the text is short.
   - When a text of decisions or background has more than 10 lines, move the text to a reference file. (advisory)
     - Pass: `SKILL.md: 4 lines of background`
     - Fail: `SKILL.md: 12 lines of background`
   - When a section has a specified condition and 3 or more rules, move the section to a reference file. (advisory)
     - Pass: `SKILL.md: "## Before a release" and a pointer to references/release.md`
     - Fail: `SKILL.md: "## Before a release" and 3 rules`
   - Move such a section also when the condition can occur at each step. The agent then reads its rules only when the condition occurs.
   - A section has a specified condition when its heading or a sentence at its start gives the condition. Examples are the heading "Before a release" and the sentence "Obey the rules in this section only when the Operator asks for a deploy."
   - Count each instruction as one rule, also when one sentence or one list item gives 2 or more instructions. The number of rules does not change when you write them in fewer sentences. For example, "stop, keep the branch, and tell the Operator" gives 3 rules.
2. Keep this text in its file, also when item 1 tells you to move it. The agent uses the steps, the terms, and the pointers in each task. A pointer to a section with only 1 or 2 rules makes the file almost no shorter. Move this text only when a file-size rule in this file or the Operator tells you to move it. This text is:
   - When the text is the numbered steps of the main task of a Skill, keep the text in its file. (advisory)
     - Pass: `SKILL.md: "## Steps of the write job" and steps 1 to 12`
     - Fail: `SKILL.md: "## Steps" and only a pointer to references/steps.md`
   - Keep these steps also under a heading that gives a condition.
   - When the text is a term or a pointer, keep the text in its file. (advisory)
     - Pass: `SKILL.md: "## Terms in this skill" and the terms`
     - Fail: `SKILL.md: a pointer to references/terms.md in place of the terms`
   - When a section has only 1 or 2 rules, keep the section in its file. (advisory)
     - Pass: `SKILL.md: "## Before a release" and 2 rules`
     - Fail: `SKILL.md: "## Before a release" and a pointer to a file with 2 rules`
3. Make one reference file for each condition that tells the agent to read a file:
   - When you move texts with the same condition, put them in one reference file. (advisory)
     - Pass: `release steps and release checks in references/release.md`
     - Fail: `release steps in references/release.md, release checks in references/release-checks.md`
   - When you move texts with different conditions, put them in different reference files. (advisory)
     - Pass: `release text in references/release.md, deploy text in references/deploy.md`
     - Fail: `release text and deploy text in references/notes.md`
   - When the project has a reference file for the condition, add the text to that file. (advisory)
     - Pass: `a new release check in references/release.md`
     - Fail: `a new file references/release-2.md next to references/release.md`
4. Put each reference file one level below its folder:
   - When you make a reference file of a Skill, put the file in `<skill>/references/<name>.md`. (advisory)
     - Pass: `new file: my-skill/references/release.md`
     - Fail: `new file: my-skill/docs/release.md`
   - When you make a reference file of an entry file, put the file in `docs/agents/<name>.md`. (advisory)
     - Pass: `new file: docs/agents/release.md`
     - Fail: `new file: release-notes.md in the project root`
   - If the project keeps these files in a different folder, use that folder.
5. When you name a reference file, write lowercase words with hyphens that give the subject of the file. (advisory)
   - Pass: `new file: references/release-steps.md`
   - Fail: `new file: references/Notes_1.md`
6. When you make a reference file, write one pointer to the file that gives the condition to read the file. (advisory)
   - Pass: `When you make a release, read references/release.md.`
   - Fail: `See references/release.md.`
   - Write the pointer as "When you put the text in sections and lists" in `plain-language-rules.md` tells you.
   - Name the reference file only in this pointer, one time in the file.

After you move the text, examine the file size:

- When the file is more than a limit in "When you examine the file size" and has a section with a specified condition, move that section to a reference file. (advisory)
  - Pass: `SKILL.md: 18,000 bytes after the move`
  - Fail: `SKILL.md: 23,000 bytes and the section "## Before a release"`
- Move the largest section first. When the file is not more than each limit, stop.
- If the file is still more than a limit, add a warning.

## When the edit job changes a SKILL.md or an entry file

Do not move text from a Rule. Items 2 and 3 in this section are tier 1. The other items that tell you to move text are tier 4.

1. When you use the numbered list of "When the write job makes a SKILL.md or entry-file text" in the edit job, use the list only on the changed part. (advisory)
   - Pass: `moved: the new section "## Before a deploy"`
   - Fail: `moved: the unchanged section "## Before a release"`
   - When you add a line to a section, the other lines of that section stay in their place. These lines are in an unchanged part. Text that you add to a reference file that the project has is in the changed part.
2. After you do item 1 of this section, examine the file size. If the file is more than a limit in "When you examine the file size", move sections from the unchanged parts:
   - When you move a section because of the file size, move only a section that has a specified condition. (advisory)
     - Pass: `moved: "## Before a release"`
     - Fail: `moved: "## Notes"`
   - When you move a section because of the file size, move the sections under its heading with it. (advisory)
     - Pass: `moved: "## Release" and "### Release checks"`
     - Fail: `moved: "## Release", but "### Release checks" stays`
   - When 2 or more sections can move, move the largest section first. (advisory)
     - Pass: `moved: the 3,000-byte section`
     - Fail: `moved: a 900-byte section, but a 3,000-byte section stays`
   - When the file is not more than each limit, move no more sections. (advisory)
     - Pass: `the moves stop at 19,500 bytes`
     - Fail: `a second move after the file has 19,500 bytes`
   - Select the reference file and its name as "When the write job makes a SKILL.md or entry-file text" tells you.
   - When you move a section, keep its heading at the start of the moved section. (blocking)
     - Pass: `references/release.md starts with "## Before a release"`
     - Fail: `references/release.md starts with the first rule`
   - When you move a section, write in its old place only a heading that gives the condition and the pointer. (blocking)
     - Pass: `"## Before a release" and "Before a release, read references/release.md."`
     - Fail: `the same heading and pointer, and "Run the tests first."`
   - Write the pointer as "When you put the text in sections and lists" in `plain-language-rules.md` tells you. Write no other text in the old place, also when a finding is about the moved section.
   - When you move a section, copy its text without a change. (advisory)
     - Pass: `references/release.md: the old text of the section`
     - Fail: `references/release.md: the old text with 1 corrected sentence`
   - The new pointer of a moved section is in the changed part. The text of a moved section is not in the changed part.
   - Put each finding about the text of a moved section in a warning.
3. If the file is still more than a limit, add a warning.

## When you recommend text to move

This recommendation is applicable only to the unchanged parts in the edit job. It is applicable to entry files and Skills, also when the file size is less than the limit.

1. Find each section of an unchanged part that contains text that the numbered list in "When the write job makes a SKILL.md or entry-file text" tells you to move. Each section that you find is an extraction candidate: the whole section, not only the text to move. A section that contains only a pointer is not an extraction candidate. A section with only 1 or 2 rules is also not an extraction candidate. A section that you moved because of the file size is not an extraction candidate.
2. For each section, recommend a reference file and a pointer that gives the condition.
3. Write each extraction candidate in the Extraction candidates part of the report.
4. Move an extraction candidate only after the Operator gives approval.

## When the file is the glossary, MEMORY.md, or a Rule

- When you add an entry to the glossary or `MEMORY.md`, copy the format of the entries in the file. (advisory)
  - Pass: `**Release**: ...` in a glossary with bold terms
  - Fail: `- Release - ...` in a glossary with bold terms
- This skill has no template for the glossary or `MEMORY.md`. When the project has no glossary, give each term and its definition, as `technical-terms.md` tells you.
- This skill has no template for Rules. Edit a Rule as you edit other Agent instructions.
- Do not write a Rule that tells the agent to run a script. A project copies only the text of a Rule, not the files of a script. This rule is also applicable when the Operator tells you clearly to write that line. Add a warning that gives the line and this cause.
- The STE rules and the plain-language rules are also applicable to these files. For a Rule, use the file-size limit and the extraction recommendation of the entry file that contains its text. The Agent Skills specification is not applicable to a Rule.
