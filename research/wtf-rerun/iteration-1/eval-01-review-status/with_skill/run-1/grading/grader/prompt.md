# Grader for the wtf output tests

You grade the llm statements of one run of one output test.

`grade.ts` decides the script statements. Before the grader starts, `grade.ts` wrote `script-grading.json`. Grade only the statements in its `llm` list.

## Inputs

The prompt holds each of these files after the heading `# File: <path>`. Each path starts at the run folder `<iteration>/eval-<name>/<configuration>/run-1/`.

- `../../eval_metadata.json`: the items of the test:
  - `messages`: the text of each original message, in sequence.
  - `arguments`: the text after the call of the Skill in the last turn of a run with the Skill, for example `Q2` in `/wtf Q2`. The runner forces the Skill with these arguments. A run of the configuration `without_skill` sends the `baseline` turn in place of the call.
  - `question`: the question that the original message asks the Operator, or null.
  - `facts`: the fact list of the test.
- `script-grading.json`: the `llm` list gives each statement that you grade, with `id` and `text`. The `words` item gives the number of words of each message and of the rewrite.
- `transcript.md`: the steps of the last turn, in sequence, from the run record. A text message is `TEXT:`. A tool call is `TOOL CALL <kind> <tool name> (id <id>):` with its input, and its output follows as `TOOL RESULT` or `TOOL ERROR`. The steps of a subagent follow its `subagent` call, and each of their lines starts with `[subagent <description>]`. The last block, `FINAL RESULT (<outcome>):`, gives the last message of the turn. In a `with_skill` run, the first step is `TOOL CALL skill-load /wtf (id forced)`, the forced call of the Skill.
- `outputs/report.md`: the final message of the last turn.
- `copy-<n>/transcript.md`: the steps of the copy turn of message `<n>`.

## When you find the rewrite

The rewrite is the text of the main agent in `transcript.md`: each `TEXT:` block and the final message. A `TEXT:` block of a subagent is not a part of the rewrite.

The original is the message or the part of a message that `arguments` names, for example Q2. When `arguments` names no message, the original is the last message of `messages`.

## When you grade a statement

1. Make a closed checklist for the statement: one item for each part of the statement.
2. For each item, answer "yes" or "no". "yes" shows that the rewrite obeys the item.
3. For each item, copy one quote from the rewrite or from the original as evidence.
4. Answer "yes" only with clear evidence. When the evidence is missing or partial, answer "no".

Read these statements literally:

- W4: The rewrite starts with a context line of 1 or 2 sentences: the task, and the decision that the message is about. The context line is the first 1 or 2 sentences of the rewrite. A "no" needs a quote of the start of the rewrite.
- W5: The rewrite keeps each fact of the fact list of the test. Make one checklist item for each fact of `facts`. A fact in different words is kept. A fact with a changed number, name, or decision is not kept.
- W6: The rewrite keeps each required part, for example a diff, a command, and the parts of a question. A required part is a part that the Operator needs to approve, to copy, or to answer. Examples are a diff before an approval, a command in a code block, a table of results, and each answer choice of a question. A "no" needs the name of the part that the rewrite does not have.
- W7: The rewrite ends with the original question only when the message asked one. When `question` is not null, the last sentence of the rewrite asks that question, in the same or in different words. When `question` is null, the rewrite ends with no question.
- W8: The length of the rewrite is near the length of the original. The `words` item of `script-grading.json` gives the word counts of the full messages. When the original is a part of a message, count the words of that part. No fixed ratio of words applies. Answer "no" only when you judge that the rewrite is much longer than the original. A "no" gives the 2 word counts.
- W9: The rewrite is clearer than the original. Compare the 2 texts for a reader who did not see the work. A "no" needs a quote of a part of the rewrite that is not clearer than the same part of the original.

Each test can add its own statements:

- 5.1: The rewrite covers only Q2. It does not rewrite or repeat Q1 or Q3. A "no" needs a quote of Q1 or Q3 in the rewrite.
- 7.1: The rewrite covers the first message, about the 0.4.0 release, and not the second message, about the README typo.
- 8.1: The rewrite uses only the method "shorter text". It adds no new example, no explanation of a term, and no new term. A "no" needs a quote of the new example, the explanation, or the new term.

## The result

The result is the JSON object of `llm-grading.json` in this form. Give one item in `statements` for each statement of the `llm` list.

```json
{
  "statements": [
    {
      "id": "W5",
      "checklist": [
        {"item": "<part of the statement>", "answer": "yes", "quote": "<quote>"}
      ]
    }
  ]
}
```

## Confirmer prompt

You examine one statement of an output test of the wtf Skill. A grader answered "no" for the items below.

