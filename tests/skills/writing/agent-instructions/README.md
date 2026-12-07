# Tests for the agent-instructions Skill

Section 12 "Eval plan" of [Spec: agent-instructions skill](https://github.com/a1exk-dev/agent-context/issues/17) gives the eval plan. These files run it.

| File | Purpose |
|---|---|
| `project/` | Sample project. Each output test starts from a copy. |
| `fixtures/<test>/` | Files that replace project files for one test. |
| `evals.json` | The 10 output tests: request, setup, statements, and known mistakes. Each statement is `{id, text, grader}`, and `grader` is `script`, `llm`, or `advisory`. `no_subagents: true` denies the subagent tool in the runs of test 10. |
| `grade.ts` | The grade script. It grades the `script` statements of one run from its run record and merges the LLM results into `grading.json`. `grade.test.ts` tests it with run records that the adapters make from Claude Code and OpenCode 2 transcripts. |
| `assertions.ts` | The `script` statement checks by id, and the lists that the LLM grader examines. |
| `process.ts` | The process statements [3a], [3c], and [10.2], and the review statements [1], [2], and [4]. See [The review statements](#the-review-statements). |
| `load-requests.json` | The 20 load-test requests, each with the expected result. |
| `run-evals.ts` | Runs the output tests on the harness of the session, with the Skill. With `--configs with_skill,without_skill`, it also runs the baseline without the Skill. |
| `run-load-test.ts` | Runs the load test on the harness of the session. It gives the load decision. |
| `eval-lib.ts` | The test project, the text after the request of an output-test run, the output files that `grade.ts` reads, and the input files of the grader in `graderInputs`. `eval-lib.test.ts` tests the text, the load decision, and the input files of the grader. The runs, the run record, and the loops come from the platform module `tests/skills/platform/`. |
| `grader.md` | Instructions for the headless grader that checks the `llm` and `advisory` statements, and the Confirmer prompt. |
| `check-script.test.ts` | The unit tests of `scripts/check.ts` of the Skill. |

## Run

The runners need [Bun](https://bun.sh) and Git on the host, because they start the harness with your login. Run them from the repository root. Run a script with `--help` to see its options.

The runner finds its harness from the marker variable of the harness that started it: `CLAUDECODE=1`, `CODEX_THREAD_ID`, or `OPENCODE=1`. With no marker or more than one marker, the runner stops. Then give the harness with `--platform`, which always wins. The `claude`, `codex`, and `opencode` adapters exist. Each run gets a temporary home with only the login of the harness, so no user-level Skill or configuration reaches the run. When a run in a temporary home cannot log in, the runner stops before the first run and tells you what to do. The README of the git-commit tests, `tests/skills/engineering/git-commit/README.md`, tells how each adapter copies the login.

The runner has no default model and no default effort. `--model` and `--effort` always win. Without these flags, the runner reads the model and the effort of the main session, the session of the harness that started the runner:

| Harness | Model | Effort |
|---|---|---|
| Claude Code | The transcript of the main session | `$CLAUDE_EFFORT` |
| Codex | `model` of the last `turn_context` line of the rollout file of `$CODEX_THREAD_ID` in `${CODEX_HOME:-~/.codex}/sessions/` | `effort` of the same line |
| OpenCode 2 | `providerID/id` of the last assistant message of `$OPENCODE_SESSION_ID` in `opencode.db`, or in the database of `OPENCODE_DB`. The runner opens the database read-only. | The variant of the same message |

The runner reads the main session only when the runs use the harness of the main session. With `--platform` for a different harness, or with no marker, give `--model` and `--effort`. When the runner has no model or no effort, it stops before the first run and names the missing flag. The effort `default` passes no effort, so the run uses the default effort of the model. A main session with no effort gives `default`.

```sh
bun tests/skills/writing/agent-instructions/run-evals.ts --out /tmp/ai-evals/iteration-1
bun tests/skills/writing/agent-instructions/run-evals.ts --out /tmp/ai-evals/iteration-2 --ids 1,10 --configs with_skill,without_skill
bun tests/skills/writing/agent-instructions/run-evals.ts --out /tmp/ai-evals/iteration-3 --platform opencode --model anthropic/claude-opus-5-5 --effort high
bun tests/skills/writing/agent-instructions/run-load-test.ts --out /tmp/ai-evals/iteration-1/load-test.json
```

`timing.json` of each run and the result file of the load test keep the requested and the actual model and effort of each run and of each subagent. For each actual value that differs from its requested value, the runner prints one warning line. The run still counts. Claude Code does not report the effort of a run, so the runner does not compare the effort on Claude Code.

`timing.json` of each run gives the cost of the run in US dollars in `cost_usd`. The result file of the load test gives the cost of each run of a request in `cost_usd`. A harness that gives no cost gives `null`. Codex gives no cost.

Each script runs a maximum of 5 runs at the same time (`--jobs 5`), and refuses a `--jobs` value above 5. When an output run hits the usage limit, the runner writes a `LIMIT_HIT` file in the folder of the run. When an output run ends with an error or a timeout, the runner writes an `INCOMPLETE` file. When a load-test run hits the usage limit, the load test stops with an error. Run that test again later.

By default, the runner runs only `with_skill`. Run the baseline only when the tests of the Skill change. Then give `--configs with_skill,without_skill`.

Each run folder has the raw files of the harness in `raw/`, the run record in `run-record.json`, and `transcript.md`, which the runner makes from the run record. `grade.ts` and the grader read the tool calls and the final message only from the run record. Use a new output folder for each new run, so that old records do not count as new results.

### Grading

The runner grades each run itself, in the job slot of that run. The main session starts no grader and no Confirmer. After each run, the runner does these steps in the run folder (`<iteration>/eval-<name>/<configuration>/run-1`):

1. The runner runs the `script` step of `grade.ts`, which grades the `script` statements and writes `script-grading.json` with the lists for the LLM grader.
2. The runner starts 1 headless grader with no tools in a new empty folder. The prompt holds `grader.md`, a paragraph about the headless form, and each file that `graderInputs` in `eval-lib.ts` gives: the run files, each file in `outputs/files/`, and `CONTEXT.md` of the project as the run left it, for statement [9b]. The grader gets the model of `run-record.json` and the effort of the graded run. The effort `default` passes no effort.
3. The runner writes `llm-grading.json` from the reply. When the reply is not valid JSON, the runner starts the grader 1 more time. After a second bad reply, the runner writes a `NOT_GRADED` file with the reason, and grades nothing more.
4. For each `llm` statement with a "no", the runner starts 2 Confirmers one after the other, in the same form. An `advisory` statement gets no Confirmer. The prompt of a Confirmer holds the section "Confirmer prompt" of `grader.md`, the statement, each item with a "no" and its quote, and the same input files. The prompt does not hold the reason of the grader. The runner writes `confirmers.json` from the replies. A failed statement counts only when 1 or more Confirmers agree.
5. The runner runs the `merge` step of `grade.ts`, which writes `grading.json`. Its summary counts the `script` and `llm` statements. The summary shows the `advisory` statements but does not count them.

A run with `LIMIT_HIT` or `INCOMPLETE` gets no grader. Run that test again later.

Each grader and each Confirmer keeps its prompt, its stream, and its run record with its cost in a folder of `grading/`:

| Folder | Content |
|---|---|
| `grading/grader/` | The grader. `grading/grader-retry/` is the second grader after a bad reply. |
| `grading/confirmer-<id>-<n>/` | Confirmer `<n>` (1 or 2) of the statement `<id>`. A `-retry` folder is the second call after a bad reply. |

Each folder holds `prompt.md`, `raw/stream.jsonl`, and `run-record.json`. `costUsd` in `run-record.json` is the cost of the call.

The runner reads the model of each grader and each Confirmer from the `init` event of its stream. When that model differs from `model` in `run-record.json` of the graded run, the runner writes 1 warning line in `model-warnings.txt` of the run folder and prints the line. The grade stays.

`grade.ts` also runs each of its 2 steps as a command on a saved run folder, for example after a change of `assertions.ts`:

```sh
bun tests/skills/writing/agent-instructions/grade.ts script <run-dir>
bun tests/skills/writing/agent-instructions/grade.ts merge <run-dir>
```

`grade.ts script` exits 1 and grades nothing when the run has `LIMIT_HIT` or `INCOMPLETE`.

## The test repository

The runner copies `project/` to a temporary folder outside this repository. Thus the `AGENTS.md` and `CLAUDE.md` of this repository do not load. The runner also does these steps:

- It gives each run its own empty `TMPDIR` next to that copy. The paths of the copy and of the `TMPDIR` are real paths, so they agree with the paths in the prompts of the run. On macOS, `/var` is a symbolic link to `/private/var`.
- The run makes its round folder with `mktemp -d`. On Linux, `mktemp -d` makes the round folder in the `TMPDIR`. On macOS, `mktemp -d` ignores `TMPDIR` and makes the round folder in the temporary folder of the user. The round folder holds the copy of each file at the start of each reader-test round, the reader reports, and the closed lists.
- After the run, the runner copies the `TMPDIR` to `outputs/tmp/`. The runner also finds each folder that a `mktemp -d` command of the run made outside the `TMPDIR`, and copies it to `outputs/rounds/<n>/`. `timing.json` gives the paths of these folders in `round_dirs`. `grade.ts` uses these copies to check the vote of each reader-test round for [3a].
- For a run with the Skill, the runner copies the Skill to the Skill folder of the harness, for example `.claude/skills/agent-instructions/`, and forces the Skill. On Claude Code, the prompt starts with `/agent-instructions`. On Codex, the prompt starts with the link `[$agent-instructions](<absolute path of SKILL.md>)`. On OpenCode 2, the prompt request attaches the Skill in `skills`. The runner also adds `OUTPUT_TEST` of `eval-lib.ts` after the request.
- For test 10, the runner denies the subagent tool. Claude Code gets `--disallowedTools Agent`. Codex gets `-c features.multi_agent=false`. OpenCode 2 gets a deny rule for the `subagent` tool.

`OUTPUT_TEST` tells the run to do the reader test with its vote, as `references/review.md` tells you. For a list file, for example `CONTEXT.md` in test 04 and `MEMORY.md` in test 05, `review.md` skips the reader test, and statement [3d] examines the skip. `OUTPUT_TEST` also tells the run to skip the review rounds of the self-check. Thus the run starts no loading, ASD-STE100, or ISO 24495-1 reviewer, and no Confirmer for these reviewers. The output tests then check how well the Skill does its job, for a small part of the tokens of a full self-check.

## The review statements

`process.ts` sorts each subagent by the `Check class:` line of its prompt. It reads the `subagent` steps of the run record. The message, the start, and the end of each tool step give the sequence of the starts, the reports, and the file changes. `evals.json` no longer has the statements [1], [2], or [4], because the runs skip the review rounds. See [Eval matrix: no reviewer rounds, only the Skill's job and the reader test](https://github.com/a1exk-dev/agent-context/issues/211). `grade.ts` still grades these statements in a recorded run whose `eval_metadata.json` has them.

## The budget of a change

The budget of a change to an Agent instruction is a number of rounds and test runs. "When a blocking problem stays open at a limit" in `references/review.md` of the Skill gives the limits: 2 review rounds, 2 reader-test rounds, 1 fix for a failed output test or manual check, 2 runs of an output test, and 3 runs of a manual check. Statement [4] fails a recorded run with more than 2 review rounds or more than 2 reader-test rounds. The agent does not measure tokens. This table gives the Operator an estimate. See [Which round limits and token budget does a change get?](https://github.com/a1exk-dev/agent-context/issues/255).

| Check | Tokens | Source | Model and effort |
|---|---|---|---|
| 1 reviewer | about 115K | #248: 9 reviewers, about 1.03M | not recorded |
| 1 Confirmer | about 44K | #248: 8 Confirmers, about 0.35M | not recorded |
| 1 review round of 1 file | max about 0.75M | 3 reviewers and max 9 Confirmers | not recorded (from #248) |
| Each more file in a review round | about 0.35M | 3 reviewers: one of each class for each file (#313) | not recorded (from #248) |
| 1 reader-test round | max about 0.4M | 3 readers and max 6 Confirmers, a reader counted as about 50K | not recorded (from #248) |
| 1 output-test run | about 2.7M | #211 matrix: 27.3M for 10 runs, graders not counted | `claude-opus-5-5` on Claude Code, default effort: the runner gave no effort flag |
| 1 manual check run | no data | The implementation work records the cost of the first runs | no data |

A different model or effort can use a different number of tokens for the same check.

Example: a change of 1 file that touches 1 output test and no manual check costs at most about 2 × 0.75M + 2 × 0.4M + 2 × 2.7M = 7.7M tokens. Most changes pass round 1 and cost much less.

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
bun tests/skills/writing/agent-instructions/run-load-test.ts --out /tmp/ai-evals/load-test.json
```

The load test checks only the description of the Skill. Each request runs 3 times (`--runs 3`) in a copy of `project/` with the Skill in the Skill folder of the harness. The prompt does not force the Skill.

A load-test run counts as a load when its run record has a `skill-load` step in its first 8 tool calls. A `skill-load` step is a call of the Skill or a read of its `SKILL.md`. The runner stops the run at the first `skill-load` step, at the end of the turn, or after 8 tool calls. `--ids 1,11` runs only the requests at these positions in `load-requests.json`, for example the requests that failed. A request that expects a load is correct when its load rate is 0.5 or more. A request that expects no load is correct when its load rate is less than 0.5.
