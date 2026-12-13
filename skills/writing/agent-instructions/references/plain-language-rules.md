# Plain-language rules

These rules are tier 3. The rules are applicable only to Agent instructions. The rules are not applicable to text for persons, for example `README.md`, `CHANGELOG.md`, and commit messages.

The rules come from ISO 24495-1:2023, *Plain language — Part 1: Governing principles and guidelines*. The ISO page for the standard is https://www.iso.org/standard/78907.html.

The rules are in four groups. Each group agrees with one of the four principles of the standard. These principles agree with the plain-language definition of the International Plain Language Federation: https://www.iplfederation.org/plain-language-definitions/. All four principles are applicable to an agent reader. The ISO rules that tell you to add images are not applicable.

## Before you use this file

If `SKILL.md` of this skill is not in your context window, read it before you use this file. `SKILL.md` defines the terms, the tiers, and the end-of-run report.

## When you select the text

- The agent that loads the file is the only reader.
- When a sentence speaks to a person and not to the agent, remove the sentence. (advisory)
  - Pass: `Run the check before each commit.`
  - Fail: `Welcome, new team members!`
- When an Agent instruction does not tell when it is applicable, add a sentence or a heading that tells when it is applicable. (advisory)
  - Pass: `Read this file before you open a pull request.`
  - Fail: `This file is about pull requests.`
- When the description of a Skill does not tell when the Skill is applicable, add the condition to the description. (advisory)
  - Pass: `description: Formats SQL files. Use when the Operator asks to format SQL.`
  - Fail: `description: Formats SQL files.`
- When a rule is applicable only to some tasks of its file, start the rule with the condition of these tasks. (advisory)
  - Pass: `Before a commit, run the check.`
  - Fail: `Run the check.`
- When a condition is also applicable to tasks that the rule is not for, write a narrower condition. (advisory)
  - Pass: `Before a commit, run the check.`
  - Fail: `When you change the project, run the check.`
- When a file loads in each session, move each procedure that only some tasks need to a file that loads only for these tasks. (advisory)
  - Pass: `Before a deploy, read docs/deploy.md.`
  - Fail: `To deploy: 1. Build. 2. Tag. 3. Push the tag.`
- Keep the text that the agent cannot find without help. Examples are project facts, decisions, special instructions of the Operator, and corrections of incorrect agent work.
- In the edit job, remove text only in the changed part. When the Operator tells you that an agent did not obey an instruction, do not remove that instruction. The Operator wants agents to obey that instruction. You can correct the text of that instruction. You can also move that instruction.
- When an instruction tells the agent to do an action that the agent does without the instruction, remove the instruction. (advisory)
  - Pass: `Run the check in the container.`
  - Fail: `Read the file before you edit it.`
- When text gives a fact that the code, the Git history, or a pointer target also gives, remove the text. (advisory)
  - Pass: `Use port 8080, because the firewall blocks the other ports.`
  - Fail: `The function parseArgs is in src/cli.ts.`
- Do not copy a sentence of 6 or more words from a pointer target. (script check)
- When a rule changes the usual work of an agent, add one short cause to the rule. (advisory)
  - Pass: `Do not run git in a unit test, because the check container has no Git.`
  - Fail: `Do not run git in a unit test.`
- When the agent must make a decision to obey a rule, add one short cause to the rule. (advisory)
  - Pass: `Keep each commit small, because the Operator reviews each commit.`
  - Fail: `Keep each commit small.`
- Examine only the rules that you add or change for these cases.
- A file gives the cause when it tells why the rule is necessary. A command or a setting in a file does not give the cause. If no file gives the cause and the Operator does not give it, add a warning. Do not speak to the Operator about the cause.

## When you put the text in sections and lists

- When a step needs the result of a later step, put the later step first. (blocking)
  - Pass: `1. Build the app. 2. Start the app.`
  - Fail: `1. Start the app. 2. Build the app.`
- When a step or a procedure has a condition, write the condition before the action. (blocking)
  - Pass: `If the build fails, stop.`
  - Fail: `Stop if the build fails.`
- In reference files, `docs/agents/` files, and files that load in each session, obey the next rule.
- When a rule has no heading that gives its condition, put the rule in a section whose heading gives the condition. (blocking)
  - Pass: `## Before a commit`
  - Fail: `## Commits`
- When you add a pointer or change the condition of a pointer, put the pointer in a section whose heading gives the condition. (blocking)
  - Pass: `## Before a release`
  - Fail: `## Documents`
- A topic heading, for example "Branches", gives no condition.
- When you add an entry to the glossary or `MEMORY.md`, write the entry in the format of the other entries of the file. (advisory)
  - Pass: `Applies when: an agent edits the check job.`
  - Fail: `Context: an agent edits the check job.`
