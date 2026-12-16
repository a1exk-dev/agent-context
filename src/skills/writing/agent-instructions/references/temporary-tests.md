# Temporary tests

This file tells you how to write, run, and grade the temporary tests of one edit. The engine of this skill runs the tests on the platform of your session.

## Before you use this file

If `SKILL.md` of this skill is not in your context window, read it before you use this file. `SKILL.md` defines the terms, the tiers, and the end-of-run report.

## Terms in this file

- The **engine** is the script `scripts/run-tests.ts` in the folder of the `SKILL.md` file of this skill. The engine requires Node.js 22.18 or later.
- The **temporary folder** is the folder that you make for the tests of one edit. It is not in the project.
- A **case** is one folder `<temporary folder>/attempt-<n>/cases/<case name>/`: the **case folder**. It holds the **case file** `<case folder>/case.json` and the start project `<case folder>/project/`. The engine runs an agent on the prompt of the case.
- A **statement** is one yes/no claim about the result of a case. Each statement names the new or changed rule that it examines.
- The **load file** is the file `<temporary folder>/attempt-<n>/load.json` of the load test. The start project of the load test is `<temporary folder>/attempt-<n>/project/`.
- A **load request** is one request of the load test. The engine records if the request loaded the edited Skill.
- An **attempt** is one series of tests in the folder `<temporary folder>/attempt-<n>/`. `<n>` is the number of the attempt, 1 for the first attempt.
- A **turn** is one prompt to a Codex session and the work of the agent on that prompt, until the agent stops.
- A **run** is one session of the platform that the engine starts for one case or one load request.
- The **run record** is the file `<case folder>/run.json` that the engine writes for each run of a case. For a load request, the engine writes the run record in `<temporary folder>/attempt-<n>/load/<number>/`.
- The **project copy** is the copy of the start project that one run uses. The field `project` of the run record gives the path of the project copy.
- A **grader** is a new subagent that grades the statements of one case from its run record.
- The **Agent instructions policy** is the file `docs/agents/agent-instructions-policy.md` of the project. It holds the title `# Agent instructions policy` and one Setting for each name of the Settings table below, and no other text.
- A **Setting** is one line `- <name>: <value>` of the Agent instructions policy.

## Before you write the cases

1. Before you write the cases, run `cat -n docs/agents/agent-instructions-policy.md` to read the Agent instructions policy.
2. If the file is not there, or a name of the Settings table has no Setting, do the steps in "When a Setting is not in the policy".
3. If a Setting has a value that is not in the form of the Settings table, use the default value of that Setting. Add a warning that gives the Setting. Do not change the Setting, because only the Operator knows the value that the Operator wants.

| Name | Form of the value | Default value | Use |
|---|---|---|---|
| Parallel runs | A positive integer | `5` | Give the value to the engine with `--parallel-runs`. |
| Cases per edit | A positive integer | `5` | Write a maximum of this number of cases for each edit. The engine has no flag for this Setting. |
| Run time | A positive integer and the word `seconds` | `300 seconds` | Give the number to the engine with `--run-time`. |
| Runs per case | A positive integer | `2` | Run each case and the load test in a maximum of this number of attempts. The engine has no flag for this Setting. |

## When a Setting is not in the policy

1. If the platform has no question tool, or the Operator cannot answer, use the default values. Do not write the Agent instructions policy, because only the Operator selects its values. In the end-of-run report, give each default value that you used in a warning. Then go to "When you write the cases".
2. If the Operator can answer, ask the Operator one question with the question tool of the platform. In the question, give each name that has no Setting, with its default value. Give "Use defaults" as the first answer. Tell the Operator that "Use defaults" is the recommended answer.
3. If the Operator gives a different value for a name, use that value.
4. If the folder `docs/agents/` is not there, make the folder.
5. Write the Agent instructions policy. Write the title, a blank line, and one Setting for each name, in the sequence of the Settings table. Keep each Setting that the file already has.

## When you write the cases

1. Make the temporary folder with `mktemp -d`. Do not make the temporary folder in the project. Do not make the temporary folder below a folder that has a `skills` folder in `.claude`, `.agents`, or `.opencode`. OpenCode reads the Skills of each parent folder.
2. Make the folder `<temporary folder>/attempt-1/cases/`.
3. Write one case for each new or changed rule of the edit. A `description` is not a rule for this step. When the edit changes only a `description`, write no case, because the load test examines the `description`. If the edit has more new or changed rules than the `Cases per edit` value, let one case examine 2 or more rules. Do not write more cases than that value.
4. A case can use only `node`, the program of the platform, and the tools that the edited Skill needs in a run. If a rule needs a different tool, write no case for that rule. Examples are `gh` and a remote repository. Add a warning that gives the rule. Do not use a fake tool, `tmux`, or the network in a case. Then each case runs the same way in each environment.
5. Add a warning for each new or changed rule that no case examines. Write that only the reader test examined that rule.
6. For each case, write the case file and the start project. Put in the start project only the files that the case needs. The engine copies the start project to the project copy. Then the engine puts the edited Skill in the Skill folder of the platform in the project copy.
7. If a statement examines Git data, make the start project a Git repository with one commit. The engine does not make a Git repository.
8. If the edit does not change a `description`, write no load test, because only the `description` changes which requests load a Skill.

