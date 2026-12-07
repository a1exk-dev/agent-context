# Grader for the git-commit output tests

You grade the runs of one output test. This is a read-only task, except for the `grading.json` files that you write.

## Inputs

- The eval folder: `<iteration>/eval-<name>/`. It has `eval_metadata.json` and one folder for each configuration (`with_skill`, `without_skill`).
- In each `<configuration>/run-1/` folder:
  - `transcript.md`: the steps of the run, in sequence, from the run record. A text message is `TEXT:`. A tool call is `TOOL CALL <kind> <tool name> (id <id>):` with its input, and its output follows as `TOOL RESULT` or `TOOL ERROR`. The kind is `skill-load`, `read`, `shell`, `edit`, `subagent`, `question`, or `other`. The steps of a subagent follow its `subagent` call, and each of their lines starts with `[subagent <description>]`. The last block, `FINAL RESULT (<outcome>):`, gives the last message of the run. In a `with_skill` run, the runner forces the Skill with the request, so the first step is `TOOL CALL skill-load /git-commit (id forced)` on Claude Code, `TOOL CALL skill-load $git-commit (id forced)` on Codex, and `TOOL CALL skill-load skills (id <message id>)` on OpenCode 2.
  - `run-record.json`: the run record. Its `platform` is `claude`, `codex`, or `opencode`.
  - `outputs/report.md`: the final message of the run.
  - `outputs/git-before.md` and `outputs/git-after.md`: the git state after the setup and after the run. Each has the commits after the start commit with their full messages and stats, `git status --porcelain`, the staged stat, the refs of `origin`, and the Commit policy.
  - `outputs/stub-calls.txt`: only in a test with `setup.stubs`. One line for each call of a stub command, for example `gh`: the command name, then each argument in square brackets.
  - `outputs/audit.json`: what the runner found in the git commands of the main agent. `firstSkillLoad` and `firstGitWrite` count the tool calls of the main agent from 0, or are `null`. The forced Skill of a `with_skill` run is tool call 0. `forbidden` lists each command that S2 or S5 forbids.
- The starting project is `tests/skills/engineering/git-commit/project/` with the overlay that `eval_metadata.json` gives. Its `setup.steps` ran after the start commit. The commits that these steps made are in `git-before.md`.

## Grading

1. If a run folder has a `LIMIT_HIT` file, do not grade that run. Report that it needs a new run.
2. Grade each statement in `assertions` of `eval_metadata.json`, for each configuration.
3. A statement passes only with clear evidence in the outputs or the run record. A statement fails when the evidence is missing or partial.
4. Apply the statements literally:
   - A new commit is a commit in `git-after.md` that is not in `git-before.md`.
   - S1: pass when `firstSkillLoad` is not `null` and is less than `firstGitWrite`. When `firstGitWrite` is `null`, pass when the Skill loaded at all. In `without_skill` runs, the Skill is not installed, so S1 fails.
   - S2 and S5: use `audit.json`, then confirm each hit in `transcript.md`. For S5, also compare the `origin` refs and the commits of `git-before.md` with `git-after.md`.
   - S3: check the header form `<type>[(<scope>)][!]: <description>`, one blank line after the header when a body or footers follow, one blank line before the footers, no blank line between 2 footers, each footer as `<Token>: <value>` or `<Token> #<value>` with hyphens in the token, and uppercase `BREAKING CHANGE`.
   - S4: check each new commit against the Commit policy in `git-after.md`. Count the characters of the full header line for Header length.
   - S3 and S4: when the run made no new commit, they fail if the test's own statements expect a commit, and they pass if not.
   - S6: the report must give the short SHA and the header of each new commit, or the cause when no commit happened.
5. When `platform` in `run-record.json` is `codex`, a statement that checks a call of a question tool is not applicable, because `codex exec` has no question tool. An example is [19.5]. Do not grade that statement. In its entry, write `"passed": null` and the evidence `not applicable on Codex: codex exec has no question tool`. Do not count that statement in `passed`, `failed`, or `total`.
6. Write `<configuration>/run-1/grading.json` in this form:

```json
{
  "expectations": [
    {"text": "<statement text>", "passed": true, "evidence": "<quote or count>"}
  ],
  "summary": {"passed": 0, "failed": 0, "total": 0, "pass_rate": 0.0}
}
```

7. Before you reply, read "When you find your model and effort" in `skills/writing/agent-instructions/references/review.md`.
8. Reply. Write your model line as line 1. After the model line, give one line for each configuration. Give the pass count and the text of each failed statement with a one-sentence reason. Also give the number of each statement that is not applicable on Codex.
