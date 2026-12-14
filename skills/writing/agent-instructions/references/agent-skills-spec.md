# Rules for a Skill

These rules come from the Agent Skills specification at https://agentskills.io/specification. Each rule starts with its tier.

## Before you use this file

Obey the rules of this file only for a Skill that you write or edit. These rules are not applicable to other files with frontmatter, for example subagent definitions. If `SKILL.md` of this skill is not in your context window, read it before you use this file. `SKILL.md` defines the terms, the tiers, and the end-of-run report.

## When you write the folder and the frontmatter

Select the Skills folder of the project first, as the section "When you select the Skills folder of the project" tells you.

A Manual-only Skill is a Skill that an agent loads only when the Operator calls the Skill by name. OpenCode 2 is version 2 of OpenCode.

- Tier 1: Put a `SKILL.md` file in the folder of each Skill. Start the file with YAML frontmatter. Put the Markdown text after the frontmatter. (script check)
- Tier 1: Give `name` 1 to 64 characters: lowercase letters, digits, and hyphens. Put no hyphen at the start or at the end, and no `--`. Use the name of the folder of the Skill. If the Operator gives a name that does not obey this rule, correct the name. Give the change in the Summary part. (script check)
- Tier 1: Give `description` 1 to 1024 characters. (script check)
- Tier 1: Write frontmatter that the YAML parser reads with no errors. Put a value that contains `: ` in quotation marks. (script check)
- Tier 1: Write only `name` and `description` in the frontmatter. Only these two fields operate on Codex, OpenCode, and Claude Code. `skills-ref validate` also gives an error for each field that the Agent Skills specification does not give, for example `disable-model-invocation`. Exception: in a Manual-only Skill, also write `disable-model-invocation: true`, because Claude Code and OpenCode 2 read it. (script check)
- Tier 1: If the Operator tells you to write a field that the rule before does not permit, do not write it. Do not ask the Operator about the field. This rule is also applicable when the Operator tells you clearly to write the field. The rule before and this rule decide the fields of the frontmatter, and a request of the Operator does not change these fields. Then each Skill operates the same on Codex, OpenCode, and Claude Code. Add a warning that gives the field and the platforms that do not read it.
- Tier 4: When the value of `description` is not one line in double quotation marks, write the value as one line in double quotation marks. (advisory)
  - Pass: `description: "When you edit a CSV file, use this skill."`
  - Fail: `description: >` with the text on the next lines
- Some platforms and scripts read only the first line of a value.
- In a value in double quotation marks, write `\"` for each double quotation mark.

## When you write or edit a Skill: the agents/openai.yaml file

Codex reads the file `<name>/agents/openai.yaml`, where `<name>` is the folder of the Skill. Codex shows the values of `display_name` and `short_description` in its list of Skills, and obeys the value of `allow_implicit_invocation`. Claude Code and OpenCode do not read the file, and the file does not change how they load the Skill. The rules in this section come from the Codex documentation, not from the Agent Skills specification. The tier 1 rules are loading rules of Codex. The tier 4 rules are recommendations of Codex. This example shows the form of the file for a Skill with the name `git-commit`:

```yaml
interface:
  display_name: "Git Commit"
  short_description: "Stage the files of a task and write the commit message"
  default_prompt: "Use $git-commit to commit my changes."
policy:
  allow_implicit_invocation: true
```

- Tier 4: In the write job, write `agents/openai.yaml` for each Skill that you write. (script check)
- Tier 4: In the edit job, when the Skill has no `agents/openai.yaml` and is not a Manual-only Skill, do not write the file. Add a warning that recommends the file. In the warning, give the full text of the file. The check script also reports the missing file. Reject that script finding. Give this warning as the cause of the rejection.
- Tier 1: In the edit job, when a Manual-only Skill has no `agents/openai.yaml`, write the file, because Codex does not read `disable-model-invocation`. (script check)
- Tier 1: In a Manual-only Skill, write `allow_implicit_invocation: false` under `policy:`, because Codex does not read `disable-model-invocation` in the frontmatter. In each other Skill, write `allow_implicit_invocation: true`. (script check)
- Tier 4: When you write `agents/openai.yaml`, write `display_name`, `short_description`, and `default_prompt` under `interface:`. (advisory)
  - Pass: `display_name`, `short_description`, and `default_prompt` under `interface:`
  - Fail: only `display_name` under `interface:`
- Tier 4: When `interface:` has a field other than `display_name`, `short_description`, and `default_prompt`, remove that field. (advisory)
  - Pass: `default_prompt: "Use $git-commit to commit my changes."` under `interface:`
  - Fail: `brand_color: "#F05032"` under `interface:`
- Tier 4: When a value in `agents/openai.yaml` is not `true` or `false` and has no double quotation marks, put the value in double quotation marks. (advisory)
  - Pass: `display_name: "Git Commit"`
  - Fail: `display_name: Git Commit`
- Tier 4: When a key in `agents/openai.yaml` is in quotation marks, remove the quotation marks. (advisory)
  - Pass: `allow_implicit_invocation: true`
  - Fail: `"allow_implicit_invocation": true`
- Tier 4: When `short_description` has less than 25 or more than 64 characters, write a value of 25 to 64 characters. (advisory)
  - Pass: `short_description: "Stage the files of a task and write the commit message"`
  - Fail: `short_description: "Commits"`
- Tier 4: When `default_prompt` is not one sentence that asks for a task, write one sentence that asks for a task. (advisory)
  - Pass: `default_prompt: "Use $git-commit to stage my changes."`
  - Fail: `default_prompt: "Commit helper. It stages files."`