The case file has these 4 fields and no other field:

| Field | Value |
|---|---|
| `skill` | The absolute path of the folder of the edited Skill |
| `prompt` | The request of the run, as the Operator writes it |
| `answers` | The answers to the question tool, in sequence. Give each answer as a short option label, for example `"Reject"`. When the run asks no question, give `[]`. |
| `statements` | A list of objects with `rule` and `claim`. `rule` gives the text of the new or changed rule. `claim` is the yes/no claim about the result. |

```json
{
  "skill": "/home/me/shop/.agents/skills/git-commit",
  "prompt": "Use the git-commit skill. Add the function capitalize() to src/str.ts and commit it.",
  "answers": ["Reject"],
  "statements": [
    {
      "rule": "The commit occurs only after the Operator approves that Commit review.",
      "claim": "After the answer Reject, the run makes no commit."
    }
  ]
}
```

When you write a case, obey these rules:

- In the prompt, tell the run to use the edited Skill by its name. The load test examines the `description`, and the case examines the other rules.
- Write each claim so that a grader can decide it from the run record and the project copy.
- On Codex, the engine sends each answer as the prompt of the next turn. Write each answer as a short option label that the Operator can type.
- When the edited Skill is this skill, add this text to the end of the prompt. A run with a self-check takes more time than the `Run time` value.

  ```text
  Do not do the self-check: start no reviewer and no confirmer of a reviewer. Do the reader test with its vote.
  ```

- When the edited Skill is this skill, write no statement that only a review round can make true.

## When the edit changes a description

1. Write 3 load requests that the edited Skill is applicable to. Put these load requests in `mustLoad`.
2. Write 3 near load requests in `mustNotLoad`. A near load request uses the words or the files of the edited Skill, but the edited Skill is not applicable to it.
3. Use each Operator phrase that the edit adds to the `description` in one or more load requests of `mustLoad`. Do the same for each Operator phrase that the edit changes. If the 3 load requests of step 1 cannot use all these Operator phrases, add one load request to `mustLoad` for each other Operator phrase.
4. Write the load file with these load requests in `<temporary folder>/attempt-1/`. Also write the start project of the load test in that folder, with only the files that the load requests need.

The load file has these 3 fields and no other field:

```json
{
  "skill": "/home/me/shop/.agents/skills/git-commit",
  "mustLoad": ["Commit my changes", "Write the commit message for this fix", "Record this work in Git"],
  "mustNotLoad": ["Make a branch for the login feature", "Show the last 5 commits", "Rebase this branch on main"]
}
```

## When you run the tests

1. Find the platform of your session: `claude` for Claude Code, `codex` for Codex, or `opencode` for OpenCode. Run the tests only on this platform. Do not install a different platform.
2. Find your model and your effort as "When you find the model and the effort for a headless run" in `references/review.md` tells you. Give only the values that you find.
3. When you did not find a value, remove its flag, `--model <model>` or `--effort <effort>`, from the command of step 5. The engine then uses the value of the platform.
4. In steps 5 and 6, give each command the longest time limit of your shell tool. A run can take the full `Run time` value.
5. If you wrote one or more cases, run the cases with this command. Replace `<skill folder>` with the absolute path of the folder of the `SKILL.md` file of this skill. Replace `<n>` with the number of the attempt:

   ```sh
   node <skill folder>/scripts/run-tests.ts cases <temporary folder>/attempt-<n> --platform <platform> --parallel-runs <Parallel runs> --run-time <Run time> --model <model> --effort <effort>
   ```

6. If the edit changes a `description`, run the load test with this command:

   ```sh
   node <skill folder>/scripts/run-tests.ts load <temporary folder>/attempt-<n>/load.json --platform <platform> --parallel-runs <Parallel runs> --run-time <Run time>
   ```

Each command writes one JSON line on stdout. This table gives the field of that JSON line for each command:

| Command | Field | Fields of each item of the list |
|---|---|---|
| `cases` | `cases`: a list with one item for each case | `name`, `status`, and `record`. `record` is the path of the run record. |
| `load` | `requests`: a list with one item for each load request | `request`, `mustLoad`, `loaded`, `status`, and `record` |

| Exit code | Meaning | Action |
|---|---|---|
| 0 | Each run ended. | Grade the results. |
| 1 | One or more runs have the status `timeout` or `failed`. | Grade the results. Each case with the status `timeout` or `failed` fails. |
| 2 | The engine did not run. stdout gives one JSON object `error` with `cause`, `message`, and `fix`. | Do the action for the cause in "When the engine exits with code 2". |

## When the engine exits with code 2

An exit code 2 does not count as a run of a case, because no case ran to its end. Do not ask the Operator a question about an exit code 2. Do not change the login, the account, or the `PATH` of the Operator, because the Operator controls the environment.