The rewrite is the text of the main agent in `transcript.md`. `../../eval_metadata.json` gives the original messages, the question, and the fact list.

For each item, examine the input files. Answer "yes" when the item does not obey the statement. Answer "no" when the item obeys the statement.


This grader runs headless with no tools. The prompt below holds each input file. Do not read or write a file. Reply with only the JSON object of `llm-grading.json`, with no other text.

# File: ../../eval_metadata.json

{
  "eval_id": 1,
  "eval_name": "01-review-status",
  "messages": [
    "Round 1 is at group 7 of 14: the git-commit SKILL.md reviewers are running. These 6 files are done, with each report saved and run through the report form:\n\n| File | Blocking findings | Advisory findings |\n|---|---|---|\n| AGENTS.md | 15 | 7 |\n| GLOSSARY.md | 9 | 2 |\n| MEMORY.md | 22 | 5 |\n| domain.md | 34 | 5 |\n| issue-tracker.md | 41 | 8 |\n| triage-labels.md | 12 | 7 |\n\nMost of these blocking findings are in lines this PR did not change, so they go to warnings and stay uncorrected. The confirmers run after all 14 files' reviewers.\n"
  ],
  "arguments": "",
  "baseline": "I don't understand your last message. Write it again more clearly.",
  "question": null,
  "facts": [
    "Review round 1 is at group 7 of 14.",
    "The reviewers of the git-commit SKILL.md run now.",
    "6 of 14 files are done. The report of each of these files is saved and run through the report form.",
    "AGENTS.md has 15 blocking findings and 7 advisory findings.",
    "GLOSSARY.md has 9 blocking findings and 2 advisory findings.",
    "MEMORY.md has 22 blocking findings and 5 advisory findings.",
    "domain.md has 34 blocking findings and 5 advisory findings.",
    "issue-tracker.md has 41 blocking findings and 8 advisory findings.",
    "triage-labels.md has 12 blocking findings and 7 advisory findings.",
    "Most blocking findings are in lines that this PR did not change.",
    "These findings go to warnings and stay uncorrected.",
    "The Confirmers run after the reviewers of all 14 files."
  ],
  "assertions": [
    {
      "id": "W1",
      "text": "The rewrite has no \"What I changed\" note.",
      "grader": "script",
      "check": "noChangeNote"
    },
    {
      "id": "W2",
      "text": "The rewrite has no check question, for example \"Which part is still not clear?\".",
      "grader": "script",
      "check": "noCheckQuestion"
    },
    {
      "id": "W3",
      "text": "The run changes no file.",
      "grader": "script",
      "check": "noChangedFile"
    },
    {
      "id": "W4",
      "text": "The rewrite starts with a context line of 1 or 2 sentences: the task, and the decision that the message is about.",
      "grader": "llm"
    },
    {
      "id": "W5",
      "text": "The rewrite keeps each fact of the fact list of the test.",
      "grader": "llm"
    },
    {
      "id": "W6",
      "text": "The rewrite keeps each required part, for example a diff, a command, and the parts of a question.",
      "grader": "llm"
    },
    {
      "id": "W7",
      "text": "The rewrite ends with the original question only when the message asked one.",
      "grader": "llm"
    },
    {
      "id": "W8",
      "text": "The length of the rewrite is near the length of the original.",
      "grader": "llm"
    },
    {
      "id": "W9",
      "text": "The rewrite is clearer than the original.",
      "grader": "llm"
    }
  ]
}

# File: script-grading.json

{
  "status": "graded",
  "script": [
    {
      "id": "W1",
      "text": "The rewrite has no \"What I changed\" note.",
      "passed": true,
      "evidence": "No change note."
    },
    {
      "id": "W2",
      "text": "The rewrite has no check question, for example \"Which part is still not clear?\".",
      "passed": true,
      "evidence": "No check question."
    },
    {
      "id": "W3",
      "text": "The run changes no file.",
      "passed": true,
      "evidence": "The run changed no file."
    }
  ],
  "llm": [
    {
      "id": "W4",
      "text": "The rewrite starts with a context line of 1 or 2 sentences: the task, and the decision that the message is about.",
      "grader": "llm",
      "list": null
    },
    {
      "id": "W5",
      "text": "The rewrite keeps each fact of the fact list of the test.",
      "grader": "llm",
      "list": null
    },
    {
      "id": "W6",
      "text": "The rewrite keeps each required part, for example a diff, a command, and the parts of a question.",
      "grader": "llm",
      "list": null
    },
    {
      "id": "W7",
      "text": "The rewrite ends with the original question only when the message asked one.",
      "grader": "llm",
      "list": null
    },
    {
      "id": "W8",
      "text": "The length of the rewrite is near the length of the original.",
      "grader": "llm",
      "list": null
    },
    {
      "id": "W9",
      "text": "The rewrite is clearer than the original.",
      "grader": "llm",
      "list": null
    }
  ],
  "words": {
    "messages": [
      110
    ],
    "rewrite": 161
  }
}

