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
  "eval_id": 4,
  "eval_name": "04-outbound-retention",
  "messages": [
    "❓ **Q2** — **The retention window reaches an outbound message**: ADR 0011 held that it does *not* reach a moderation action, because a ban is permanent and a trimmed action handle is a ban nothing can lift. Sending has no such claim on the future: an outbound message's reason to exist is the line it draws and the echoes it suppresses, and both of those die with the chat around them at thirty days. Exempting it would be inheriting ADR 0011's exception without inheriting its argument.\n\nIts own clock is ChatTop's — the instant it was typed — which is also what the timeline orders it by, never revised afterwards even when an echo supplies the platform's send time. That keeps one rule per kind of thing in the store, and it keeps the operator's line where they typed it rather than having it jump when YouTube's stamp arrives.\n\n➡️ Yes: trimmed on the same thirty-day window as chat, ordered by the instant it was typed, and that instant is never revised.\n"
  ],
  "arguments": "",
  "baseline": "I don't understand your last message. Write it again more clearly.",
  "question": "Q2: Does the retention window reach an outbound message?",
  "facts": [
    "ADR 0011 says that the retention window does not reach a moderation action, because a ban is permanent and a trimmed action handle is a ban that nothing can lift.",
    "Sending has no such claim on the future.",
    "An outbound message exists for the line that it draws and the echoes that it hides. Both end with the chat around them at 30 days.",
    "An exemption for the outbound message takes the exception of ADR 0011 without its argument.",
    "The clock of an outbound message is the ChatTop clock: the instant when the Operator typed it.",
    "The timeline orders the outbound message by that instant.",
    "ChatTop never changes that instant, also when an echo brings the send time of the platform.",
    "This keeps one rule for each kind of item in the store.",
    "The line stays where the Operator typed it, and does not jump when the YouTube time stamp arrives.",
    "The agent recommends yes: trim the outbound message on the same 30-day window as chat, order it by the instant it was typed, and never change that instant."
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
      172
    ],
    "rewrite": 254
  }
}

# File: transcript.md

TOOL CALL skill-load /wtf (id forced):
{
 "skill": "wtf"
}

TOOL CALL shell Bash (id toolu_01DtdrML3atjknpiuUMjrohH):
{
 "command": "cd /tmp/wtf-eval-04-with_skill-NS3eiI/project; ls; cat GLOSSARY.md 2>/dev/null || cat CONTEXT.md 2>/dev/null",
 "description": "Read project glossary"
}

TOOL ERROR (for toolu_01DtdrML3atjknpiuUMjrohH):
Exit code 1
README.md

TEXT:
Where we are: Q1 added the outbound message to ChatTop, so ChatTop now stores the lines you send. Q2 asks how long ChatTop keeps them, and which time it uses to order them.

**How long ChatTop keeps them:** ChatTop deletes chat messages after thirty days. I recommend the same rule for your sent messages.

ADR 0011 made one exception to the thirty days: moderation actions. A ban never ends. If ChatTop deleted the stored record of a ban, nobody could lift that ban. Your sent messages have no similar need. A sent message has two jobs:

- It shows your line in the timeline.
- It hides the echo. The echo is the copy of your message that YouTube sends back into the chat.

The two jobs end when the chat around the message is deleted at thirty days. ADR 0011's argument does not apply to sent messages, so its exception does not apply either.

**Which time ChatTop uses:** ChatTop uses the time when you typed the message. The timeline orders the message by this time. ChatTop never changes this time, not even when the echo arrives with YouTube's send time. This gives one rule for each kind of item in the store. Your line also stays where you typed it and does not move when YouTube's time arrives.

➡️ My recommendation is yes. ChatTop deletes sent messages after thirty days, the same as chat. It orders each sent message by the time you typed it and never changes that time.

**Do you agree?**

FINAL RESULT (completed):
Where we are: Q1 added the outbound message to ChatTop, so ChatTop now stores the lines you send. Q2 asks how long ChatTop keeps them, and which time it uses to order them.

