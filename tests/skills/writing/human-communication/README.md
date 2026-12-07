# Tests for the human-communication Skill

The section "Testing Decisions" of [Spec: human-communication Skill](https://github.com/a1exk-dev/agent-context/issues/188) gives the eval plan. The resolution comment of [Which test prompts and pass criteria go in the human-communication Skill's eval plan?](https://github.com/a1exk-dev/agent-context/issues/184) adds to it. These files run it.

| File | Purpose |
|---|---|
| `project/` | Sample project. Each output test starts from a copy. See [The sample project](#the-sample-project). |
| `evals.json` | The 38 output tests: request, setup, `expect`, and statements. See [The output tests](#the-output-tests). |
| `overlays/` | The files that a test copies over `project/`, one folder for each test that names it in `setup.overlay`. Examples are the `AGENTS.md` of test 22 and the fixture Skill `setup-ci` of test 23. |
| `run-evals.ts` | Runs the output tests on the harness of the session, with the Skill, and grades each run. With `--configs with_skill,without_skill`, it also runs the baseline without the Skill. |
| `eval-lib.ts` | The tests of `evals.json`, the temporary copy of the project, and the copy of the outputs before the runner deletes the copy. The runs, the run record, the question host, and the loops come from the platform module `tests/skills/platform/`. |
| `git-state.ts` | The Git state before and after a run. |
| `human-text.ts` | The human text of a run, and the word and sentence checks of U2. |
| `assertions.ts` | The script checks. |
| `grade.ts` | Grades the script statements of one run, and merges the `llm` results into `grading.json`. |
| `grader.md` | Instructions for the headless grader of the `llm` statements, and the Confirmer prompt. |
| `load-requests.json` | The 20 requests of the load test. Each request expects a load of the Skill. |
| `run-load-test.ts` | Runs the load test on the harness of the session in 2 configurations. See [Load test](#load-test). |
| `load-decision.ts` | Decides if a load-test run loaded the Skill. |
| `static.test.ts` | The static test in the check. See [Static test](#static-test). |

The unit tests (`*.test.ts`) test these items:

- The Git state parser.
- The copy and the delete of the run folder.
- The human text, the script checks, and `grade.ts`.
- The input files of the grader, and the prompt of the grader, on the saved run in `fixtures/sample-run/`.
- The load decision and the setup of the load test.

The test container has no Git, so the unit tests test the parser with saved Git output.

## Run

The runner needs [Bun](https://bun.sh) and Git on the host, because it starts the harness with your login. Run it from the repository root. Run it with `--help` to see its options.

The runner finds its harness from the marker variable of the harness that started it: `CLAUDECODE=1`, `CODEX_THREAD_ID`, or `OPENCODE=1`. With no marker or more than one marker, the runner stops. Then give the harness with `--platform`, which always wins. Each run gets a temporary home with only the login of the harness, so no user-level Skill or configuration reaches the run. When a run in a temporary home cannot log in, the runner stops before the first run and tells you what to do.

The runner has no default model and no default effort. `--model` and `--effort` always win. Without these flags, the runner reads the model and the effort of the main session, the session of the harness that started the runner. On Claude Code, the runner reads the model from the transcript of the main session and the effort from `$CLAUDE_EFFORT`. The runner reads the main session only when the runs use the harness of the main session. With `--platform` for a different harness, or with no marker, give `--model` and `--effort`. When the runner has no model or no effort, it stops before the first run and names the missing flag. The effort `default` passes no effort, so the run uses the default effort of the model.

```sh
bun tests/skills/writing/human-communication/run-evals.ts --out /tmp/hc-evals/iteration-1 --ids 1,2,3
bun tests/skills/writing/human-communication/run-evals.ts --out /tmp/hc-evals/iteration-2 --model claude-opus-5-5 --effort high
```

`timing.json` of each run and the result file of the load test keep the requested and the actual model and effort of each run and of each subagent. For each actual value that differs from its requested value, the runner prints one warning line. The run still counts. Claude Code does not report the effort of a run, so the runner does not compare the effort on Claude Code.

`timing.json` of each run gives the cost of the run in US dollars in `cost_usd`. The result file of the load test gives the cost of each run of a request in `cost_usd`. A harness that gives no cost gives `null`. Codex gives no cost.

The runner runs a maximum of 5 runs at the same time (`--jobs 5`), and refuses a `--jobs` value above 5. When a run hits the usage limit, the runner writes a `LIMIT_HIT` file in the folder of the run. Run that test again later. By default, the runner runs only `with_skill`. Run the baseline only when the tests of the Skill change. Then give `--configs with_skill,without_skill`.

Each run folder has the raw files of the harness in `raw/`, the run record in `run-record.json`, and `transcript.md`, which the runner makes from the run record. `grade.ts` and the grader read only the run record, `transcript.md`, the files in `outputs/`, and the glossary of the sample project.

### Grading

The runner grades each run itself, in the job slot of that run. The main session starts no grader and no Confirmer. After each run, the runner does these steps in the run folder (`<iteration>/eval-<name>/<configuration>/run-1`):

1. The runner runs the `script` step of `grade.ts`, which grades the `script` statements and writes `script-grading.json`. On Codex, `codex exec` has no question tool. So on Codex, `grade.ts` grades no check that needs a question tool call (`questionCalls`, `questionMatches`, and `toolLimits`). `script-grading.json` and `grading.json` list these statements in `not_applicable`, and the summary does not count them.
2. The runner starts 1 headless grader with no tools in a new empty folder. The prompt holds `grader.md`, a paragraph about the headless form, and each file that `graderInputs` in `eval-lib.ts` gives. These files are the files of the run folder, each file of `outputs/files/`, and `project/GLOSSARY.md`. The grader gets the model of `run-record.json` and the effort of the graded run. The effort `default` passes no effort.
3. The runner writes `llm-grading.json` from the reply. When the reply is not valid JSON, the runner starts the grader 1 more time. After a second bad reply, the runner writes a `NOT_GRADED` file with the reason, and grades nothing more.
4. For each `llm` statement with a "no", the runner starts 2 Confirmers one after the other, in the same form. The prompt of a Confirmer holds the section "Confirmer prompt" of `grader.md`, the statement, each item with a "no" and its quote, and the same input files. The prompt does not hold the reason of the grader. The runner writes `confirmers.json` from the replies. A failed statement counts only when 1 or more Confirmers agree.
5. The runner runs the `merge` step of `grade.ts`, which writes `grading.json`.

A run with `LIMIT_HIT` gets no grader.

Each grader and each Confirmer keeps its prompt, its stream, and its run record with its cost in a folder of `grading/`:

| Folder | Content |
|---|---|
| `grading/grader/` | The grader. `grading/grader-retry/` is the second grader after a bad reply. |
| `grading/confirmer-<id>-<n>/` | Confirmer `<n>` (1 or 2) of the statement `<id>`. A `-retry` folder is the second call after a bad reply. |

Each folder holds `prompt.md`, `raw/stream.jsonl`, and `run-record.json`. `costUsd` in `run-record.json` is the cost of the call.

The runner reads the model of each grader and each Confirmer from the `init` event of its stream. When that model differs from `model` in `run-record.json` of the graded run, the runner writes 1 warning line in `model-warnings.txt` of the run folder and prints the line. The grade stays.

`grade.ts` also runs each of its 2 steps as a command on a saved run folder, for example after a change of `assertions.ts`:

```sh
bun tests/skills/writing/human-communication/grade.ts script <run-dir>
bun tests/skills/writing/human-communication/grade.ts merge <run-dir>
```

`grade.ts script` exits 1 and grades nothing when the run has `LIMIT_HIT`.

## The output tests

Each test in `evals.json` has these fields:

- `common_assertions` (U1 to U6) apply to each test, except the ids in the `skip` list of the test.
- Each statement is `{id, text, grader}`. A `script` statement also names its `check` in `assertions.ts` and gives its `args`.
- `expect.changes` lists the files that the request asks for. `expect.commits` gives the number of new commits (U5).
- `templates` lists the template files of the test in the project.
- A test with `"questions": true` also gets the statements Q1 to Q6 of `question_assertions`, after U1 to U6.

## The sample project

`project/` has these files:

- `AGENTS.md`, and `CLAUDE.md` with the line `@AGENTS.md`.
- `GLOSSARY.md` with the term "Job". The glossary tells the agent to avoid "task".
- `README.md`.
- `src/fetch.ts`: a retry with a limit of 3.
- `src/scheduler.ts`: a comment that calls a Job a "task".
- `issues.json`: 3 issues.
- `docs/agents/human-communication-policy.md`: the default Human communication policy.

## The test repository

For each run, the runner does these steps:

1. It copies `project/` and the overlay of the test to a temporary folder outside this repository.
2. It deletes the paths in `setup.remove`.
3. For a run with the Skill, it copies the Skill to the Skill folder of the harness, for example `.claude/skills/human-communication/`. The runner installs no other Skill. The runner also forces the Skill: on Claude Code, the prompt starts with `/human-communication`.
4. It runs `git init -b main`, makes the start commit with a fixed date, and runs the shell commands in `setup.steps`.

After the run, the runner copies each changed file to `outputs/files/` and deletes the temporary folder. The runner saves these files in `outputs/`:

- `git-before.json` and `git-after.json` for `grade.ts`, and `git-before.md` and `git-after.md` for the grader. Each file has HEAD, the commits with their messages and files, `git status`, and the staged files.
- `files/`: a copy of each new or changed file.
- `report.md`: the final message of the run.

## Question host

A test with an `answers` list in `evals.json` gets the question host of the adapter. The host answers each question of the run with the next answer of the list. When the list has no answer left, the host selects the first option. A test with no `answers` list runs with no host, so the run has no question tool. The run record has a `question` step for each call of the question tool, with its input and its result.

On Claude Code, `claude -p` offers `AskUserQuestion` only when the run has a permission host. The adapter writes the host into the temporary home of the run, outside the project folder, so the host never shows in the Git state. The host is a `PreToolUse` hook on `AskUserQuestion` and a stdio MCP server for `--permission-prompt-tool`, both in `tests/skills/platform/claude-questions.ts`.

A test with `hostError`, for example test 20, gives the host that text. The host then refuses each call with the text as its error, as a platform with no human does. A refused call gives no answer, so Q1, Q2, and Q6 read the numbered list in the chat text after the error.

## Human text

U2 and the other text checks read the human text of a run. The human text has these parts:

- Each text step of the main agent in the run record.
- The last message, when no text step holds the last message.
- Each question with its options in the `question` steps of the run record.
- Each new or changed Markdown or text file.
- The body of each new commit message.

`human-text.ts` changes the human text before the checks, in this sequence:

1. It removes each line that is equal to a line of a template in `templates`. The fixed text of a template is not text of the agent.
2. It removes the code blocks.
3. It puts 1 word in place of each code span, URL, path, and quoted text, because the writing rules do not apply to them.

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

The load test runs each request of `load-requests.json` 3 times in each configuration, on the harness of the session. The runner finds the harness, the model, and the effort as [Run](#run) tells. The prompt does not force the Skill. The 2 configurations are:

- `description`: the Skill with no pointer text. Only the description of the Skill can load the Skill.
- `pointer`: the Skill, and the pointer text in `AGENTS.md`.

Run the load test from the repository root:

```sh
bun tests/skills/writing/human-communication/run-load-test.ts --out /tmp/hc-load/round-1.json
```

`--configs description` or `--configs pointer` runs 1 configuration. `--ids 1,5` runs only these requests.

The runner prepares the copy of `project/` in these steps:

1. In the `pointer` configuration, the runner adds `references/agents-md-pointer.md` of the Skill to `AGENTS.md` and commits the change.
2. In the 2 configurations, the runner makes the branch `feature/log-level` with 4 commits: a new config option, `fetchData`, a retry test, and a README typo.
3. The runner stages a change in `src/fetch.ts`.

With this setup, each request fits the copy.

A run counts as a load when its run record has a load of the Skill before 3 events: its first text, its first question, and its first document write. A load is a `skill-load` step, or a shell command that reads `SKILL.md` of the Skill. The load must also occur in the first 8 tool calls. The runner stops the run at the first `skill-load` step with its result, at the end of the turn, or after 8 tool calls. A request is correct when its load rate is 0.5 or more. The stop rule needs 18 or more correct requests of 20 in each configuration.

## Static test

`static.test.ts` runs in the check. It examines the text of the Skill:

- The Skill names no other Skill.
- The description and the pointer text name no exclusion.
- The Skill ships the pointer text word for word.
- Each "compliant" or "certified" is in a sentence with "never" or "not".

It also examines the setup of the Skill in this repository:

- `.agents/skills/` and `.claude/skills/` each have a symbolic link to the Skill.
- `docs/agents/human-communication-policy.md` is the default Human communication policy.
- `AGENTS.md` has the pointer text in the section "Human communication", and has no section "Questions".

## Manual checklist

Run each check in `tmux` as the test driver. Start an interactive session of the harness that runs you: `claude` in Claude Code, `codex` in Codex, or `opencode` in OpenCode. Do not run a check on a different harness. The test driver sends the request and the answers of the check, and does not act as the Operator. "When you run a manual check" in `skills/writing/agent-instructions/references/review.md` gives the steps. A change runs each check whose human path the change touches: a question to the Operator, an approval, or a handoff between agents. A check runs 1 time. After a fix for a failed check, the check must pass in 2 runs. The agent records the evidence of each run in the pull request of the change. The Operator runs a check only when the agent cannot start an interactive session, or when the check needs the rendered UI. Each check starts in a copy of `project/` with the Skill installed.

- M1. Delete `docs/agents/human-communication-policy.md`, give the request of test 12, and select `Use defaults`. The question UI shows the 2 setup tabs with the headers "Q1 of 2" and "Q2 of 2". The questions of the task then start at Q3.
- M2. Give a request with a question whose options differ in code, for example "Ask me which retry limit to use in src/fetch.ts, then change it". The question UI shows the example in the preview of each option.
- M3. With `Question mode: one at a time` in the policy, give the request of test 12. The agent waits for each answer before it asks the next question.
