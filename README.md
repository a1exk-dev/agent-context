# agent-context

Install these Skills and Rules in your project. Your agents can then use them with Codex, OpenCode, and Claude Code.

## Skills

A Skill is a folder with a `SKILL.md` file and the other files that the Skill uses. An agent loads a Skill only when a task needs it.

| Skill | Category | Job |
|---|---|---|
| [code-comments](src/skills/engineering/code-comments/SKILL.md) | engineering | Tells an agent when code needs a comment, what the comment contains, and what to do with the old comments in changed code. |
| [common-changelog](src/skills/engineering/common-changelog/SKILL.md) | engineering | Writes and reviews `CHANGELOG.md` in the Common Changelog format. |
| [git-commit](src/skills/engineering/git-commit/SKILL.md) | engineering | Stages the files of a task and writes the commit message. |
| [semver](src/skills/engineering/semver/SKILL.md) | engineering | Picks the next Semantic Versioning 2.0.0 version, and starts and finishes the Git Flow branches. |
| [unit-testing](src/skills/engineering/unit-testing/SKILL.md) | engineering | Puts the cases of one behavior into one data-driven test with named rows, and tests only through the public interface. |
| [agent-instructions](src/skills/writing/agent-instructions/SKILL.md) | writing | Writes and corrects the files that an agent reads as instructions, for example `SKILL.md`, `AGENTS.md`, and `CLAUDE.md`. |
| [human-communication](src/skills/writing/human-communication/SKILL.md) | writing | Writes clear text for a human reader. At setup, the Skill asks the Operator questions. Then the Skill adds a pointer to `AGENTS.md` or `CLAUDE.md`. |
| [wtf](src/skills/writing/wtf/SKILL.md) | writing | Writes the last agent message again in a clearer form. The Operator calls the Skill by name: `/wtf` on Claude Code, `$wtf` on Codex, and `@wtf` on OpenCode 2. No agent loads it on its own. |

The Operator is the person who controls the project and its agents.

## Install and update

Requires Node.js 22.20 or later. Run the commands in the root folder of your project. The `skills` CLI puts each Skill in `.agents/skills/<name>/`, and adds a link in `.claude/skills/` for Claude Code.

| Task | Command |
|---|---|
| Install all Skills | `npx skills add a1exk-dev/agent-context --skill '*' -a codex -a opencode -a claude-code` |
| Install one Skill | `npx skills add a1exk-dev/agent-context --skill git-commit -a codex -a opencode -a claude-code` |
| Install the Skills of one release | `npx skills add 'a1exk-dev/agent-context#v1.0.0' --skill '*' -a codex -a opencode -a claude-code` |
| Look for updates | `npx skills check` |
| Install the updates | `npx skills update` |

For v0.3.0 and earlier, put `/skills` after the repository name, for example `'a1exk-dev/agent-context/skills#v0.3.0'`. Without `/skills`, an old tag also installs the 13 third-party Skills, because the old tags have no `.claude-plugin/plugin.json`.

If you installed the Skills before v1.0.0, run `npx skills update`. The CLI finds a moved Skill by its name. When the CLI reports a Skill as deleted upstream, install that Skill again with the "Install one Skill" command.

Each Skill has its own page on skills.sh: `https://skills.sh/a1exk-dev/agent-context/<name>`.

Put quotes around a source with `#`, because some shells read `#` as the start of a comment. A Skill from a release stays on the tag of that release. `npx skills check` reports no update for that Skill.

## Rules

A Rule is a short Markdown file whose text an agent loads in each session. This repository has no Rule yet.

To use a Rule, copy the text of `src/rules/<category>/<name>.md` into the `AGENTS.md` or `CLAUDE.md` file of your project. No command installs a Rule.

## Contribute

To change this repository, read [CONTRIBUTING.md](CONTRIBUTING.md).

## Changelog

[CHANGELOG.md](CHANGELOG.md) gives the changes to the Skills and Rules.

## License

This repository uses the [MIT License](LICENSE). You can use, copy, change, and share the Skills and Rules. Keep the copyright notice and the license text in each copy.