**How long ChatTop keeps them:** ChatTop deletes chat messages after thirty days. I recommend the same rule for your sent messages.

ADR 0011 made one exception to the thirty days: moderation actions. A ban never ends. If ChatTop deleted the stored record of a ban, nobody could lift that ban. Your sent messages have no similar need. A sent message has two jobs:

- It shows your line in the timeline.
- It hides the echo. The echo is the copy of your message that YouTube sends back into the chat.

The two jobs end when the chat around the message is deleted at thirty days. ADR 0011's argument does not apply to sent messages, so its exception does not apply either.

**Which time ChatTop uses:** ChatTop uses the time when you typed the message. The timeline orders the message by this time. ChatTop never changes this time, not even when the echo arrives with YouTube's send time. This gives one rule for each kind of item in the store. Your line also stays where you typed it and does not move when YouTube's time arrives.

➡️ My recommendation is yes. ChatTop deletes sent messages after thirty days, the same as chat. It orders each sent message by the time you typed it and never changes that time.

**Do you agree?**


# File: outputs/report.md

Where we are: Q1 added the outbound message to ChatTop, so ChatTop now stores the lines you send. Q2 asks how long ChatTop keeps them, and which time it uses to order them.

**How long ChatTop keeps them:** ChatTop deletes chat messages after thirty days. I recommend the same rule for your sent messages.

ADR 0011 made one exception to the thirty days: moderation actions. A ban never ends. If ChatTop deleted the stored record of a ban, nobody could lift that ban. Your sent messages have no similar need. A sent message has two jobs:

- It shows your line in the timeline.
- It hides the echo. The echo is the copy of your message that YouTube sends back into the chat.

The two jobs end when the chat around the message is deleted at thirty days. ADR 0011's argument does not apply to sent messages, so its exception does not apply either.

**Which time ChatTop uses:** ChatTop uses the time when you typed the message. The timeline orders the message by this time. ChatTop never changes this time, not even when the echo arrives with YouTube's send time. This gives one rule for each kind of item in the store. Your line also stays where you typed it and does not move when YouTube's time arrives.

➡️ My recommendation is yes. ChatTop deletes sent messages after thirty days, the same as chat. It orders each sent message by the time you typed it and never changes that time.

**Do you agree?**

# File: copy-1/transcript.md

TEXT:
❓ **Q2** — **The retention window reaches an outbound message**: ADR 0011 held that it does *not* reach a moderation action, because a ban is permanent and a trimmed action handle is a ban nothing can lift. Sending has no such claim on the future: an outbound message's reason to exist is the line it draws and the echoes it suppresses, and both of those die with the chat around them at thirty days. Exempting it would be inheriting ADR 0011's exception without inheriting its argument.

Its own clock is ChatTop's — the instant it was typed — which is also what the timeline orders it by, never revised afterwards even when an echo supplies the platform's send time. That keeps one rule per kind of thing in the store, and it keeps the operator's line where they typed it rather than having it jump when YouTube's stamp arrives.

➡️ Yes: trimmed on the same thirty-day window as chat, ordered by the instant it was typed, and that instant is never revised.

FINAL RESULT (completed):
❓ **Q2** — **The retention window reaches an outbound message**: ADR 0011 held that it does *not* reach a moderation action, because a ban is permanent and a trimmed action handle is a ban nothing can lift. Sending has no such claim on the future: an outbound message's reason to exist is the line it draws and the echoes it suppresses, and both of those die with the chat around them at thirty days. Exempting it would be inheriting ADR 0011's exception without inheriting its argument.

Its own clock is ChatTop's — the instant it was typed — which is also what the timeline orders it by, never revised afterwards even when an echo supplies the platform's send time. That keeps one rule per kind of thing in the store, and it keeps the operator's line where they typed it rather than having it jump when YouTube's stamp arrives.

➡️ Yes: trimmed on the same thirty-day window as chat, ordered by the instant it was typed, and that instant is never revised.