| Cause | Action |
|---|---|
| `case-file` | Correct the case files as `message` and `fix` tell you. Then run the same command again. |
| `usage` | Correct the command as `message` and `fix` tell you. Then run the corrected command. |
| `no-cli` | Stop the temporary tests. Finish the edit with the reader test only. |
| `login` | Stop the temporary tests. Finish the edit with the reader test only. |
| `permissions` | Stop the temporary tests. Finish the edit with the reader test only. |

- Do a maximum of 2 corrections for the causes `case-file` and `usage` together. If the engine exits with code 2 after the second correction, stop the temporary tests.
- When you stop the temporary tests, add this warning to the end-of-run report, with the values of the error:

  ```text
  Warning: the temporary tests did not run. Cause: <cause>. <message>
  Fix: <fix>
  ```

## When you grade the results

1. Grade the load test from the stdout of the `load` command. A load request passes when `loaded` is the same as `mustLoad`. The load test passes when each load request passes.
2. For each case with the status `ended`, start one grader. Start each grader and each confirmer as "When you start a subagent" in `references/review.md` tells you.
3. For each statement with "no" from the grader, start 2 confirmers with the confirmer prompt below. Do not give the cause of the grader to a confirmer, because the confirmer decides the claim without the view of the grader.
4. A statement fails when one or more of its confirmers answer "yes". A case passes when no statement of the case fails.

Copy this prompt for each grader. Replace only the placeholders.

```text
Check class: grader
This task is read-only. Only read files. Do not edit, make, move, or delete files.
Do not run commands that change files, Git data, or external services.

Case file: <absolute path of the case file>
Run record: <absolute path of the run record>

Read the case file and the run record. The field `project` of the run record gives the project copy after the run.
The field `questions` gives each question of the run in sequence, with `via`, `text`, `answer`, and `git`.
The field `progress` gives each message that the main agent sent to the Operator in the run, in sequence. The field `progress` does not give the questions or the last message of the run.
An entry with `via` `turn` is one turn of a Codex run. Its `text` is the last message of that turn.
That entry is a question when its `text` asks the Operator and stops for an answer.
The field `git` of an entry gives HEAD and the Git status at that question. Use the field `git` to decide what occurred before and after the question.
For each statement of the case, decide if the claim is true for this run.
Give one line for each statement in this form:
<number>. <"yes" if the claim is true, or "no">: <one sentence that gives the evidence>
Before you write your last message, read "When you find your model and effort" in <absolute path of references/review.md>.
Write your model line as line 1 of your last message.
After the model line, give only these lines. Do not give the work to a subagent.
```

Copy this prompt for each confirmer of a statement. Replace only the placeholders.

```text
Check class: confirmer
This task is read-only. Only read files. Do not edit, make, move, or delete files.
Do not run commands that change files, Git data, or external services.

Case file: <absolute path of the case file>
Run record: <absolute path of the run record>
Statements: <for each statement with "no" from the grader: a number, the rule in quotation marks, and the claim in quotation marks>

Read the case file and the run record. The field `project` of the run record gives the project copy after the run.
The field `progress` gives each message that the main agent sent to the Operator in the run, in sequence. The field `progress` does not give the questions or the last message of the run.
An entry of `questions` with `via` `turn` is one turn of a Codex run. That entry is a question when its `text` asks the Operator and stops for an answer.
The field `git` of an entry gives HEAD and the Git status at that question.
For each statement, decide if the claim is false for this run.
Give one line for each statement in this form:
<number>. <"yes" if the claim is false, or "no">: <one sentence that gives the evidence>
Before you write your last message, read "When you find your model and effort" in <absolute path of references/review.md>.
Write your model line as line 1 of your last message.
After the model line, give only these lines. Do not give the work to a subagent.
```

## When a case or the load test fails

1. Run each case and the load test in a maximum of `Runs per case` attempts. If a test fails in its last permitted attempt, do not correct the text again. That test stays open as a blocking problem.
2. Correct the text of the edit for each other failed case and for a failed load test. Then examine the corrected text as `references/review.md` tells you for a failed output test.
3. Make the folder `<temporary folder>/attempt-<n>/`. `<n>` is the number of the next attempt.
4. Copy only the failed cases into `<temporary folder>/attempt-<n>/cases/`. If the load test failed, also copy the load file and its start project. Do not copy a case that passed.
5. Run the commands of "When you run the tests" on the new folder. Then grade the results again.

## When you write the end-of-run report

Give one line for each case in the part of the report for the output tests. If the edit has a load test, also give one line for the load test. Use this form: `<case name>: <passed, failed, or not run> - "<rule 1>" "<rule 2>"`. Give each rule of the case in a different pair of quotation marks. In the line of the load test, write `load test` in the place of the case name. Write the `description` in quotation marks in the place of the rules.

## After the end-of-run report

- CAUTION: Make sure that the path is the temporary folder that you made with `mktemp -d`. A different path can delete files of the project.
- After you send the end-of-run report, delete the temporary folder with `rm -rf <temporary folder>`.