- Tier 4: When `default_prompt` does not name the Skill as `$<name>`, write the name of the Skill as `$<name>`. (advisory)
  - Pass: `default_prompt: "Use $git-commit to write the commit message."`
  - Fail: `default_prompt: "Use git-commit to write the commit message."`

## When you write the description

An agent reads the description to know when to load the Skill. When the Operator gives text for the description, keep the meaning of that text. Write the description by these rules.

- Tier 1: Write the condition first: "When ..., use this skill." Do not write "Use this skill when ...". (script check)
- Tier 4: When the description has no Operator phrase in quotation marks, add one or more Operator phrases in quotation marks, for example "draft a skill". (advisory)
  - Pass: `description: "When the Operator says \"draft a skill\", use this skill."`
  - Fail: `description: "When the Operator wants a new skill, use this skill."`
- The YAML quotation marks around the value do not show an Operator phrase. A code span also does not show an Operator phrase.
- The word rules are not applicable to a quoted Operator phrase. A quoted Operator phrase counts as 1 word.
- Tier 4: When the body gives a task that the description does not give, add the condition of that task to the description. (advisory)
  - Pass: `description: "When you format or lint SQL, use this skill."` for a body with format steps and lint steps
  - Fail: `description: "When you format SQL, use this skill."` for a body with format steps and lint steps
- Tier 4: When the description gives a condition and the body gives no task for that condition, remove that condition. (advisory)
  - Pass: `description: "When you format SQL, use this skill."` for a body with only format steps
  - Fail: `description: "When you format or migrate SQL, use this skill."` for a body with only format steps
- Include conditions where the Operator does not tell the subject of the task. An example is "the agent keeps ignoring ...".
- Tier 4: When the body changes a file or folder that the description does not name, add that name to the description. (advisory)
  - Pass: `description: "When you edit .sql files, use this skill."`
  - Fail: `description: "When you edit queries, use this skill."` for a body that changes `.sql` files
- Tier 4: When the description has no "Do not use" sentence, add a "Do not use" sentence for a task that looks almost the same as a Skill task. (advisory)
  - Pass: `description: "When you lint SQL, use this skill. Do not use it for SQL migrations."`
  - Fail: `description: "When you lint SQL, use this skill."`

## When you write the body

The specification gives no structure for the body.

- Tier 4: Write less than 500 lines in `SKILL.md`. (script check)
- Tier 4: When a step gives 2 or more methods for the same result, keep one method and remove the other methods. (advisory)
  - Pass: `Run bun run check.`
  - Fail: `Run bun run check, or run the tests in your editor.`
- When a step has a high risk of an error, give it more limits.
- Tier 4: When a Skill has a "Gotchas" section, move each known problem of that section next to the step that the problem makes incorrect. (advisory)
  - Pass: `5. Run the migration. If the lock file exists, delete the lock file first.`
  - Fail: `## Gotchas` with `- Delete the lock file before the migration.`
- Write no "Gotchas" section.

## When the Skill has a script

Tier 4: Write each script so that it operates without input from a person while it runs. Give it `--help`, clear error messages, and structured output.

- Tier 4: Write a script only for a countable check. Leave each check that needs judgment to the agent. (advisory)
  - Pass: `scripts/check.ts counts the lines of SKILL.md.`
  - Fail: `scripts/check.ts finds the sentences that are not clear.`
- Tier 1: Write the script in TypeScript or as a POSIX `sh` script. (blocking)
  - Pass: `scripts/check.ts`
  - Fail: a Python script
- Tier 1: In a TypeScript script, use only the TypeScript types that Node.js can remove when it runs the script. For example, do not use `enum` or `namespace`. (blocking)
  - Pass: `type Finding = { line: number };`
  - Fail: `enum Mark { Blocking, Advisory }`
- Tier 1: In a TypeScript script, import only from `node:` and from files in the folder of the Skill. (blocking)
  - Pass: `import { readFileSync } from "node:fs";`
  - Fail: `import { parse } from "yaml";`
- Tier 1: For a TypeScript script, write in `SKILL.md` that the script requires Node.js 22.18 or later. (blocking)
  - Pass: `SKILL.md: "The script requires Node.js 22.18 or later."`
  - Fail: no Node.js version in `SKILL.md`
- Tier 1: Run a TypeScript script with `node`. (blocking)
  - Pass: `node scripts/check.ts`
  - Fail: `bun scripts/check.ts`
- Tier 1: Run a `sh` script with `sh`. Do not run a script through its `#!` line. (blocking)
  - Pass: a command that starts with `sh`
  - Fail: a command that starts with the path of the script

## When you select the Skills folder of the project

Each platform loads Skills from these folders. When the target platforms include Claude Code and Codex, no single folder is applicable to all target platforms. Before you select the Skills folder of the project, find the target platforms as `loading-rules.md` tells you. Tier 1: When the target platforms include Claude Code and Codex, use the Skills folder of the project. A Skills folder of the project is a folder from this table that the project has. A `.claude/` folder without a `skills/` folder is not a Skills folder. If the project has 2 or more of these folders, or none of these folders, ask the Operator one time which folder to use. For each Skill that you write for these target platforms, add a warning that gives the platform that does not load the Skill.

| Platform | Folder |
|---|---|
| Claude Code | `.claude/skills/` |
| Codex | `.agents/skills/` |
| OpenCode | `.opencode/skills/`, `.claude/skills/`, and `.agents/skills/` |