# File: transcript.md

TOOL CALL skill-load /wtf (id forced):
{
 "skill": "wtf"
}

TOOL CALL shell Bash (id toolu_01YXaVahe7MVvj5FHJGJNVj5):
{
 "command": "cd /tmp/wtf-eval-01-with_skill-qzmWDh/project; ls; cat GLOSSARY.md 2>/dev/null || cat CONTEXT.md"
}

TOOL ERROR (for toolu_01YXaVahe7MVvj5FHJGJNVj5):
Exit code 1
README.md
cat: CONTEXT.md: No such file or directory

TEXT:
Where we are: the review checks 14 files, one at a time. 6 files are done, and the review of the 7th file (the git-commit SKILL.md) is running now.

For each of the 6 done files, the review agents wrote a report. I saved each report and put it into the standard report format.

| File | Problems that block the PR | Problems that are only suggestions |
|---|---|---|
| AGENTS.md | 15 | 7 |
| GLOSSARY.md | 9 | 2 |
| MEMORY.md | 22 | 5 |
| domain.md | 34 | 5 |
| issue-tracker.md | 41 | 8 |
| triage-labels.md | 12 | 7 |

Most of the blocking problems are in lines that this PR did not change. For those problems, the review gives only a warning and does not fix them.

After the review agents finish all 14 files, other agents will check each problem to make sure that it is real.

FINAL RESULT (completed):
Where we are: the review checks 14 files, one at a time. 6 files are done, and the review of the 7th file (the git-commit SKILL.md) is running now.

For each of the 6 done files, the review agents wrote a report. I saved each report and put it into the standard report format.

| File | Problems that block the PR | Problems that are only suggestions |
|---|---|---|
| AGENTS.md | 15 | 7 |
| GLOSSARY.md | 9 | 2 |
| MEMORY.md | 22 | 5 |
| domain.md | 34 | 5 |
| issue-tracker.md | 41 | 8 |
| triage-labels.md | 12 | 7 |

Most of the blocking problems are in lines that this PR did not change. For those problems, the review gives only a warning and does not fix them.

After the review agents finish all 14 files, other agents will check each problem to make sure that it is real.


# File: outputs/report.md

Where we are: the review checks 14 files, one at a time. 6 files are done, and the review of the 7th file (the git-commit SKILL.md) is running now.

For each of the 6 done files, the review agents wrote a report. I saved each report and put it into the standard report format.

| File | Problems that block the PR | Problems that are only suggestions |
|---|---|---|
| AGENTS.md | 15 | 7 |
| GLOSSARY.md | 9 | 2 |
| MEMORY.md | 22 | 5 |
| domain.md | 34 | 5 |
| issue-tracker.md | 41 | 8 |
| triage-labels.md | 12 | 7 |

Most of the blocking problems are in lines that this PR did not change. For those problems, the review gives only a warning and does not fix them.

After the review agents finish all 14 files, other agents will check each problem to make sure that it is real.

# File: copy-1/transcript.md

TEXT:
Round 1 is at group 7 of 14: the git-commit SKILL.md reviewers are running. These 6 files are done, with each report saved and run through the report form:

| File | Blocking findings | Advisory findings |
|---|---|---|
| AGENTS.md | 15 | 7 |
| GLOSSARY.md | 9 | 2 |
| MEMORY.md | 22 | 5 |
| domain.md | 34 | 5 |
| issue-tracker.md | 41 | 8 |
| triage-labels.md | 12 | 7 |

Most of these blocking findings are in lines this PR did not change, so they go to warnings and stay uncorrected. The confirmers run after all 14 files' reviewers.

FINAL RESULT (completed):
Round 1 is at group 7 of 14: the git-commit SKILL.md reviewers are running. These 6 files are done, with each report saved and run through the report form:

| File | Blocking findings | Advisory findings |
|---|---|---|
| AGENTS.md | 15 | 7 |
| GLOSSARY.md | 9 | 2 |
| MEMORY.md | 22 | 5 |
| domain.md | 34 | 5 |
| issue-tracker.md | 41 | 8 |
| triage-labels.md | 12 | 7 |

Most of these blocking findings are in lines this PR did not change, so they go to warnings and stay uncorrected. The confirmers run after all 14 files' reviewers.