- The rule for the entries of the glossary and `MEMORY.md` replaces the heading rules of this section for these files.
- When you add a heading for a rule, use the level of the other condition headings. If the file has no other condition heading, use level 2. (advisory)
  - Pass: `## Before a commit` in a file with `## Before a push`
  - Fail: `### Before a commit` in a file with `## Before a push`
- When you add a section for a rule, put the new section after the last section of the file. Put a new rule in a section after the last rule of that section. Do not change the headings of the other rules.
- When a rule gives only the condition of its section heading again, remove that condition from the rule. A pointer is different, because it gives its condition. (advisory)
  - Pass: `When the check fails, stop.` under `## Before a commit`
  - Fail: `Before a commit, run the check.` under `## Before a commit`
- No section template is necessary.
- When items are steps in a sequence, write the items as a numbered list. (advisory)
  - Pass: `1. Build. 2. Test.`
  - Fail: `- Build. - Test.`
- When items are rules in no sequence, write the items as bullets. (advisory)
  - Pass: `- Use tabs. - Use UTF-8.`
  - Fail: `1. Use tabs. 2. Use UTF-8.`
- When text compares items or gives reference data, write the text as a table. (advisory)
  - Pass: `| Tool | Limit |`
  - Fail: `Codex permits 3 questions, and Claude Code permits 4 questions.`
- When a template or a command has more than one line, put it in a code block. (advisory)
  - Pass: `` ```sh `` on the line before the command
  - Fail: `Run git add . and then git commit.` with no code block
- You can put a command of one line, a path, or a path pattern in a code span.
- When a heading gives neither a condition nor the topic of its section, write a heading that gives one of these. (advisory)
  - Pass: `## Branches`
  - Fail: `## Part 2`
- Use no headings that are applicable to all subjects: "Notes", "Other", "Misc", and "General". (script check)
- When a pointer is not a sentence, write the pointer as a sentence. (blocking)
  - Pass: `Before a merge, read docs/merge.md.`
  - Fail: `Merge: docs/merge.md`
- When a pointer gives no condition to read its target, add the condition to the pointer, also when the heading gives the condition. (blocking)
  - Pass: `Before a release, read docs/release.md.`
  - Fail: `Read docs/release.md.`
- When a pointer names its target without a path, write the path. (blocking)
  - Pass: `Before a review, read references/review.md.`
  - Fail: `Before a review, read that file.`
- In each pointer, give the path of a file or a folder that exists. (script check)
- When a pointer gives a heading of its target in quotation marks, give a heading that the target has. (script check)
- When a pointer target points to a third file, put the pointer to the third file in the first file that the agent reads. Make no sequences of pointers. (advisory)
  - Pass: `SKILL.md: Read a.md. Read b.md.`
  - Fail: `SKILL.md: Read a.md.` and `a.md: Read b.md.`
- When the file does not load in each session, find a pointer to it in a different Agent instruction. If you find no pointer, add a warning.

## When you select the words and the tone

- When you select a word or write a sentence, obey the rules in `ste-rules.md`.
- When the project has a glossary, use each glossary term only with the meaning that the glossary gives.
- Do not give the word of a glossary term a meaning that is different from the glossary meaning. This rule is also applicable when you write the word in lowercase letters, and in the definition of that term.
- When 2 parts of a file give different facts or instructions for the same case, change the text so that the 2 parts agree. (advisory)
  - Pass: `Use port 8080.` on line 3 and `Use port 8080.` on line 40
  - Fail: `Use port 8080.` on line 3 and `Use port 9090.` on line 40
- When a file and its pointer target give different facts or instructions for the same case, change the text so that the 2 files agree. (advisory)
  - Pass: `Use port 8080.` in the file and in its pointer target
  - Fail: `Use port 8080.` in the file and `Use port 9090.` in its pointer target
- When the project has a glossary, make sure that the file agrees with the glossary.
- Use no images and no Mermaid diagrams. (script check)
- When a paragraph gives a structure, write the structure as a table or as a tree with indents in a code block. (advisory)
  - Pass: `| Folder | Content |`
  - Fail: `The skills folder has Category folders, and each Category folder has Skill folders.`
- Use a neutral and direct tone.
- When text tells the agent about a punishment or a reward, remove that text. (advisory)
  - Pass: `Run the check.`
  - Fail: `You get a reward when the check passes.`
- When text tells the agent good things about itself, for example that it is an expert, remove that text. (advisory)
  - Pass: `Review the diff.`
  - Fail: `You are an expert reviewer.`
- When a sentence about the work of the agent gives a fact that is not correct, remove the sentence. (advisory)
  - Pass: `You review the changed sections.`
  - Fail: `You have reviewed thousands of files.`

## When you test the text

- When you do the self-check or the reader test, read `review.md`.
- During the write job or the edit job, the self-check examines the text.
- After the self-check, new reader subagents examine the text in the reader test.
- After agents use the file, the edit job examines the text again. When the Operator tells you that an agent did not obey an instruction, make one typical task of the reader test from that problem.
