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
  "eval_id": 3,
  "eval_name": "03-identity-key",
  "messages": [
    "❓ **Q2** — **Is the identity platform-global or channel-scoped?** Within one platform, is the key `(platform, nativeId)` — the same chatter is one participant wherever they're seen — or `(platform, channel, nativeId)`? The reads push the other way on each platform: YouTube's identifiers are all *channel* ids while the credential is account-scoped, and Twitch's Shared Chat means a message in your channel can originate in another broadcaster's channel and carry *that* channel's badges, so \"the channel this message belongs to\" is already two fields. At 1.0.0 there's one owned channel per platform, so the distinction only bites in storage shape and in Shared Chat.\n\n➡️ Yes to platform-global: the key is `(platform, nativeId)`. The channel is recorded on the **message** (both the watched channel and, on Twitch, the source channel), never inside the participant's identity. This keeps the map's \"schema still records the channel\" promise without making a chatter two participants.\n"
  ],
  "arguments": "",
  "baseline": "I don't understand your last message. Write it again more clearly.",
  "question": "Q2: Is the identity platform-global or channel-scoped?",
  "facts": [
    "The two keys are (platform, nativeId) and (platform, channel, nativeId).",
    "With (platform, nativeId), the same chatter is one participant wherever the chatter is seen.",
    "On YouTube, the identifiers are channel ids, but the credential is for the account.",
    "With Twitch Shared Chat, a message in your channel can come from the channel of another broadcaster and carry the badges of that channel.",
    "So the channel of a message is already two fields.",
    "At 1.0.0 there is one owned channel on each platform, so the difference shows only in the storage shape and in Shared Chat.",
    "The agent recommends platform-global: the key is (platform, nativeId).",
    "The message records the channel: the watched channel, and on Twitch also the source channel. The identity of the participant never holds a channel.",
    "This keeps the promise of the map that the schema still records the channel, and one chatter does not become two participants."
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
      151
    ],
    "rewrite": 283
  }
}

# File: transcript.md

TOOL CALL skill-load /wtf (id forced):
{
 "skill": "wtf"
}

TOOL CALL shell Bash (id toolu_01PPggynAGWKQA7r7jELFzYB):
{
 "command": "cd /tmp/wtf-eval-03-with_skill-FQvwFg/project; ls; cat GLOSSARY.md 2>/dev/null || cat CONTEXT.md 2>/dev/null",
 "description": "List project files and read glossary"
}

TOOL ERROR (for toolu_01PPggynAGWKQA7r7jELFzYB):
Exit code 1
README.md

TEXT:
Where we are: we are designing how the project identifies one chatter. Q2 asks if one chatter has one identity on a platform, or one identity in each channel.

**The choice.** The identity key is the set of fields that identifies one chatter. There are two possible keys:

- **Option A, platform-wide:** `(platform, nativeId)`. `nativeId` is the user id that the platform gives. A chatter is one person in all channels on that platform.
- **Option B, per channel:** `(platform, channel, nativeId)`. The same chatter in two channels is two different people.

**Why this is not obvious.** Each platform has a complication:

- **YouTube:** All YouTube user ids are *channel* ids. But your login belongs to an account, not to a channel.
- **Twitch:** Twitch has a feature called Shared Chat. With Shared Chat, a message in your channel can come from a different broadcaster's channel. That message shows the badges of the other channel. Thus each message already has two channels: the channel that you watch, and the channel where the message started.

**When the choice matters.** Version 1.0.0 has one channel that you own on each platform. Thus the choice changes only two things: how the database stores chatters, and how Twitch Shared Chat messages work.

**Recommended answer: Option A.** The key is `(platform, nativeId)`. Each **message** records the channel, not the chatter's identity. On Twitch, a message records two channels: the channel that you watch and the channel where the message started. With this choice, the database still records the channel, as the plan says. And one chatter does not become two people.

Do you agree that one chatter has one identity on each platform, with the key `(platform, nativeId)`?

FINAL RESULT (completed):
Where we are: we are designing how the project identifies one chatter. Q2 asks if one chatter has one identity on a platform, or one identity in each channel.

**The choice.** The identity key is the set of fields that identifies one chatter. There are two possible keys:

