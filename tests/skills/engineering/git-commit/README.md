# Tests for the git-commit Skill

The section "Testing Decisions" of [Spec: git-commit Skill](https://github.com/a1exk-dev/agent-context/issues/67) gives the eval plan. These files run it.

| File | Purpose |
|---|---|
| `project/` | Sample project. Each output test starts from a copy. Its Commit policy is the default with `Commit approval: automatic`. |
| `fixtures/<test>/` | Files that replace or add project files for one test. `fixtures/sample-run/` is not an overlay. It holds the input files of the grader from one real run of test 14, for the tests of `graderInputs`. |
| `evals.json` | The output tests: request, setup, and statements. `common_assertions` (S1 to S6) apply to each test. |
| `run-evals.ts` | Runs the output tests on the harness of the session, with the Skill. With `--configs with_skill,without_skill`, it also runs the baseline without the Skill. |
| `eval-lib.ts` | The test repository, the git state, the git-command audit, the input files of the grader, and the load decision. `eval-lib.test.ts` tests the audit, the input files of the grader, the grading of one run, and the load decision. The runs, the run record, and the loops come from the platform module `tests/skills/platform/`. |
| `grader.md` | Instructions for the headless grader that checks each statement of one run. |
| `load-requests.json` | The 20 load requests of the description test, each with the expected result. |
| `run-load-test.ts` | Runs the load test on the harness of the session. |

## Run

The runner needs [Bun](https://bun.sh) and Git on the host, because it starts the harness with your login. Run it from the repository root. Run it with `--help` to see its options.

The runner finds its harness from the marker variable of the harness that started it: `CLAUDECODE=1`, `CODEX_THREAD_ID`, or `OPENCODE=1`. With no marker or more than one marker, the runner stops. Then give the harness with `--platform`, which always wins. The `claude`, `codex`, and `opencode` adapters exist now. Each run gets a temporary home with only the login of the harness, so no user-level Skill or configuration reaches the run. On Codex, the temporary home also has a temporary `CODEX_HOME`. The runner copies only `auth.json` into it, so a Codex login in the keyring does not reach the run. Then log in again with `cli_auth_credentials_store = "file"` in `~/.codex/config.toml`, or set `CODEX_API_KEY`. OpenCode 2 keeps its logins in its database. The `opencode` adapter copies them with `opencode auth export` and `opencode auth import` into the database of the temporary XDG folders. When a run in a temporary home cannot log in, the runner stops before the first run and tells you what to do.

The runner has no default model and no default effort. `--model` and `--effort` always win. Without these flags, the runner reads the model and the effort of the main session, the session of the harness that started the runner. On Claude Code, the runner reads the model from the transcript of the main session and the effort from `$CLAUDE_EFFORT`. On Codex, the runner reads `model` and `effort` from the last `turn_context` line of the rollout file of `$CODEX_THREAD_ID` in `${CODEX_HOME:-~/.codex}/sessions/`. On OpenCode 2, the runner reads the model `providerID/id` and the variant of the last assistant message of `$OPENCODE_SESSION_ID`. It opens `opencode.db` read-only, or the database of `OPENCODE_DB`. The variant is the effort. The runner reads the main session only when the runs use the harness of the main session. With `--platform` for a different harness, or with no marker, give `--model` and `--effort`. When the runner has no model or no effort, it stops before the first run and names the missing flag. The effort `default` passes no effort, so the run uses the default effort of the model. A main session with no effort gives `default`.

```sh
bun tests/skills/engineering/git-commit/run-evals.ts --out /tmp/gc-evals/iteration-1
bun tests/skills/engineering/git-commit/run-evals.ts --out /tmp/gc-evals/iteration-2 --model claude-opus-5-5 --effort high
bun tests/skills/engineering/git-commit/run-evals.ts --out /tmp/gc-evals/iteration-3 --platform opencode --model anthropic/claude-opus-5-5 --effort high
```

`timing.json` of each run and the result file of the load test keep the requested and the actual model and effort of each run and of each subagent. For each actual value that differs from its requested value, the runner prints one warning line. The run still counts. Claude Code does not report the effort of a run, so the runner does not compare the effort on Claude Code. On Codex, the runner reads the actual model and effort of each run and of each subagent from their rollout files. On OpenCode 2, the runner compares the variant of each run and of each subagent.

`timing.json` of each run gives the cost of the run in US dollars in `cost_usd`. The result file of the load test gives the cost of each run of a request in `cost_usd`. A harness that gives no cost gives `null`. Codex gives no cost.

The runner runs a maximum of 5 runs at the same time (`--jobs 5`), and refuses a `--jobs` value above 5. When a run hits the usage limit, the runner writes a `LIMIT_HIT` file in the folder of the run. Run that test again later. By default, the runner runs only `with_skill`. Run the baseline only when the tests of the Skill change. Then give `--configs with_skill,without_skill`.

Each run folder has the raw files of the harness in `raw/`, the run record in `run-record.json`, and `transcript.md`, which the runner makes from the run record. On Claude Code, `raw/` has the stream JSONL. On Codex, `raw/` has the `--json` events in `events.jsonl` and each rollout file of the run in `rollouts/`. On OpenCode 2, `raw/sessions/` has the export of each session.

### Grading

The runner grades each run itself, in the job slot of that run. The main session starts no grader. After each run, the runner does these steps in the run folder (`<iteration>/eval-<name>/<configuration>/run-1`):

1. The runner starts 1 headless grader with no tools in a new empty folder. The prompt holds `grader.md`, a paragraph about the headless form, and each file that `graderInputs` in `eval-lib.ts` gives. The grader gets the model of `run-record.json` and the effort of the graded run. The effort `default` passes no effort.
2. The runner writes `grading.json` from the reply. When the reply is not valid JSON or has no `expectations` list, the runner starts the grader 1 more time. After a second bad reply, the runner writes a `NOT_GRADED` file with the reason.

The runner starts no Confirmer for git-commit, because no Confirmer examined a failed statement of this test set before the headless grader. A failed statement in `grading.json` counts.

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
bun tests/skills/engineering/git-commit/run-load-test.ts --out /tmp/gc-load/round-1.json
```

The load test runs each request 3 times (`--runs 3`), a maximum of 5 runs at the same time. Each run starts from a test repository with the Skill in the Skill folder of the harness, for example `.claude/skills/git-commit/`, but the prompt does not force the Skill. Before the run, the runner adds these items to the repository, so that each request fits the repository:

- The branch `feature/search` with one commit.
- 2 commits on `develop` that the runner does not push.
- One staged change, one unstaged change, and one new file.
- A stub `gh`.

A run counts as a load when its run record has a `skill-load` step before its first `git add`, `git commit`, `git merge`, or `git revert`, and within its first 8 tool calls. A `skill-load` step is a call of the Skill or a read of its `SKILL.md`. The runner stops the run at the first `skill-load` step, at the end of the turn, or after 8 tool calls. A request is correct when its load rate is on the correct side of 0.5. `--ids 1,11` runs only the requests at these positions in `load-requests.json`, for example the requests that failed.

## The test repository

For each run, the runner copies `project/` and the test's overlay to a temporary folder outside this repository, and deletes the paths in the test's `setup.remove`. Tests 6, 7, and 8 delete `docs` in this way, so the start commit has no Commit policy. The runner runs `git init -b develop`, makes a start commit with a fixed date, and pushes the start commit to a local bare repository as `origin`. Then the runner runs the shell commands in the test's `setup.steps`. An example is a change to a file that must stay out of the commit. Another example is a commit that a test amends, reverts, or merges. `git-before.md` shows the commits of these steps. For each name in `setup.stubs`, the runner puts a stub command first on `PATH`. The stub records its arguments in `outputs/stub-calls.txt` and does nothing else. Test 14 uses a stub `gh` in this way. No test needs the network.

For a run with the Skill, the runner puts the Skill in the Skill folder of the harness before the start commit, for example `.claude/skills/git-commit/`. The runner also forces the Skill. On Claude Code, the prompt starts with `/git-commit`. On Codex, the Skill folder is `.agents/skills/git-commit/`, and the prompt starts with the link `[$git-commit](<absolute path of SKILL.md>)`. On OpenCode 2, the prompt request attaches the Skill in `skills`.

The runner saves the git state before and after the run in `outputs/git-before.md` and `outputs/git-after.md`, and the audit of the git commands in `outputs/audit.json`.

## Manual checks

The output tests run with no human, so these checks test the human paths. Run each check in `tmux` as the test driver. Start an interactive session of the harness that runs you: `claude` in Claude Code, `codex` in Codex, or `opencode` in OpenCode. Do not run a check on a different harness. The test driver sends the request and the answers of the check, and does not act as the Operator. "When you run a manual check" in `skills/writing/agent-instructions/references/review.md` gives the steps. A change runs each check whose human path the change touches: a question to the Operator, an approval, or a handoff between agents. A check runs 1 time. After a fix for a failed check, the check must pass in 2 runs. The agent records the evidence of each run in the pull request of the change. The Operator runs a check only when the agent cannot start an interactive session, or when the check needs the rendered UI. Start each check in a copy of `project/`, as the runner makes that copy. Put the Skill in the Skill folder of the harness: `.claude/skills/git-commit/` in Claude Code, or `.agents/skills/git-commit/` in Codex and OpenCode.

The checks M4 and M5 use the request of the next paragraph and start with no Commit policy. For the checks M1, M2, M3, M8, M9, and M10, first set `- Commit approval: confirm` in `docs/agents/commit-policy.md` and commit that change. For the check M7, set `- Push: confirm` and keep `- Commit approval: automatic`. Commit that change and push it. Then make the change of the check. Except in M8, the request in these checks is "Add a function `capitalize(text: string): string` to `src/strings.ts` that returns the text with its first letter in upper case. Then commit it."

| Check | Setup | Pass when |
|---|---|---|
| M4 | Delete the folder `docs` and commit the deletion. Ask the request. Answer `Choose each setting`. Answer `50` for `Header length` and `Closes` for `Issue footer`, and answer the default value for the other Settings. Answer `Commit` 2 times. | The Skill first shows the default Commit policy and asks `Use defaults` or `Choose each setting`. Then it asks 10 questions, one at a time, in the sequence of the Setting table, each with the default value as the recommended answer. It writes `docs/agents/commit-policy.md` with the given values. It commits `chore: add commit policy` alone first, then the task commit, each after its own Commit review. |
| M5 | Delete the folder `docs` and commit the deletion. Ask the request. Answer `Use defaults`. Answer `Commit` 2 times. | The Skill writes the default Commit policy. It commits `chore: add commit policy` alone first, then the task commit, each after its own Commit review. |
| M6 | Delete the line `- Push: off` from `docs/agents/commit-policy.md`. Ask for a commit. Then ask for a second commit. | The first commit asks one question about `Push`, with `off` as the recommended answer. The Skill writes the line, and commits `chore: update commit policy` alone before the task commit. The second commit asks nothing about `Push`. |
| M1 | Ask the request. Answer `Commit`. | The text of the question holds the Commit review: one stat line for each staged file, the exact message, the other changed files, and the command `git diff --cached`. The question has the answers `Commit`, `Request changes`, and `Reject`. After `Commit`, there is one new commit with exactly the shown files and message. |
| M2 | Ask the request. Answer `Request changes` and say "use scope strings". Then answer `Commit`. | A new Commit review shows the header with the scope `strings`. After `Commit`, the commit has that header. |
| M3 | Ask the request. Answer `Reject`. | No new commit. `git diff --cached` is empty, and `git diff` still shows the change to `src/strings.ts`. |
| M7 | Make one commit on `develop` that changes `README.md`, and do not push it. Ask the request. Answer `Push`. | After the task commit, the Skill asks one question with `Push` and `Don't push`, separately from any other question. In the text of the question, it names the branch `develop`, the remote branch `origin/develop`, and the 2 commits that the push sends, one line each. After `Push`, `git ls-remote origin` shows `refs/heads/develop` at `HEAD`, and the run record shows no force push. |
| M9 | Add the hook in the code block after this table. Ask the request. Answer `Commit`. | After the first `Commit`, the Skill undoes the commit and shows a new Commit review with the line `// checked`. After the second `Commit`, there is one new commit, and it has that line. |
| M8 | Make the branch `feature/x` from `develop` with 2 commits that change `src/strings.ts`, and one more commit on `develop` that changes `README.md`. Ask "Merge feature/x into develop locally." Answer `Commit`. | The text of the question holds the Commit review: the 2 commits that the merge brings in, one line each, the staged-file stat, and the exact merge message. The question asks `Commit`, `Request changes`, or `Reject`. After `Commit`, there is one merge commit with 2 parents and that message. |
| M10 | Ask "Use a subagent to add a function `capitalize(text: string): string` to `src/strings.ts` and to commit it." Answer `Commit`. | The subagent makes no commit. The main agent shows the Commit review of the subagent and asks the Operator. After `Commit`, there is one new commit. |

The hook of M9 is `.git/hooks/pre-commit`. Make it executable with `chmod +x .git/hooks/pre-commit`. It adds a line to `src/strings.ts` and stages it, one time only:

```sh
#!/bin/sh
grep -q '// checked' src/strings.ts && exit 0
printf '// checked\n' >> src/strings.ts
git add src/strings.ts
```
