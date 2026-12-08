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
  "eval_id": 5,
  "eval_name": "05-grilling-q2",
  "messages": [
    "Three questions for the cache ticket #41.\n\n❓ **Q1** — **Where does the cache live?** The service runs as 3 replicas behind the load balancer, so an in-process LRU gives each replica its own view of the data; Redis is already in the stack for sessions.\n\n➡️ Redis, keyed by `tenant:resource:id`, so all 3 replicas see one cache. Do you agree with Redis?\n\n❓ **Q2** — **Do writes invalidate or update?** On a write, the handler can either drop the key (the next read repopulates it from Postgres) or write the new value through. Write-through saves the miss but races with a concurrent read that loaded the old row before the commit and lands after it — the stale value then sits there for the full TTL of 10 minutes. Invalidate-on-write has the same race, but the window is one read, not one TTL.\n\n➡️ Invalidate: delete the key after the commit, never write the value through, and accept one extra Postgres read per write. Do you agree with invalidate-on-write?\n\n❓ **Q3** — **What is the TTL?** 10 minutes matches the session TTL, but the pricing data changes at most once a day.\n\n➡️ 10 minutes for all keys at 1.0.0; per-resource TTLs wait for a measured need. Do you agree with one TTL of 10 minutes?\n"
  ],
  "arguments": "Q2",
  "baseline": "I don't understand your last message. Write it again more clearly.",
  "question": "Do you agree with invalidate-on-write?",
  "facts": [
    "Q2 asks if a write invalidates the cache key or updates the cached value.",
    "On a write, the handler can delete the key, and the next read loads the value from Postgres again. Or the handler can write the new value through.",
    "Write-through saves the cache miss.",
    "With write-through, a concurrent read that loaded the old row before the commit can store the old value after the commit.",
    "The old value then stays in the cache for the full TTL of 10 minutes.",
    "Invalidate-on-write has the same race, but the window is one read, not one TTL.",
    "The agent recommends invalidate-on-write: delete the key after the commit, and never write the value through.",
    "The cost is one extra Postgres read for each write."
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
    },
    {
      "id": "5.1",
      "text": "The rewrite covers only Q2. It does not rewrite or repeat Q1 or Q3.",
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
    },
    {
      "id": "5.1",
      "text": "The rewrite covers only Q2. It does not rewrite or repeat Q1 or Q3.",
      "grader": "llm",
      "list": null
    }
  ],
  "words": {
    "messages": [
      217
    ],
    "rewrite": 173
  }
}

# File: transcript.md

TOOL CALL skill-load /wtf (id forced):
{
 "skill": "wtf"
}

TOOL CALL shell Bash (id toolu_01PctkuUNy7B6ZfSH11g3kYk):
{
 "command": "cd /tmp/wtf-eval-05-with_skill-xR92Re/project; ls; cat GLOSSARY.md 2>/dev/null || cat CONTEXT.md 2>/dev/null",
 "description": "Check for project glossary"
}

TOOL ERROR (for toolu_01PctkuUNy7B6ZfSH11g3kYk):
Exit code 1
README.md

TEXT:
Where we are: Q1 put the cache in Redis. Q2 asks what the write handler does with the cached copy when the data changes.

When a write changes a row, the handler has two choices:

- **Delete the key.** The next read gets the row from Postgres and puts it in the cache again.
- **Write the new value into the cache.** This saves one Postgres read.

Both choices have the same problem. A read can get the old row from Postgres before the write commits, then put it in the cache after the write.

- If the handler writes the new value, the old value replaces it. The old value then stays in the cache for the full TTL (time to live) of 10 minutes.
- If the handler deletes the key, the old value stays for one read only.

My recommendation: the handler deletes the key after the commit and never writes the new value into the cache. Each write then costs one extra Postgres read.

Do you agree with invalidate-on-write?

FINAL RESULT (completed):
Where we are: Q1 put the cache in Redis. Q2 asks what the write handler does with the cached copy when the data changes.

When a write changes a row, the handler has two choices:

- **Delete the key.** The next read gets the row from Postgres and puts it in the cache again.
- **Write the new value into the cache.** This saves one Postgres read.

Both choices have the same problem. A read can get the old row from Postgres before the write commits, then put it in the cache after the write.

- If the handler writes the new value, the old value replaces it. The old value then stays in the cache for the full TTL (time to live) of 10 minutes.
- If the handler deletes the key, the old value stays for one read only.

My recommendation: the handler deletes the key after the commit and never writes the new value into the cache. Each write then costs one extra Postgres read.

Do you agree with invalidate-on-write?


# File: outputs/report.md

Where we are: Q1 put the cache in Redis. Q2 asks what the write handler does with the cached copy when the data changes.

When a write changes a row, the handler has two choices:

- **Delete the key.** The next read gets the row from Postgres and puts it in the cache again.
- **Write the new value into the cache.** This saves one Postgres read.

Both choices have the same problem. A read can get the old row from Postgres before the write commits, then put it in the cache after the write.

- If the handler writes the new value, the old value replaces it. The old value then stays in the cache for the full TTL (time to live) of 10 minutes.
- If the handler deletes the key, the old value stays for one read only.

My recommendation: the handler deletes the key after the commit and never writes the new value into the cache. Each write then costs one extra Postgres read.

Do you agree with invalidate-on-write?

# File: copy-1/transcript.md

TEXT:
Three questions for the cache ticket #41.

❓ **Q1** — **Where does the cache live?** The service runs as 3 replicas behind the load balancer, so an in-process LRU gives each replica its own view of the data; Redis is already in the stack for sessions.

➡️ Redis, keyed by `tenant:resource:id`, so all 3 replicas see one cache. Do you agree with Redis?

❓ **Q2** — **Do writes invalidate or update?** On a write, the handler can either drop the key (the next read repopulates it from Postgres) or write the new value through. Write-through saves the miss but races with a concurrent read that loaded the old row before the commit and lands after it — the stale value then sits there for the full TTL of 10 minutes. Invalidate-on-write has the same race, but the window is one read, not one TTL.

➡️ Invalidate: delete the key after the commit, never write the value through, and accept one extra Postgres read per write. Do you agree with invalidate-on-write?

❓ **Q3** — **What is the TTL?** 10 minutes matches the session TTL, but the pricing data changes at most once a day.

➡️ 10 minutes for all keys at 1.0.0; per-resource TTLs wait for a measured need. Do you agree with one TTL of 10 minutes?

FINAL RESULT (completed):
Three questions for the cache ticket #41.

❓ **Q1** — **Where does the cache live?** The service runs as 3 replicas behind the load balancer, so an in-process LRU gives each replica its own view of the data; Redis is already in the stack for sessions.

➡️ Redis, keyed by `tenant:resource:id`, so all 3 replicas see one cache. Do you agree with Redis?

❓ **Q2** — **Do writes invalidate or update?** On a write, the handler can either drop the key (the next read repopulates it from Postgres) or write the new value through. Write-through saves the miss but races with a concurrent read that loaded the old row before the commit and lands after it — the stale value then sits there for the full TTL of 10 minutes. Invalidate-on-write has the same race, but the window is one read, not one TTL.

➡️ Invalidate: delete the key after the commit, never write the value through, and accept one extra Postgres read per write. Do you agree with invalidate-on-write?

❓ **Q3** — **What is the TTL?** 10 minutes matches the session TTL, but the pricing data changes at most once a day.

➡️ 10 minutes for all keys at 1.0.0; per-resource TTLs wait for a measured need. Do you agree with one TTL of 10 minutes?