- **Option A, platform-wide:** `(platform, nativeId)`. `nativeId` is the user id that the platform gives. A chatter is one person in all channels on that platform.
- **Option B, per channel:** `(platform, channel, nativeId)`. The same chatter in two channels is two different people.

**Why this is not obvious.** Each platform has a complication:

- **YouTube:** All YouTube user ids are *channel* ids. But your login belongs to an account, not to a channel.
- **Twitch:** Twitch has a feature called Shared Chat. With Shared Chat, a message in your channel can come from a different broadcaster's channel. That message shows the badges of the other channel. Thus each message already has two channels: the channel that you watch, and the channel where the message started.

**When the choice matters.** Version 1.0.0 has one channel that you own on each platform. Thus the choice changes only two things: how the database stores chatters, and how Twitch Shared Chat messages work.

**Recommended answer: Option A.** The key is `(platform, nativeId)`. Each **message** records the channel, not the chatter's identity. On Twitch, a message records two channels: the channel that you watch and the channel where the message started. With this choice, the database still records the channel, as the plan says. And one chatter does not become two people.

Do you agree that one chatter has one identity on each platform, with the key `(platform, nativeId)`?


# File: outputs/report.md

Where we are: we are designing how the project identifies one chatter. Q2 asks if one chatter has one identity on a platform, or one identity in each channel.

**The choice.** The identity key is the set of fields that identifies one chatter. There are two possible keys:

- **Option A, platform-wide:** `(platform, nativeId)`. `nativeId` is the user id that the platform gives. A chatter is one person in all channels on that platform.
- **Option B, per channel:** `(platform, channel, nativeId)`. The same chatter in two channels is two different people.

**Why this is not obvious.** Each platform has a complication:

- **YouTube:** All YouTube user ids are *channel* ids. But your login belongs to an account, not to a channel.
- **Twitch:** Twitch has a feature called Shared Chat. With Shared Chat, a message in your channel can come from a different broadcaster's channel. That message shows the badges of the other channel. Thus each message already has two channels: the channel that you watch, and the channel where the message started.

**When the choice matters.** Version 1.0.0 has one channel that you own on each platform. Thus the choice changes only two things: how the database stores chatters, and how Twitch Shared Chat messages work.

**Recommended answer: Option A.** The key is `(platform, nativeId)`. Each **message** records the channel, not the chatter's identity. On Twitch, a message records two channels: the channel that you watch and the channel where the message started. With this choice, the database still records the channel, as the plan says. And one chatter does not become two people.

Do you agree that one chatter has one identity on each platform, with the key `(platform, nativeId)`?

# File: copy-1/transcript.md

TEXT:
❓ **Q2** — **Is the identity platform-global or channel-scoped?** Within one platform, is the key `(platform, nativeId)` — the same chatter is one participant wherever they're seen — or `(platform, channel, nativeId)`? The reads push the other way on each platform: YouTube's identifiers are all *channel* ids while the credential is account-scoped, and Twitch's Shared Chat means a message in your channel can originate in another broadcaster's channel and carry *that* channel's badges, so "the channel this message belongs to" is already two fields. At 1.0.0 there's one owned channel per platform, so the distinction only bites in storage shape and in Shared Chat.

➡️ Yes to platform-global: the key is `(platform, nativeId)`. The channel is recorded on the **message** (both the watched channel and, on Twitch, the source channel), never inside the participant's identity. This keeps the map's "schema still records the channel" promise without making a chatter two participants.

FINAL RESULT (completed):
❓ **Q2** — **Is the identity platform-global or channel-scoped?** Within one platform, is the key `(platform, nativeId)` — the same chatter is one participant wherever they're seen — or `(platform, channel, nativeId)`? The reads push the other way on each platform: YouTube's identifiers are all *channel* ids while the credential is account-scoped, and Twitch's Shared Chat means a message in your channel can originate in another broadcaster's channel and carry *that* channel's badges, so "the channel this message belongs to" is already two fields. At 1.0.0 there's one owned channel per platform, so the distinction only bites in storage shape and in Shared Chat.

➡️ Yes to platform-global: the key is `(platform, nativeId)`. The channel is recorded on the **message** (both the watched channel and, on Twitch, the source channel), never inside the participant's identity. This keeps the map's "schema still records the channel" promise without making a chatter two participants.
