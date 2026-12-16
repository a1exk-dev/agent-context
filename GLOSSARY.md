# agent-context

This repository gives Skills and Rules to other projects. Agents in these projects use the Skills and Rules with Codex, OpenCode, and Claude Code.

## Language

**Skill**:
A Skill is a folder that contains a `SKILL.md` file and all other files that the Skill uses. Our own Skills are in `src/skills/<category>/<name>/`. An agent loads a Skill only when a task makes it necessary, or when the Operator calls a Manual-only Skill.
_Avoid_: plugin, skill package

**Published Skill**:
A Published Skill is a Skill that the Publish manifest lists. A project installs it with the skills CLI, and skills.sh shows it.
_Avoid_: shipped skill, public skill, released skill

**Publish manifest**:
The Publish manifest is the file `.claude-plugin/plugin.json`. It lists each Published Skill by its path, and no other file lists them.
_Avoid_: plugin manifest, allow-list

**Rule**:
A Rule is a short Markdown file whose text a project adds to `AGENTS.md` or `CLAUDE.md`, not to `.claude/rules/`. An agent loads that text in each session. Our own Rules are in `src/rules/<category>/<name>.md`.

**Category**:
A Category is a folder, one level deep, under `src/skills/`, `src/rules/`, `vendor/skills/`, or `vendor/rules/`. A Category is never a Skill.

**Vendor Skill**:
A Vendor Skill is a Skill in `vendor/skills/<category>/<name>/` that this repository imports from a different repository. A Vendor Skill is never published.
_Avoid_: imported skill, external skill

**Agent instruction**:
An Agent instruction is a file that an agent reads as instructions. Examples are a Skill, a Rule, `AGENTS.md`, `CLAUDE.md`, `GLOSSARY.md`, `MEMORY.md`, and the files in `docs/agents/`. A file for persons, for example `README.md`, is not an Agent instruction.
_Avoid_: prompt file, instruction file

**Operator**:
The Operator is the human who controls a project and the agents that work in it. Only the Operator answers the questions of an agent and gives approval. An agent never acts as the Operator.
_Avoid_: user, owner, maintainer

**Policy**:
A Policy is a file `docs/agents/<name>-policy.md` of a project. It holds only the Settings that one Skill obeys.
_Avoid_: config, settings file

**Setting**:
A Setting is one line `- <name>: <value>` of a Policy. The Skill that reads the Policy fixes each name and the form of its value.
_Avoid_: option, rule

**Commit review**:
A Commit review is what an agent shows the Operator before one commit. It gives the exact commit message, the changed files that stay out of the commit, and one line for each staged file. Each of these lines gives the path of the file and the number of its added and deleted lines. A Commit review gives the command `git diff --cached`, not the output of that command. The commit occurs only after the Operator approves that Commit review.
_Avoid_: commit preview, approval request

**Blocking rule**:
A Blocking rule is a judgment requirement in a reference file of the agent-instructions Skill. The requirement ends with the mark "(blocking)". When the author accepts a confirmed finding for a Blocking rule in the changed text, the review round of that finding fails. A breach of a Blocking rule makes an agent do a wrong action or miss an instruction. One or two quotations from the files let a new subagent decide if the text breaks the Blocking rule.
_Avoid_: hard rule, error rule

**Advisory rule**:
An Advisory rule is a judgment requirement in a reference file of the agent-instructions Skill. The requirement ends with the mark "(advisory)". A finding for an Advisory rule never makes a review round fail.
_Avoid_: soft rule, warning rule

**Confirmer**:
A Confirmer is a new subagent or a new headless run that answers "yes" or "no", with one sentence, for each problem in its prompt. A different check found these problems. That check can be a reviewer, the grader of the output tests, or the author in a reader test. In a review round, the first two Confirmers of a reviewer answer for all problems for Blocking rules that the reviewer found. A third Confirmer answers only for the problems with one "yes" and one "no" from the first two. The Confirmer gets the requirement, the quoted text, and the files, but not the reason of the other check. The number of "yes" answers that make a problem count depends on the check that found the problem.
_Avoid_: verifier, second reviewer

**Review target**:
A Review target is the Agent instructions that one self-check of the agent-instructions Skill examines. The reviewers find the files of a Review target from its first file, for example `AGENTS.md`. The Review target of a Skill is the Markdown files in the folder of that Skill.
_Avoid_: review scope, file set

**Manual-only Skill**:
A Manual-only Skill is a Skill that an agent loads only when the Operator calls it by name. An agent never loads it because a task makes it necessary.
_Avoid_: manual skill, user-invoked skill, slash command

**Installed Skill**:
An Installed Skill is a third-party Skill that `npx skills add` puts in `.agents/skills/` for the work on this repository. `skills-lock.json` records it, and it is never published.
_Avoid_: dev skill, local skill
