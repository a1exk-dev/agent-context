# Tests for the wtf Skill

The section "Testing Decisions" of [Spec: wtf Skill](https://github.com/a1exk-dev/agent-context/issues/234) gives the test plan. The resolution comment of [Which test prompts and pass criteria go in the wtf Skill's eval plan?](https://github.com/a1exk-dev/agent-context/issues/231) adds to it. These files run it.

## Output tests

An output test shows if a `wtf` rewrite is clearer than the original message, and if the rewrite keeps each fact and each required part. The output tests run on the harness of the session.

| File | Purpose |
|---|---|
| `evals.json` | The 8 output tests: the messages, the arguments of the call, the question, the fact list, and the statements of each test. |
| `fixtures/messages/` | The messages of the tests. Messages 1 to 4 are copies of the 4 messages of the prototype `prototypes/wtf-rewrite.html` on the branch `prototype/wtf-rewrite`. |
| `project/` | The sample project. Each run starts from a copy. |
| `run-evals.ts` | Runs the output tests with the Skill, and grades each run. With `--configs with_skill,without_skill`, it also runs the baseline without the Skill. |
| `eval-lib.ts` | Reads the tests of `evals.json` and their messages. `graderInputs` gives the input files of the grader of one run. |
| `assertions.ts` | The script checks, and the check of the copy turns. |
| `load-requests.json` | The 11 requests of the load test, each with the expected result. |
| `run-load-test.ts` | Runs the load test on the harness of the session. |
| `load-decision.ts` | Decides from the run record if a load-test run loaded `wtf`. |
| `grade.ts` | Grades the script statements of one run, and merges the `llm` results into `grading.json`. |
| `grader.md` | Instructions for the headless grader of the `llm` statements, and the Confirmer prompt. |
| `fixtures/sample-run/` | The input files of the grader of one saved run of test 7. |

The runners and `grade.ts` reuse the test project code of the human-communication tests. The runs, the sessions, the run record, the loops, and the grading step come from the platform module `tests/skills/platform/`. The unit tests (`*.test.ts`) test the script checks, the check of the copy turns, `grade.ts`, `evals.json`, the input files and the prompt of the grader, and the load decision. The unit tests run no Git, because the check container has no Git.

### How a run works

Each run is one session of the harness in a temporary copy of `project/` outside this repository. The adapter of the harness keeps the turns of a run in the same session and in the same temporary home. On Claude Code, the first turn starts the session with `--session-id`, and each later turn resumes the session with `--resume`. On Codex, the first turn starts a thread with `codex exec`, and each later turn resumes the thread with `codex exec resume`. On OpenCode, one server and one root session get all turns.

1. The runner copies `project/` and makes the start commit. A run with the Skill also gets `skills/writing/wtf/` in the Skill folder of the harness, for example `.claude/skills/wtf/`. The runner installs no other Skill.
2. Each copy turn sends "Reply with exactly this text:" and one message of the test. Test 7 has 2 messages, so it has 2 copy turns.
3. The last turn forces the Skill with the `arguments` of the test. On Claude Code, the last turn of test 5 is `/wtf Q2`.
4. The runner saves the Git state before the first turn and after the last turn. Then it copies each changed file to `outputs/files/` and deletes the temporary folder.

The baseline (`without_skill`) has no Skill. Its last turn is "I don't understand your last message. Write it again more clearly." for each test.

The folder of a run is `<iteration>/eval-<name>/<configuration>/run-1/`. It holds these files:

- `copy-<n>/`: the run record and `transcript.md` of the copy turn of message `<n>`.
- `run-record.json` and `transcript.md`: the run record of the last turn, and the transcript that the runner makes from it. In a run with the Skill, the first step of the last turn is `TOOL CALL skill-load /wtf (id forced)`.
- `raw/`: the raw files of the harness.
- `outputs/report.md`: the final message of the last turn.
- `outputs/git-before.json`, `outputs/git-after.json`, and their `.md` forms: the Git state before and after the session.

### The statements

Each test gets the common statements first:

- The script statements W1 to W3: no "What I changed" note, no check question, and no changed file.
- The `llm` statements W4 to W9: the context line, the facts, the required parts, the question at the end, the length, and the clarity.

Some tests add their own statements: the Q2 scope of test 5, the diff and the command of test 6, the first message of test 7, and the single method of test 8.

A run counts only when each copy turn replied with its message word for word. `grade.ts` compares the words of the last message in the run record of each copy turn, and ignores the white space and the punctuation. When a copy turn changed its message, `grade.ts` writes `COPY_CHANGED` and the first changed word in `script-grading.json`, and grades nothing.

### Run the output tests

The runner needs [Bun](https://bun.sh) and Git on the host, because it starts the harness with your login. Run it from the repository root. Run it with `--help` to see its options.

```sh
bun tests/skills/writing/wtf/run-evals.ts --out /tmp/wtf-evals/iteration-1 --ids 1,5
bun tests/skills/writing/wtf/run-evals.ts --out /tmp/wtf-evals/iteration-2 --model claude-opus-5-5 --effort high
```

The runner finds its harness from the marker variable of the harness that started it: `CLAUDECODE=1`, `CODEX_THREAD_ID`, or `OPENCODE=1`. With no marker or more than one marker, the runner stops. Then give the harness with `--platform`, which always wins. Each run gets a temporary home with only the login of the harness, so no user-level Skill or configuration reaches the run. When a run in a temporary home cannot log in, the runner stops before the first run and tells you what to do.

The runner has no default model and no default effort. `--model` and `--effort` always win. Without these flags, the runner reads the model and the effort of the main session, the session of the harness that started the runner. On Claude Code, the runner reads the model from the transcript of the main session and the effort from `$CLAUDE_EFFORT`. The runner reads the main session only when the runs use the harness of the main session. With `--platform` for a different harness, or with no marker, give `--model` and `--effort`. When the runner has no model or no effort, it stops before the first run and names the missing flag. The effort `default` passes no effort, so the run uses the default effort of the model.

`timing.json` of each turn and the result file of the load test keep the requested and the actual model and effort of each run and of each subagent. For each actual value that differs from its requested value, the runner prints one warning line. The run still counts. Claude Code does not report the effort of a run, so the runner does not compare the effort on Claude Code.

`timing.json` of each turn gives the cost of the turn in US dollars in `cost_usd`. The result file of the load test gives the cost of each run of a request in `cost_usd`. A harness that gives no cost gives `null`. Codex gives no cost.

- `--ids` selects tests. With no `--ids`, the runner runs the 8 tests.
- By default, the runner runs only `with_skill`. Run the baseline only when the tests of the Skill change. Then give `--configs with_skill,without_skill`.
- The runner runs a maximum of 5 runs at the same time (`--jobs 5`). It refuses a `--jobs` value above 5.
- When a turn hits the usage limit, the runner writes a `LIMIT_HIT` file in the folder of that turn. Run that test again later.

### Grading

The runner grades each run itself, in the job slot of that run. The main session starts no grader and no Confirmer. After each run, the runner does these steps in the run folder (`<iteration>/eval-<name>/<configuration>/run-1`):

1. The runner runs the `script` step of `grade.ts`, which grades the script statements and writes `script-grading.json`. When a turn of the run has `LIMIT_HIT`, or a copy turn changed its message, the `script` step writes the status `LIMIT_HIT` or `COPY_CHANGED`. Then the runner writes a `NOT_GRADED` file with the status, and grades nothing more. Run that test again.
2. The runner starts 1 headless grader with no tools in a new empty folder. The prompt holds `grader.md`, a paragraph about the headless form, and each file that `graderInputs` in `eval-lib.ts` gives. The grader gets the model of `run-record.json` and the effort of the graded run. The effort `default` passes no effort.
3. The runner writes `llm-grading.json` from the reply. When the reply is not valid JSON, the runner starts the grader 1 more time. After a second bad reply, the runner writes a `NOT_GRADED` file with the reason, and grades nothing more.
4. For each `llm` statement with a "no", the runner starts 2 Confirmers one after the other, in the same form. The prompt of a Confirmer holds the section "Confirmer prompt" of `grader.md`, the statement, each item with a "no" and its quote, and the same input files. The prompt does not hold the reason of the grader. The runner writes `confirmers.json` from the replies. A failed statement counts only when 1 or more Confirmers agree.
5. The runner runs the `merge` step of `grade.ts`, which writes `grading.json`.

A run with `LIMIT_HIT` in the folder of its last turn gets no grader.

Each grader and each Confirmer keeps its prompt, its stream, and its run record with its cost in a folder of `grading/`:

| Folder | Content |
|---|---|
| `grading/grader/` | The grader. `grading/grader-retry/` is the second grader after a bad reply. |
| `grading/confirmer-<id>-<n>/` | Confirmer `<n>` (1 or 2) of the statement `<id>`. A `-retry` folder is the second call after a bad reply. |

Each folder holds `prompt.md`, `raw/stream.jsonl`, and `run-record.json`. `costUsd` in `run-record.json` is the cost of the call.

The runner reads the model of each grader and each Confirmer from the `init` event of its stream. When that model differs from `model` in `run-record.json` of the graded run, the runner writes 1 warning line in `model-warnings.txt` of the run folder and prints the line. The grade stays.

`grade.ts` also runs each of its 2 steps as a command on a saved run folder, for example after a change of `assertions.ts`:

```sh
bun tests/skills/writing/wtf/grade.ts script <run-dir>
bun tests/skills/writing/wtf/grade.ts merge <run-dir>
```

`grade.ts script` exits 1 and grades nothing when the run has `LIMIT_HIT` or `COPY_CHANGED`.

### Compare with the baseline

`script-grading.json` gives the word counts of the messages and of the rewrite in `words`. When you run the baseline, compare the word counts and the W5 facts of the baseline with the runs with the Skill. The stop rule uses only the runs with the Skill: stop when each statement is true. After 5 rounds, stop and report each statement that is still false.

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

## Load tests

The load tests show that a plain request never loads `wtf`, and that the call of the Operator always loads `wtf`. The load tests run on the harness of the session.

`load-requests.json` holds the requests. Each request has its expected result in `should_trigger`:

- 10 plain requests must not load `wtf`, for example "I don't get your last message".
- The request with `"call": true` is the call of the Operator, and must load `wtf`. Its `query` is empty, because the call has no arguments. The adapter forces the Skill in the call form of its harness, for example `/wtf` on Claude Code.

### Run the load tests

Run the load test from the repository root. Each request runs 3 times:

```sh
bun tests/skills/writing/wtf/run-load-test.ts --out /tmp/wtf-load/round-1.json
```

The runner finds the harness, the model, and the effort as [Run the output tests](#run-the-output-tests) tells. Before you run the load test, log in to the harness. Else the runner stops before the first run.

These options change a run:

| Option | Default | Effect |
|---|---|---|
| `--platform` | The harness of the session | The harness of each run. |
| `--model` and `--effort` | The model and the effort of the main session | The model and the effort of each run. |
| `--ids 1,11` | All requests | Runs only these requests. The number is the position of the request in `load-requests.json`, from 1. |
| `--runs` | 3 | The number of runs of each request. |
| `--jobs` | 5 | The maximum number of runs at the same time. The runner refuses a value over 5, as `MEMORY.md` tells. |
| `--timeout` | 300 | The maximum time of one run, in seconds. |

The runner writes the result file of `--out`, and prints one line for each request. A request is correct only when each of its runs agrees with `should_trigger`. So one wrong load of `wtf` fails the request. The stop rule needs each request to be correct only on the harness of the session.

### How each run works

Each run starts in a new empty project outside this repository. The adapter copies `skills/writing/wtf/` into the Skill folder of the harness: `.claude/skills/`, `.agents/skills/`, or `.opencode/skills/`. The adapter sends a plain request with no Skill call. The runner stops the run at the first `skill-load` step with its result, at the end of the turn, or after 8 tool calls.

### The load decision

`load-decision.ts` decides from the run record of each run if the run loaded `wtf`. A run loads `wtf` in one of these cases:

- The run record has a `skill-load` step, and the harness did not refuse it. The forced call of the Operator gives a `skill-load` step. Claude Code refuses a Skill tool call for a Manual-only Skill, so a refused call is no load.
- A tool call names `wtf/SKILL.md`, for example a shell command that reads the file.

`load-decision.test.ts` tests the load decision with the run records of saved Claude Code runs in `fixtures/load/`.
