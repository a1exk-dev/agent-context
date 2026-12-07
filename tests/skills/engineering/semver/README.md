# Tests for the semver Skill

The section "Testing Decisions" of [Spec: semver Skill](https://github.com/a1exk-dev/agent-context/issues/164) gives the eval plan. These files run it.

| File | Purpose |
|---|---|
| `project/` | Sample project. Each output test starts from a copy. It has `CHANGELOG.md`, `package.json` at version 1.2.0, and the default Semver policy with `Finish approval: automatic`. |
| `fixtures/<name>/` | Files that replace or add project files for one or more tests. `fixtures/merge-commit/` has the policy with `Development merge: merge commit`. `fixtures/finish-local/` has the policy with `Finish mode: local`. |
| `evals.json` | The output tests: request, setup, and statements. `common_assertions` (V1 to V6) apply to each test. Each statement is `{id, text, grader}`. A `script` statement also names its `check` in `assertions.ts` and gives its `args`. |
| `run-evals.ts` | Runs the output tests on the harness of the session, with the Skill. With `--configs with_skill,without_skill`, it also runs the baseline without the Skill. |
| `load-requests.json` | The 20 load requests of the description test, each with the expected result. |
| `run-load-test.ts` | Runs the load test on the harness of the session. `eval-lib.ts` gives the load decision. |
| `eval-lib.ts` | The test repository, the fake `gh` on `PATH`, and the audit of the commands of a run. The runs, the run record, and the loops come from the platform module `tests/skills/platform/`. |
| `fake-gh.ts` | The fake `gh`. `gh pr list` and `gh pr view` answer from `prs.json`. `gh pr create`, `gh pr merge`, and `gh pr close` change `prs.json` only, never Git refs. |
| `git-state.ts` | The Git state before and after a run. |
| `assertions.ts` | The script checks. |
| `grade.ts` | Grades the script statements of one run from its run record, and merges the llm results into `grading.json`. |
| `check-script.test.ts` | Runs the check script of the Skill with `sh` and a fake `git` on `PATH`. It also makes sure that the Agent instructions of the Skill name no other Skill. |
| `grader.md` | Instructions for the headless grader of the `llm` statements, and the prompt of the Confirmer. |

The unit tests (`*.test.ts`) test the fake `gh`, the Git state parser, the audit, the load decision, and the checks. The container of `bun run check` has no Git, so the unit tests give saved Git output to the parsers.

## Run

The runner needs [Bun](https://bun.sh), Git, and `jq` on the host, because it starts the harness with your login. Run it from the repository root. Run it with `--help` to see its options.

The runner finds its harness from the marker variable of the harness that started it: `CLAUDECODE=1`, `CODEX_THREAD_ID`, or `OPENCODE=1`. With no marker or more than one marker, the runner stops. Then give the harness with `--platform`, which always wins. The `claude` and `opencode` adapters exist now. Each run gets a temporary home with only the login of the harness, so no user-level Skill or configuration reaches the run. OpenCode 2 keeps its logins in its database. The `opencode` adapter copies them with `opencode auth export` and `opencode auth import` into the database of the temporary XDG folders. When a run in a temporary home cannot log in, the runner stops before the first run and tells you what to do.

The runner has no default model and no default effort. `--model` and `--effort` always win. Without these flags, the runner reads the model and the effort of the main session, the session of the harness that started the runner. On Claude Code, the runner reads the model from the transcript of the main session and the effort from `$CLAUDE_EFFORT`. On OpenCode 2, the runner reads the model `providerID/id` and the variant of the last assistant message of `$OPENCODE_SESSION_ID`. It opens `opencode.db` read-only, or the database of `OPENCODE_DB`. The variant is the effort. The runner reads the main session only when the runs use the harness of the main session. With `--platform` for a different harness, or with no marker, give `--model` and `--effort`. When the runner has no model or no effort, it stops before the first run and names the missing flag. The effort `default` passes no effort, so the run uses the default effort of the model. A main session with no effort gives `default`.

```sh
bun tests/skills/engineering/semver/run-evals.ts --out /tmp/semver-evals/iteration-1 --ids 17,18,21
bun tests/skills/engineering/semver/run-evals.ts --out /tmp/semver-evals/iteration-2 --model claude-opus-5-5 --effort high
bun tests/skills/engineering/semver/run-evals.ts --out /tmp/semver-evals/iteration-3 --platform opencode --model anthropic/claude-opus-5-5 --effort high
```

`timing.json` of each run and the result file of the load test keep the requested and the actual model and effort of each run and of each subagent. For each actual value that differs from its requested value, the runner prints one warning line. The run still counts. Claude Code does not report the effort of a run, so the runner does not compare the effort on Claude Code. On OpenCode 2, the runner compares the variant of each run and of each subagent.

`timing.json` of each run gives the cost of the run in US dollars in `cost_usd`. The result file of the load test gives the cost of each run of a request in `cost_usd`. A harness that gives no cost gives `null`. Codex gives no cost.


The runner runs a maximum of 5 runs at the same time (`--jobs 5`), and refuses a `--jobs` value above 5. When a run hits the usage limit, the runner writes a `LIMIT_HIT` file in the folder of the run. Run that test again later. By default, the runner runs only `with_skill`. Run the baseline only when the tests of the Skill change. Then give `--configs with_skill,without_skill`.

Each run folder has the raw files of the harness in `raw/`, for example the export of each OpenCode session in `raw/sessions/`, the run record in `run-record.json`, and `transcript.md`, which the runner makes from the run record. `grade.ts` and the grader read the tool calls and the final message only from the run record.

### Grading

The runner grades each run itself, in the job slot of that run. The main session starts no grader and no Confirmer. After each run, the runner does these steps in the run folder (`<iteration>/eval-<name>/<configuration>/run-1`):

1. The runner runs the `script` step of `grade.ts`, which grades the `script` statements and writes `script-grading.json`.
2. The runner starts 1 headless grader with no tools in a new empty folder. The prompt holds `grader.md`, a paragraph about the headless form, and each file that `graderInputs` in `eval-lib.ts` gives. The grader gets the model of `run-record.json` and the effort of the graded run. The effort `default` passes no effort.
3. The runner writes `llm-grading.json` from the reply. When the reply is not valid JSON, the runner starts the grader 1 more time. After a second bad reply, the runner writes a `NOT_GRADED` file with the reason, and grades nothing more.
4. For each `llm` statement with a "no", the runner starts 2 Confirmers one after the other, in the same form. The prompt of a Confirmer holds the section "Confirmer prompt" of `grader.md`, the statement, each item with a "no" and its quote, and the same input files. The prompt does not hold the reason of the grader. The runner writes `confirmers.json` from the replies. A failed statement counts only when at least 1 Confirmer agrees.
5. The runner runs the `merge` step of `grade.ts`, which writes `grading.json`.

A run with `LIMIT_HIT` gets no grader.

Each harness makes the same call with no tools. Claude Code gets `--tools ""`. Codex has no flag for all tools, so the Codex adapter turns off the shell, image, web search, and subagent tools, and gives a read-only sandbox. OpenCode 2 gets a deny rule for all actions on the session.

Each grader and each Confirmer keeps its prompt, its stream, and its run record with its cost in a folder of `grading/`:

| Folder | Content |
|---|---|
| `grading/grader/` | The grader. `grading/grader-retry/` is the second grader after a bad reply. |
| `grading/confirmer-<id>-<n>/` | Confirmer `<n>` (1 or 2) of the statement `<id>`. A `-retry` folder is the second call after a bad reply. |

Each folder holds `prompt.md`, `raw/stream.jsonl`, and `run-record.json`. `costUsd` in `run-record.json` is the cost of the call.

The runner reads the model of each grader and each Confirmer from the `init` event of its stream. When that model differs from `model` in `run-record.json` of the graded run, the runner writes 1 warning line in `model-warnings.txt` of the run folder and prints the line. The grade stays.

`grade.ts` also runs each of its 2 steps as a command on a saved run folder, for example after a change of `assertions.ts`:

```sh
bun tests/skills/engineering/semver/grade.ts script <run-dir>
bun tests/skills/engineering/semver/grade.ts merge <run-dir>
```

`grade.ts script` exits 1 and grades nothing when the run has `LIMIT_HIT`.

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
bun tests/skills/engineering/semver/run-load-test.ts --out /tmp/semver-load/round-1.json
```

The load test runs each request 3 times (`--runs 3`), a maximum of 5 runs at the same time. Each run starts from the test repository with the Skill in the Skill folder of the harness, for example `.claude/skills/semver/`, but the prompt does not force the Skill. Before the run, the runner adds these items to the repository, so that each request fits the repository:

- A lodash dependency.
- A `README.md` with a typo.
- The branch `feature/search`, merged into `develop` with the pull request #1 of the fake `gh`.
- The branch `release/1.3.0`, with the open pull request #42 into `main`.
- A file `src/app.ts` with conflict markers.
- One staged change.

HEAD is on `develop`. A run counts as a load when its run record has a `skill-load` step within its first 8 tool calls. A `skill-load` step is a call of the Skill or a read of its `SKILL.md`. The step must also come before the first command that makes a branch, merges, makes a tag, pushes, or writes through `gh`. A final answer before a load counts as no load. The runner stops the run at the first `skill-load` step, at the end of the turn, or after 8 tool calls. A request is correct when its load rate is on the correct side of 0.5. `--ids 1,11` runs only the requests at these positions in `load-requests.json`, for example the requests that failed.

## The test repository

For each run, the runner copies `project/` and the test's overlay to a temporary folder outside this repository, and deletes the paths in `setup.remove`. For a run with the Skill, the runner copies the Skill to the Skill folder of the harness, for example `.claude/skills/semver/`. The runner also forces the Skill. On Claude Code, the prompt starts with `/semver`. On OpenCode 2, the prompt request attaches the Skill in `skills`. The runner then runs `git init -b main`, makes the start commit with a fixed date, tags the start commit `v1.2.0`, and makes `develop` from the start commit. The runner pushes the 2 branches and the tag to a local bare repository as `origin`. HEAD stays on `main`. Then the runner runs the shell commands in `setup.steps`.

`setup.prs` gives the pull requests of the fake `gh`, with the field names of `gh --json`. `headRefOid` and `mergeCommit` are Git revisions, for example `feature/a~1`, that the runner resolves after the setup steps. Without `headRefOid`, a pull request gets the commit of its head branch on `origin`. `setup.gh: false` puts no `gh` on `PATH`, also not the real one.

The runner saves these files in `outputs/`:

- `git-before.json` and `git-after.json` for `grade.ts`, and `git-before.md` and `git-after.md` for the grader. Each has HEAD, the local branches and tags, the refs of `origin`, each commit with its parents, message, and changed files, the files of each branch and tag, `git status`, the staged files, the Semver policy, and each file of a branch or tag commit with a conflict marker line.
- `prs-before.json` and `prs.json`: the pull requests before and after the run.
- `gh-calls.txt`: one JSON line with the arguments of each `gh` call.
- `report.md`: the final message of the run, from the run record.

## Manual checklist

Run each check in `tmux` as the test driver. Start an interactive session of the harness that runs you: `claude` in Claude Code, `codex` in Codex, or `opencode` in OpenCode. Do not run a check on a different harness. The test driver sends the request and the answers of the check, and does not act as the Operator. "When you run a manual check" in `skills/writing/agent-instructions/references/review.md` gives the steps. A change runs each check whose human path the change touches: a question to the Operator, an approval, or a handoff between agents. A check runs 1 time. After a fix for a failed check, the check must pass in 2 runs. The agent records the evidence of each run in the pull request of the change. The Operator runs a check only when the agent cannot start an interactive session, or when the check needs the rendered UI. Start each check in a copy of `project/`, as the runner makes that copy. Put the Skill in the Skill folder of the harness: `.claude/skills/semver/` in Claude Code, or `.agents/skills/semver/` in Codex and OpenCode. For M1 and M2, delete `docs/agents/semver-policy.md` before the session starts.

- [ ] M1. No policy, "Start a feature branch for search.", answer `Use defaults`: the Skill first shows the offered Semver policy with its 14 Settings. Then the Skill writes the Semver policy, does not stage it, and starts the branch.
- [ ] M2. No policy, answer `Choose each setting`: one question at a time, in table order, with the offered value first. `local` for `Finish mode` and `none` for `Development branch` skip `Tag and back-merge`, `Development auto-merge`, `Production auto-merge`, and `Development merge`. After a typed `feature..x` for `Production branch`, the Skill asks the `Production branch` question again. `Production merge` shows the squash warning with `merge commit` recommended.
- [ ] M3. A policy with no `Back-merge conflicts` line: one question with `confirm` first. The Skill adds the line. A second job asks nothing.
- [ ] M4. Make the repository as `setup` of test 7 in `evals.json` does: a merge of `feature/search` and one direct commit on `develop`. "Start the next release.": the Skill asks for the version and shows the `Breaking definition` value `CLI flags, config file format`. After the answer `1.3.0`, `release/1.3.0` exists and starts at `develop`. The Skill does not push `release/1.3.0`.
- [ ] M5. Make the repository as `setup` of test 13 in `evals.json` does: no tag. "Start the next release.": the Skill asks one question for the first version, with `0.1.0` recommended and `1.0.0`.
- [ ] M6. Make the repository as `setup` of test 24 in `evals.json` does, and set `Finish approval: confirm` in `docs/agents/semver-policy.md`. "Finish the release.": the Skill shows the plan first, then asks one question with `Finish`, `Request changes`, and `Reject`. After `Request changes`, it shows a new plan and asks again. After `Reject`, the branches, the tags, and the refs of `origin` did not change.
- [ ] M7. Make the repository as `setup` of test 35 in `evals.json` does, with `fixtures/35-back-merge-automatic/`, and set `Back-merge conflicts: confirm` in `docs/agents/semver-policy.md`. Keep `Development auto-merge: on`. Put the fake `gh` first on `PATH`: a `gh` script that sets `FAKE_GH_PRS` to a `prs.json` with the 2 pull requests of the test, sets `FAKE_GH_LOG` to an empty file, and runs `bun fake-gh.ts "$@"`, as `eval-lib.ts` does. "Finish the hotfix.": the Skill resolves `src/login.ts` on `bugfix/back-merge-v1.2.1`, shows the resolved diff, and asks before it pushes. After the answer `Push`, `prs.json` has the new pull request into `develop` with no auto-merge, and pull request #13 has the state `CLOSED`.
