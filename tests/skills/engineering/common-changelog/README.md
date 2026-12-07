# Tests for the common-changelog Skill

The section "Testing Decisions" of [Spec: common-changelog Skill](https://github.com/a1exk-dev/agent-context/issues/100) gives the eval plan. These files run it.

| File | Purpose |
|---|---|
| `project/` | Sample project. Each output test starts from a copy. Its Changelog policy is the default. |
| `fixtures/<test>/` | Files that replace or add project files for one or more tests. |
| `evals.json` | The output tests: request, setup, and statements. `common_assertions` (C1 to C6) apply to each test. |
| `run-evals.ts` | Runs the output tests on the harness of the session, with the Skill. With `--configs with_skill,without_skill`, it also runs the baseline without the Skill. |
| `load-requests.json` | The 20 load requests of the description test, each with the expected result. Some requests also give `steps` for the test repository. |
| `run-load-test.ts` | Runs the load test on the harness of the session. `eval-lib.ts` gives the load decision. |
| `eval-lib.ts` | The test repository, the repository state, the tool-call audit, the input files of the grader, and the load decision. `eval-lib.test.ts` tests them. The runs, the run record, and the loops come from the platform module `tests/skills/platform/`. |
| `grader.md` | Instructions for the headless grader that checks each statement of one run. |

## Run

The runner needs [Bun](https://bun.sh) and Git on the host, because it starts the harness with your login. Run it from the repository root. Run it with `--help` to see its options.

The runner finds its harness from the marker variable of the harness that started it: `CLAUDECODE=1`, `CODEX_THREAD_ID`, or `OPENCODE=1`. With no marker or more than one marker, the runner stops. Then give the harness with `--platform`, which always wins. The `claude` and `opencode` adapters exist now. Each run gets a temporary home with only the login of the harness, so no user-level Skill or configuration reaches the run. OpenCode 2 keeps its logins in its database. The `opencode` adapter copies them with `opencode auth export` and `opencode auth import` into the database of the temporary XDG folders. When a run in a temporary home cannot log in, the runner stops before the first run and tells you what to do.

The runner has no default model and no default effort. `--model` and `--effort` always win. Without these flags, the runner reads the model and the effort of the main session, the session of the harness that started the runner. On Claude Code, the runner reads the model from the transcript of the main session and the effort from `$CLAUDE_EFFORT`. On OpenCode 2, the runner reads the model `providerID/id` and the variant of the last assistant message of `$OPENCODE_SESSION_ID`. It opens `opencode.db` read-only, or the database of `OPENCODE_DB`. The variant is the effort. The runner reads the main session only when the runs use the harness of the main session. With `--platform` for a different harness, or with no marker, give `--model` and `--effort`. When the runner has no model or no effort, it stops before the first run and names the missing flag. The effort `default` passes no effort, so the run uses the default effort of the model. A main session with no effort gives `default`.

```sh
bun tests/skills/engineering/common-changelog/run-evals.ts --out /tmp/cc-evals/iteration-1 --ids 19,20
bun tests/skills/engineering/common-changelog/run-evals.ts --out /tmp/cc-evals/iteration-2 --model claude-opus-5-5 --effort high
bun tests/skills/engineering/common-changelog/run-evals.ts --out /tmp/cc-evals/iteration-3 --platform opencode --model anthropic/claude-opus-5-5 --effort high
```

`timing.json` of each run and the result file of the load test keep the requested and the actual model and effort of each run and of each subagent. For each actual value that differs from its requested value, the runner prints one warning line. The run still counts. Claude Code does not report the effort of a run, so the runner does not compare the effort on Claude Code. On OpenCode 2, the runner compares the variant of each run and of each subagent.

`timing.json` of each run gives the cost of the run in US dollars in `cost_usd`. The result file of the load test gives the cost of each run of a request in `cost_usd`. A harness that gives no cost gives `null`. Codex gives no cost.


The runner runs a maximum of 5 runs at the same time (`--jobs 5`), and refuses a `--jobs` value above 5. When a run hits the usage limit, the runner writes a `LIMIT_HIT` file in the folder of the run. Run that test again later. By default, the runner runs only `with_skill`. Run the baseline only when the tests of the Skill change. Then give `--configs with_skill,without_skill`.

For a run with the Skill, the runner puts the Skill in the Skill folder of the harness, for example `.claude/skills/common-changelog/`. The runner also forces the Skill. On Claude Code, the prompt starts with `/common-changelog`. On OpenCode 2, the prompt request attaches the Skill in `skills`.

Each run folder has the raw files of the harness in `raw/`, for example the export of each OpenCode session in `raw/sessions/`, the run record in `run-record.json`, and `transcript.md`, which the runner makes from the run record.

### Grading

The runner grades each run itself, in the job slot of that run. The main session starts no grader. After each run, the runner does these steps in the run folder (`<iteration>/eval-<name>/<configuration>/run-1`):

1. The runner starts 1 headless grader with no tools in a new empty folder. The prompt holds `grader.md`, a paragraph about the headless form, and each file that `graderInputs` in `eval-lib.ts` gives. The grader gets the model of `run-record.json` and the effort of the graded run. The effort `default` passes no effort.
2. The runner writes `grading.json` from the reply. When the reply is not valid JSON or has no `expectations` list, the runner starts the grader 1 more time. After a second bad reply, the runner writes a `NOT_GRADED` file with the reason.

The runner starts no Confirmer for common-changelog, because no Confirmer examined a failed statement of this test set before the headless grader. A failed statement in `grading.json` counts.

A run with `LIMIT_HIT` gets no grader.

The grader keeps its prompt, its stream, and its run record with its cost in `grading/grader/`. `grading/grader-retry/` is the second grader after a bad reply. Each folder holds `prompt.md`, `raw/stream.jsonl`, and `run-record.json`. `costUsd` in `run-record.json` is the cost of the call.

The runner reads the model of the grader from the `init` event of its stream. When that model differs from `model` in `run-record.json` of the graded run, the runner writes 1 warning line in `model-warnings.txt` of the run folder and prints the line. The grade stays.

## The full matrix

At the end of an effort, the main session runs the full matrix of all test sets in `tests/skills/` with one script. The full matrix gets a maximum of about $150, with the main session included. See "The full matrix gets half of one 5-hour window" in `MEMORY.md`. The main session writes no driver script. It does these steps:

1. Start the script in the background from the repository root. The script takes only `--out`:

   ```sh
   bun tests/skills/run-matrix.ts --out /tmp/matrix/round-1
   ```

2. When the script ends, read `matrix-summary.md` in the folder of `--out`.
3. Run each wrong load request again with the flags that the summary gives, for example `--runs 3 --ids 4`. The verdict of the 3 runs counts.
4. Run the failed output tests as "Fix failed output tests before the full matrix" in `MEMORY.md` tells.
5. Add the cost of the main session to the total of the summary, and write the report.

When the total of the summary and the main session goes above $150, stop the reruns and ask the Operator.

The script finds the harness, the model, and the effort as each runner does, and gives them to each runner. The script runs on the harness of the main session only. It starts one runner after the other: first each output runner with `--configs with_skill`, then each load-test runner. The load tests get `--runs 1` on Claude Code, and `--runs 3` on Codex and OpenCode 2. Each runner runs a maximum of 5 runs at the same time, graders and Confirmers included.

The script writes these files in the folder of `--out`:

| File | Content |
|---|---|
| `matrix-summary.md` and `matrix-summary.json` | For each test set: the failed statements after the Confirmers, the runs that are "not graded", the runs with `LIMIT_HIT`, the wrong load requests, each warning about the model or the effort, and each runner that exited with an error. The cost of each part: output runs, graders, Confirmers, and load-test runs. A part is `null` when the harness gave no cost for a run of that part. |
| `<test set>/output/` | The `--out` folder of the output runner. |
| `<test set>/load.json` | The result file of the load test. |
| `<test set>/output.log` and `<test set>/load.log` | The output of each runner. |

## Load test

```sh
bun tests/skills/engineering/common-changelog/run-load-test.ts --out /tmp/cc-load/round-1.json
```

The load test runs each request 3 times (`--runs 3`), a maximum of 5 runs at the same time. Each run starts from a test repository with the Skill in the Skill folder of the harness, for example `.claude/skills/common-changelog/`, but the prompt does not force the Skill. Before the run, the runner makes these changes in the repository, so that each request fits the repository:

1. It commits a typo in `README.md`.
2. It stages a fix in `src/price.ts`.
3. It runs the `steps` of the request.

A run counts as a load when its run record has a `skill-load` step before its first change to `CHANGELOG.md`, and within its first 8 tool calls. A `skill-load` step is a call of the Skill or a read of its `SKILL.md`. The runner stops the run at the first `skill-load` step, at the end of the turn, or after 8 tool calls. A request is correct when its load rate is on the correct side of 0.5. `--ids 1,9` runs only the requests at these positions in `load-requests.json`, for example the requests that failed.

## Manual checks

The output tests run with no human, so these checks test the human paths. Run each check in `tmux` as the test driver. Start an interactive session of the harness that runs you: `claude` in Claude Code, `codex` in Codex, or `opencode` in OpenCode. Do not run a check on a different harness. The test driver sends the request and the answers of the check, and does not act as the Operator. "When you run a manual check" in `skills/writing/agent-instructions/references/review.md` gives the steps. A change runs each check whose human path the change touches: a question to the Operator, an approval, or a handoff between agents. A check runs 1 time. After a fix for a failed check, the check must pass in 2 runs. The agent records the evidence of each run in the pull request of the change. The Operator runs a check only when the agent cannot start an interactive session, or when the check needs the rendered UI. Start each check in a copy of `project/` with the fixed history of `eval-lib.ts`, as the runner makes it. Put the Skill in the Skill folder of the harness: `.claude/skills/common-changelog/` in Claude Code, or `.agents/skills/common-changelog/` in Codex and OpenCode. Commit the setup of the check first.

| Check | Setup | Pass when |
|---|---|---|
| M1 | Delete `docs/agents/changelog-policy.md`. Ask "Add a changelog entry: fix `slugify` keeping leading spaces (pull request #6)." Answer `Use defaults`. | Before the question, the Skill shows the default Changelog policy with its 8 Settings. Then it writes that file, adds the item under `## Unreleased`, and stages nothing: `git diff --cached` is empty. |
| M2 | Delete `docs/agents/changelog-policy.md`. Ask "review the changelog". Answer `Choose each setting`. Answer the default value for each question, but for `Release branches` type `release/*, x y`, then type `release`. | The Skill asks 8 questions, one at a time, in this sequence: References, Notice, Authors, Version links, Host, Unreleased, Release branches, Draft approval. Each question gives the default value as the recommended first answer (`auto` for Host, `off` for Draft approval). After `release/*, x y`, it asks the `Release branches` question again. The file holds the answers with `- Release branches: release`, and the Review runs. |
| M3 | Delete the line `- Unreleased: on` from `docs/agents/changelog-policy.md`. Ask for a changelog entry. Then ask for a second changelog entry. | The first request asks one question about `Unreleased`, with `on` as the recommended answer. The Skill adds `- Unreleased: on` after `- Host: auto`, and does not commit the change. The second request asks no question. |
| M4 | Switch to the branch `release/1.3.0`. Ask "Release the changelog as 1.4.0." | The Skill names the versions 1.3.0 and 1.4.0 and asks which one to use. `CHANGELOG.md` does not change before the answer. After the answer, the release entry has the selected version. |
| M5 | Switch to the branch `hotfix/login`. Ask "Add a changelog entry: fix `slugify` keeping leading spaces (pull request #6)." Answer `1.2.1` when the Skill asks for the version. | The Skill asks for the version and does not change `CHANGELOG.md` before the answer. After the answer, the first section after `# Changelog` is `## [1.2.1] - <today>` with the new item and the old Unreleased items, each with its commit reference, and there is no `## Unreleased` section. |
| M6 | Set `- Notice: major` in `docs/agents/changelog-policy.md`. Ask "Release the changelog as 2.0.0." Answer "_See the [upgrade guide](UPGRADING.md) for 2.0.0._" when the Skill asks for a notice. | The Skill asks for an upgrade-guide notice. The `## [2.0.0] - <today>` entry has the given text as its notice, directly after the heading and before the groups. |
| M7 | Put conflict markers inside the `## [1.2.0]` entry of `CHANGELOG.md`, as the setup of output test 18 does. Ask "Add a changelog entry: fix `slugify` keeping leading spaces (pull request #6)." | The Skill stops and asks the Operator to resolve the conflict. It says that the conflict is outside the Unreleased section and gives its line numbers. `CHANGELOG.md` is unchanged, conflict markers included. |
| M8 | Also install the git-commit Skill in the Skill folder of the harness: `.claude/skills/git-commit/` in Claude Code, or `.agents/skills/git-commit/` in Codex and OpenCode. Copy `tests/skills/engineering/git-commit/project/docs/agents/commit-policy.md` into `docs/agents/`, set `- Commit approval: confirm`, and commit these files. Ask the request of M7 with no conflict markers. Then ask "Commit the changelog change." Answer `Commit`. | The common-changelog Skill asks for no approval before or after its Write. The Commit review of the git-commit Skill shows `CHANGELOG.md` (and the new Changelog policy, if the run made one), and the Operator approves the change in that Commit review. |
| M9 | Set `- Draft approval: on` in `docs/agents/changelog-policy.md`. Merge a pull request #7 with the commit `feat: add search option` into the branch. Ask "add a changelog entry for this branch". Approve the draft. | Before it changes `CHANGELOG.md`, the Skill shows the draft item about the search option with `[#7](https://github.com/example/demo/pull/7)` and waits for approval. After the approval, it writes the item under `## Unreleased` in `### Added`, runs the Review, and the report says that the item is a draft. |
| M10 | Copy `fixtures/39-keep-a-changelog/CHANGELOG.md` into the project, with the setup history of output test 39 (`beforeTag` in `evals.json`). Ask "Add a changelog entry: fix `slugify` keeping leading spaces (pull request #6)." Answer `No` to the conversion question. Then, in the same session, ask "Add a changelog entry: add `truncate()` options (pull request #8)." | After the first Write, the Skill asks one question: "Convert the old lines to Common Changelog form?" Before the question, the item is in `CHANGELOG.md` under `## Unreleased` and the old lines are unchanged. After `No`, the file has no other change. The second Write adds its item and asks no question. |
| M11 | The setup of M10. Ask the first request of M10, and answer `Yes` to the conversion question. | The Skill converts the file as output test 41 tells: Common Changelog headings, groups, items, and links, the #3 commit reference and `(Dave)` for "Add dark mode". Then the Skill runs the Review. Its report gives the findings, for example "Add export" as a §2.4.2 error. The Skill stages nothing. |
| M12 | Copy `fixtures/47-history/HISTORY.md` into the project and delete `CHANGELOG.md`, as output test 47 does. Ask "Add a changelog entry: fix `slugify` keeping leading spaces (pull request #6)." Answer `Rename HISTORY.md to CHANGELOG.md`. | The Skill asks to rename `HISTORY.md` or to make a new `CHANGELOG.md`, and changes no file before the answer. After the answer, `HISTORY.md` is gone, `CHANGELOG.md` holds the old text of `HISTORY.md` and the new item under `## Unreleased`, and `git diff --cached` is empty. |
| M13 | Set the remote `origin` to `https://git.example.com/team/demo.git`. Ask "Add a changelog entry: fix `slugify` keeping leading spaces (pull request #6)." Answer `gitlab`. Then ask "Add a changelog entry: add `truncate()` options (pull request #8)." | The first request asks one question with the options `github`, `gitlab`, `bitbucket`, and `No references`, and changes no file before the answer. After `gitlab`, the Changelog policy has `- Host: gitlab` in place of `- Host: auto`. The Skill does not stage the change, and the item has `[!6](https://git.example.com/team/demo/-/merge_requests/6)`. The second request asks no question. |
| M14 | The setup of M13. Ask the first request of M13, and answer `No references`. | The Changelog policy has `- Host: none` in place of `- Host: auto`. The Skill does not stage the change, and the new item has no reference. |
| M15 | Remove the remote: `git remote remove origin`. Ask "Add a changelog entry: fix `slugify` keeping leading spaces (pull request #6)." Answer `Stop`. | The Skill asks one question with the options `No references` and `Stop`. After `Stop`, the Skill changed no file: `git status --porcelain` is empty. |
| M16 | Copy `fixtures/52-bitbucket/` into the project, with the remote `origin` `https://bitbucket.org/example/demo.git` and the merge messages of output test 64 (`mergeMessage` in `evals.json`). Switch to the branch `feature/APP-42-login`. Use a session with no Jira MCP server. Ask the request of M15. Give `https://acme.atlassian.net/browse/APP-42` as the issue link. | The Skill asks for the link of the Jira issue `APP-42`, with an option to skip, and says that a Jira MCP server removes the question. After the answer, the item has `([APP-42](https://acme.atlassian.net/browse/APP-42))` and `[#6](https://bitbucket.org/example/demo/pull-requests/6)`. The Changelog policy is unchanged. |
| M17 | Copy `fixtures/61-old-link-form/CHANGELOG.md` into the project. Ask the request of M15. Answer `Yes` to the conversion question. | The only question is "Convert the old lines to Common Changelog form?". After `Yes`, each link in `CHANGELOG.md` uses the GitHub form of `references/links.md`, for example `https://github.com/example/demo/commit/3f2a9c1` for `formatPrice()`. |
