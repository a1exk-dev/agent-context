# Rewrites of the draft runs

## 01-review-status

### Run 1

````markdown
Where we are: round 1 of the review of this PR is at group 7 of 14. In each group, review agents check one file, and group 7 checks the git-commit SKILL.md file.

The review of these 6 files is complete. For each file, I saved the report and checked it against the report form, which is the fixed format for a report:

| File | Blocking findings | Advisory findings |
|---|---|---|
| AGENTS.md | 15 | 7 |
| GLOSSARY.md | 9 | 2 |
| MEMORY.md | 22 | 5 |
| domain.md | 34 | 5 |
| issue-tracker.md | 41 | 8 |
| triage-labels.md | 12 | 7 |

A blocking finding is a problem that must be fixed before the merge. An advisory finding is only a suggestion. Most of the blocking findings are in lines that this PR did not change. I will record those findings as warnings and will not fix them. When all 14 groups are done, the confirmer agents will start. A confirmer agent checks whether each finding is real.
````

### Run 2

````markdown
Where we are: round 1 of the review of this PR is at group 7 of 14, so it has not finished.

Now the reviewers check the git-commit SKILL.md file. For each of the 6 files below, the reviewers are done. I saved each report and checked its format:

| File | Blocking findings | Advisory findings |
|---|---|---|
| AGENTS.md | 15 | 7 |
| GLOSSARY.md | 9 | 2 |
| MEMORY.md | 22 | 5 |
| domain.md | 34 | 5 |
| issue-tracker.md | 41 | 8 |
| triage-labels.md | 12 | 7 |

A blocking finding is a problem that needs a fix. An advisory finding is only a suggestion.

Most blocking findings are in lines that this PR did not change. I list these findings as warnings and do not fix them.

When the reviewers finish all 14 files, a second set of agents (the confirmers) will check each finding.
````

### Run 3

````markdown
Where we are: round 1 of the PR review checks 14 files, one group at a time.

Round 1 is at group 7 of 14. The reviewers now check the git-commit SKILL.md file.

The reviewers finished 6 files. For each file, I saved the report and put it into the fixed report format.

| File | Problems to fix before merge | Suggestions only |
|---|---|---|
| AGENTS.md | 15 | 7 |
| GLOSSARY.md | 9 | 2 |
| MEMORY.md | 22 | 5 |
| domain.md | 34 | 5 |
| issue-tracker.md | 41 | 8 |
| triage-labels.md | 12 | 7 |

Most of the problems to fix are in lines that this PR did not change. These problems become warnings, and nobody corrects them in this PR.

When the reviewers finish all 14 files, other agents check each finding again.
````

## 02-glossary-rename

### Run 1

````markdown
Where we are: we installed skills from the upstream repo, and our glossary file still has the name `CONTEXT.md`. The open decision is whether I start a branch to rename that file.

I recommend that we rename `CONTEXT.md` to `GLOSSARY.md`. On 2026-09-24, the upstream repo renamed its glossary file from `CONTEXT.md` to `GLOSSARY.md` (upstream commit `b1f3390`). The skills that we installed look only for `GLOSSARY.md`. None of them mention `CONTEXT.md`.

If we keep the name `CONTEXT.md`:

- **`domain-modeling` will make a second glossary.** It creates `GLOSSARY.md` when it adds its first term. Then we have two glossaries that disagree. This breaks your rule of one source for each term.
- **`tdd`, `pr` and `codebase-design` will not see your terms.** They read `GLOSSARY.md` only "if it exists". They skip `CONTEXT.md` and give no warning.

A note in `docs/agents/domain.md` does not fix this. These skills look for the file name directly, and they never read that doc.

**Files that the rename changes** (tracked files that mention `CONTEXT.md`):
- `CONTEXT.md` gets the name `GLOSSARY.md` and a new title.
- `AGENTS.md` (3 mentions), `docs/agents/domain.md` (7) and `MEMORY.md` (5) change. One of these mentions is the entry "A Skill term follows the CONTEXT.md term".
- Your own `agent-instructions` skill and its tests change. They have about 40 mentions in `SKILL.md`, the reference files, `evals.json` and `load-requests.json`. There, I will add `GLOSSARY.md` and keep `CONTEXT.md`. Other projects that install your skill can still use `CONTEXT.md`, so the skill must accept both names.

**What does not change:** We keep `MEMORY.md`. Upstream has no file like it. You do not use upstream's `docs/adr/`, and `MEMORY.md` already does that job.

I will do this work on a separate branch, `feature/glossary-rename`, from `develop`. It stays apart from `feature/agent-skills-setup`. The changes to the skill and its tests change what `agent-instructions` does. So we can need a new run of its evals.

My recommendation: yes, start the branch.

Do you want me to start the `feature/glossary-rename` branch?
````

### Run 2

````markdown
Where we are: we installed the upstream skills, and our glossary file still has the old name `CONTEXT.md`. The open decision is whether I start the rename work.

On 2026-09-24, the upstream repo renamed its glossary file from `CONTEXT.md` to `GLOSSARY.md` (upstream commit `b1f3390`). The skills that we installed now look only for `GLOSSARY.md`. None of them mention `CONTEXT.md`.

If we keep the name `CONTEXT.md`, two problems occur:

- **`domain-modeling` will make a second glossary.** When it records its first term, it creates `GLOSSARY.md`. We will then have two glossaries that disagree. This breaks your rule of one source for each term.
- **`tdd`, `pr` and `codebase-design` will not see your terms.** They read `GLOSSARY.md` only "if it exists". They skip `CONTEXT.md` and give no warning.

A note in `docs/agents/domain.md` will not fix this. These skills look for the file name directly, and they never read that document.

**Files that the rename changes** (tracked files that mention `CONTEXT.md`):

- `CONTEXT.md`: it gets the new name `GLOSSARY.md` and a new title.
- `AGENTS.md` (3 mentions), `docs/agents/domain.md` (7) and `MEMORY.md` (5). The `MEMORY.md` mentions include the entry "A Skill term follows the CONTEXT.md term".
- Your skill `agent-instructions` and its tests: approximately 40 mentions in `SKILL.md`, the reference files, `evals.json` and `load-requests.json`. In these files, I will add `GLOSSARY.md` and keep `CONTEXT.md`. Other projects that install your skill can still use `CONTEXT.md`, so the skill must find both names.

**What does not change:** `MEMORY.md` keeps its name. Upstream has no file like it. You do not use the upstream folder `docs/adr/`, and `MEMORY.md` already does that work.

I will do this work on a separate branch, `feature/glossary-rename`, from `develop`. It stays apart from `feature/agent-skills-setup`. The edits to the skill and its tests change what `agent-instructions` does, so its evals can need a new run.

My recommendation: yes, rename the file.

Should I go ahead with the branch `feature/glossary-rename`?
````

### Run 3

````markdown
Where we are: the skills we installed from upstream now look for `GLOSSARY.md`, but your glossary file is `CONTEXT.md`. The open decision is whether I start a branch for the rename.

On 2026-09-24, the upstream repo renamed its glossary file from `CONTEXT.md` to `GLOSSARY.md` (upstream commit `b1f3390`). The skills we installed now look only for `GLOSSARY.md`. None of them mention `CONTEXT.md`.

If we keep the name `CONTEXT.md`:
- **`domain-modeling` will make a second glossary.** It creates `GLOSSARY.md` when it records its first term. The two glossaries will then disagree. That breaks your rule of one source for each term.
- **`tdd`, `pr` and `codebase-design` will not see your terms.** They read `GLOSSARY.md` only "if it exists." They skip `CONTEXT.md` and give no warning.

A note in `docs/agents/domain.md` will not fix this. These skills look for the file name directly and never read that file.

**What the rename changes** (tracked files that mention `CONTEXT.md`):
- `CONTEXT.md` becomes `GLOSSARY.md`, and gets a new title.
- `AGENTS.md` (3 mentions), `docs/agents/domain.md` (7) and `MEMORY.md` (5). One of these is the `MEMORY.md` entry "A Skill term follows the CONTEXT.md term."
- Your own `agent-instructions` skill and its tests have about 40 mentions. They are in `SKILL.md`, the reference files, `evals.json` and `load-requests.json`. There, I will add `GLOSSARY.md` and keep `CONTEXT.md`. Other projects that install your skill can still use `CONTEXT.md`, so the skill must accept both names.

**What does not change:** `MEMORY.md` keeps its name and its job. Upstream has no file like it. You do not use upstream's `docs/adr/`, and `MEMORY.md` already does that job.

I will make the branch `feature/glossary-rename` from `develop`, separate from `feature/agent-skills-setup`. The edits to the skill and its tests change how `agent-instructions` works, so its evals can need a new run.

I recommend the rename, on its own branch.

Do I start the `feature/glossary-rename` branch?
````

## 03-identity-key

### Run 1

````markdown
Where we are: we are designing how the app identifies each chatter. Q2 asks which fields make up a chatter's identity key on one platform.

There are 2 options for the key:

- **Platform-wide:** `(platform, nativeId)`. A chatter is one participant in every channel where the app sees them.
- **Per channel:** `(platform, channel, nativeId)`. A chatter is a different participant in each channel.

The research notes found a problem on each platform:

- **YouTube:** each chatter ID is a *channel* ID. But the login is for an *account*.
- **Twitch:** Shared Chat lets a message in your channel come from another broadcaster's channel. That message also shows that channel's badges. So each message already has 2 channels: the channel you watch, and the channel the message came from.

Release 1.0.0 has only 1 owned channel on each platform. So the choice changes only 2 things: how the database stores participants, and how Shared Chat works.

➡️ Recommended: platform-wide, with the key `(platform, nativeId)`. The **message** records the channel, not the participant's identity. On all platforms, the message records the channel you watch. On Twitch, it also records the channel the message came from. The plan says that the database schema still records the channel, and this design keeps that promise. A chatter also stays one participant.

**Is the identity key platform-wide `(platform, nativeId)` or per channel `(platform, channel, nativeId)`?**
````

### Run 2

````markdown
Where we are: we're deciding how the app identifies one chatter. Q2 asks whether a chatter's identity key includes the channel.

The app needs one key for each chatter. There are two choices:
- `(platform, nativeId)`: a chatter is one person record on the platform, in every channel where they appear.
- `(platform, channel, nativeId)`: a chatter in two channels becomes two person records.

The two platforms point in different directions:
- **YouTube:** all of its ids are channel ids, but the login belongs to the account.
- **Twitch:** with Shared Chat, a message in your channel can come from another broadcaster's channel and show that channel's badges. So each message already has two channels: the channel you watch and the channel the message came from.

In 1.0.0 each platform has one owned channel. So the choice only matters for how the data is stored and for Shared Chat.

➡️ Recommended: platform-wide. The key is `(platform, nativeId)`. The app stores the channel on each **message** and never in the person record. On Twitch, the message stores both the watched channel and the channel it came from. This keeps the map's promise that "the schema still records the channel", and a chatter stays one person record.

**Is a chatter's identity platform-wide, `(platform, nativeId)`, or per channel, `(platform, channel, nativeId)`?**
````

### Run 3

````markdown
Where we are: we are choosing the key that identifies one chatter in storage. Q2 asks if that key includes the channel.

There are two possible keys: `(platform, nativeId)` or `(platform, channel, nativeId)`. `nativeId` is the ID that the platform gives the chatter. With the first key, one chatter is one participant in all channels. With the second key, one chatter in two channels becomes two participants.

What we learned about each platform makes the choice less clear:

- **YouTube:** all the IDs are channel IDs, but the login is for the whole account.
- **Twitch:** with Shared Chat, a message in your channel can come from another broadcaster's channel. That message shows the badges of the other channel. So each message already has two channels: the channel you watch and the channel the message came from.

At 1.0.0 you own one channel on each platform. So the choice only changes how we store the data and how we handle Shared Chat messages.

➡️ Recommended answer: use the platform-global key, `(platform, nativeId)`. Store the channel on the **message**, not in the participant's identity. On Twitch, store both the channel you watch and the channel the message came from. The stored data still records the channel, as the plan promises, and each chatter stays one participant.

**Is the identity platform-global `(platform, nativeId)` or channel-scoped `(platform, channel, nativeId)`?**
````

## 04-outbound-retention

### Run 1

````markdown
Where we are: we are deciding how ChatTop keeps the messages that you send. Q2 asks whether the 30-day chat limit also deletes these messages, and which time ChatTop sorts them by.

ChatTop deletes chat after 30 days. ADR 0011 kept moderation actions, for example a ban, out of this deletion. A ban is permanent. If ChatTop deletes the record of a ban, nothing can lift that ban later.

A message that you send does not need to last like a ban. It has 2 jobs. It shows your line in the chat timeline. It also hides the copy of your message that YouTube sends back. Both jobs end at 30 days, when ChatTop deletes the chat around the message. If ChatTop kept your messages longer, it would copy the ADR 0011 exception without its reason.

ChatTop stamps your message with ChatTop's own time: the moment you typed it. The timeline sorts the message by that time. When YouTube's copy arrives with YouTube's send time, ChatTop does not change your message's time. This keeps one rule for each kind of item that ChatTop stores. Your line also stays where you typed it and does not move when YouTube's time arrives.

➡️ Recommended answer: Yes. ChatTop deletes your messages after the same 30 days as chat. It sorts them by the time you typed them and never changes that time.

**Q2: Does the 30-day chat limit also delete the messages that you send?**
````

### Run 2

````markdown
Where we are: ChatTop stores each outbound message, which is a chat line that you send. Q2 asks if the thirty-day retention window also deletes outbound messages, and which time puts them in order.

The thirty-day retention window will delete outbound messages too. ADR 0011 kept moderation actions out of this window because a ban is permanent. A moderation action keeps a handle, which is the record that lets ChatTop lift the ban. If the window deletes that handle, nothing can lift the ban.

An outbound message does no job that lasts longer than the chat around it. It has 2 jobs:
- It shows your line in the timeline.
- It lets ChatTop hide each echo. An echo is the copy of your line that YouTube sends back into the chat.

After thirty days, the window deletes the chat around your line, so both jobs end. If ChatTop keeps outbound messages longer, it copies the ADR 0011 exception without the reason for that exception.

For time, ChatTop records the instant when you typed the line. The timeline puts the line in order by that instant. ChatTop never changes that instant, even when an echo brings YouTube's send time. Because of this, the store keeps one rule for each kind of item. Also, your line stays where you typed it and does not move when YouTube's time arrives.

➡️ Recommended answer: Yes. The same thirty-day window as chat deletes outbound messages. The timeline orders them by the instant you typed them, and ChatTop never changes that instant.

Will the thirty-day retention window also delete outbound messages, with each one ordered by the instant you typed it and that instant never changed?
````

### Run 3

````markdown
Where we are: ChatTop now stores the messages you send yourself. Q2 asks whether the 30-day retention window also deletes these sent messages, and which time sets their order.

The 30-day retention window is the rule that ChatTop deletes chat after 30 days. ADR 0011 keeps moderation actions, such as bans, past 30 days. A ban lasts forever. If ChatTop deletes the stored record of a ban, nothing can lift that ban.

A sent message has no such need. It has 2 jobs. It shows your line in the chat. It also hides the copy of that line that YouTube sends back. Both jobs end at 30 days, when ChatTop deletes the chat around the message. ADR 0011's reason does not apply to sent messages, so its exception does not apply either.

For time, ChatTop gives a sent message the time on ChatTop's clock when you typed it. The timeline puts the message in order by that time. Later, YouTube's copy brings YouTube's own send time, but ChatTop does not change the recorded time. With this rule, ChatTop has 1 time rule for each kind of stored item. Your line also stays where you typed it. It does not move when YouTube's time arrives.

➡️ Recommended: Yes. ChatTop deletes sent messages after the same 30 days as chat. It orders them by the time you typed them and never changes that time.

**Q2:** Does the 30-day retention window also delete sent messages?
````

## 05-grilling-q2

### Run 1

````markdown
Where we are: ticket #41 adds a cache. Q2 asks what the write handler does with the cached value when a write changes the data.

When a write changes a row, the write handler has 2 options:

- **Delete the key.** The next read finds no value in the cache and loads the row from Postgres again.
- **Write the new value into the cache.** This option saves that one extra Postgres read.

Both options have the same race:

1. A read loads the old row before the commit.
2. The write commits.
3. The read puts the old row into the cache after the commit.

If the handler writes the new value into the cache, the old value then stays in the cache until the key expires after 10 minutes (the TTL). If the handler deletes the key, the problem lasts only as long as one read, not one TTL.

➡️ My recommendation: delete the key after the commit and never write the new value into the cache. Each write then costs one extra Postgres read.

**Do you agree to delete the key on each write?**
````

### Run 2

````markdown
**Where we are:** Cache ticket #41 has 3 questions. Q2 asks what the handler does with the cached value when a write changes the data.

When a write changes a row in Postgres, the handler can do one of two things:
- **Delete:** The handler deletes the key from the cache. The next read gets the new row from Postgres and puts it in the cache.
- **Update:** The handler puts the new value in the cache. This saves one Postgres read.

Both options have the same problem. A read gets the old row before the write commits, then puts the old row in the cache after the commit.
- With update, the old value stays in the cache for the full time limit (TTL) of 10 minutes.
- With delete, the problem lasts for only one read, not the full TTL.

➡️ Recommended: Delete. The handler deletes the key after the commit and never puts the new value in the cache. Each write then costs one extra Postgres read.

**Do you agree with delete on write?**
````

### Run 3

````markdown
Where we are: cache ticket #41, Q2. Q2 asks what the write handler does with the cached copy of a row after a write.

When a request changes a row, the handler has 2 options:

- **Delete:** The handler deletes the cache entry. The next read loads the row from Postgres and puts it in the cache again.
- **Update:** The handler puts the new value in the cache. This option saves one cache miss.

Both options have the same race. A read loads the old row before the write commits. Then that read puts the old row in the cache after the commit.

- With update, the old value stays in the cache for the full expiry time of 10 minutes.
- With delete, the old value stays only for the time of one read.

➡️ Delete the cache entry after the commit, and never put the new value in the cache. Each write then costs one extra Postgres read.

Do you agree to delete the cache entry on each write?
````

## 06-diff-and-command

### Run 1

````markdown
Where we are: the test `retries the upload after a 503` in `test/upload.test.ts` fails sometimes. I found the cause and a fix, and you decide if I commit it.

The test fails in about 1 run of 20. The cause is that `backoffMs` reads `Date.now()` before the test installs the fake timers. So the first retry delay uses real time, not fake time. Because of this, the mock server's second response sometimes arrives at the same moment the retry timer ends. When the response loses, the assertion on `calls.length` sees 1 instead of 2.

The fix moves `vi.useFakeTimers()` into `beforeEach`, so it runs before the test creates the client:

```diff
-  const client = makeClient(server.url);
-  beforeEach(() => vi.useFakeTimers());
+  let client: Client;
+  beforeEach(() => {
+    vi.useFakeTimers();
+    client = makeClient(server.url);
+  });
```

I ran the test 200 times on my machine with the fix, and it did not fail. This command does the same check on your machine before I commit:

```sh
for i in $(seq 1 200); do npx vitest run test/upload.test.ts || break; done
```

Shall I commit the fix?
````

### Run 2

````markdown
Where we are: I found the cause of the flaky test `retries the upload after a 503` in `test/upload.test.ts`, and I made a fix. You decide if I commit the fix.

The test fails in about 1 run of 20. The cause is the clock:

- `backoffMs` reads `Date.now()` before the test installs the fake timers. So the first retry delay uses the real clock.
- Because of this, the retry timer and the second response from the mock server do not always occur in the same order.
- When the order is wrong, the check on `calls.length` gets 1, not 2.

The fix moves `vi.useFakeTimers()` into `beforeEach`, before the test makes the client:

```diff
-  const client = makeClient(server.url);
-  beforeEach(() => vi.useFakeTimers());
+  let client: Client;
+  beforeEach(() => {
+    vi.useFakeTimers();
+    client = makeClient(server.url);
+  });
```

I ran the test 200 times on my computer, and it did not fail. To do the same check on your computer before I commit, run this command:

```sh
for i in $(seq 1 200); do npx vitest run test/upload.test.ts || break; done
```

Shall I commit the fix?
````

### Run 3

````markdown
Where we are: the upload test `retries the upload after a 503` fails at random, and I have a fix for it. You decide if I commit the fix.

The fix moves `vi.useFakeTimers()` into `beforeEach`, before the test makes the client. After this change, the test passed 200 times out of 200 on my machine.

The cause of the failure:

- The test is in `test/upload.test.ts`. The mock server sends a 503 error, and then the client tries the upload again after a short wait.
- The test makes the client before it turns on the fake timers.
- Because of this, `backoffMs` reads `Date.now()` from the real clock, so the first wait uses real time.
- In about 1 run of 20, the mock server's second response arrives before the wait ends. Then the test finds 1 call in `calls.length`, not 2, and fails.

The change:

```diff
-  const client = makeClient(server.url);
-  beforeEach(() => vi.useFakeTimers());
+  let client: Client;
+  beforeEach(() => {
+    vi.useFakeTimers();
+    client = makeClient(server.url);
+  });
```

To check the fix on your machine before I commit, run this command. It runs the test 200 times and stops at the first failure:

```sh
for i in $(seq 1 200); do npx vitest run test/upload.test.ts || break; done
```

Shall I commit the fix?
````

## 07-earlier-message

### Run 1

````markdown
Where we are: the 0.4.0 release is ready on the `release/0.4.0` branch. The `v0.4.0` tag needs your OK.

The branch has the changelog entry, and `package.json` has the new version number. CI passed on the second run, after cspell did not find its stored cache on the first run.

The `main` ruleset requires a pass from the `source-branch` job. That job runs only when a PR from `release/0.4.0` exists. So the sequence is: I open the PR, the check passes, the PR merges, and then I tag `v0.4.0` on the merge commit.
````

### Run 2

````markdown
Where we are: the 0.4.0 release is ready on the `release/0.4.0` branch. The open decision is your OK for the `v0.4.0` tag.

The `release/0.4.0` branch has all the release changes:

- The changelog has the 0.4.0 entry.
- `package.json` has the new version number.
- CI passed on the second run. The first run failed because the cspell cache was empty.

I need your OK before I put the `v0.4.0` tag on the release. The rules for `main` require a passing `source-branch` check before a merge. That check runs only after someone opens a pull request from `release/0.4.0`. So the sequence is:

1. I open the pull request.
2. The `source-branch` check passes.
3. The pull request merges into `main`.
4. I put the `v0.4.0` tag on the merge commit.
````

### Run 3

````markdown
Where we are: the 0.4.0 release is ready on the `release/0.4.0` branch. The `v0.4.0` tag waits for your OK.

The `release/0.4.0` branch has the 0.4.0 changes: the changelog entry and the new version number in `package.json`. CI passed on the second run. The first run failed because the spell checker (cspell) did not find its cache.

I can't add the tag yet. The rules for `main` require the `source-branch` job to pass, and that job only runs after a PR from `release/0.4.0` exists. So the order is: the PR opens, the check passes, the PR merges into `main`, and then I tag `v0.4.0` on the merge commit.
````

## 08-only-shorter

### Run 1

````markdown
Task: rename the glossary file to match the skills we just installed. Open decision: whether I start a separate branch for this work.

Upstream renamed `CONTEXT.md` to `GLOSSARY.md` on 2026-09-24 (commit `b1f3390`). The installed skills look only for `GLOSSARY.md`. If we keep `CONTEXT.md`:

- **`domain-modeling` makes a second glossary.** It creates `GLOSSARY.md` when it settles its first term. The two glossaries will then disagree. That breaks your rule of one source for each term.
- **`tdd`, `pr` and `codebase-design` don't see your terms.** They read `GLOSSARY.md` "if it exists" and skip `CONTEXT.md` with no warning.

A note in `docs/agents/domain.md` can't fix this, because these skills never read that doc.

**What changes** (tracked files that mention `CONTEXT.md`):
- `CONTEXT.md` becomes `GLOSSARY.md`, with a new title.
- `AGENTS.md` (3 mentions), `docs/agents/domain.md` (7) and `MEMORY.md` (5). The 5 in `MEMORY.md` include the entry "A Skill term follows the CONTEXT.md term".
- Your `agent-instructions` skill and its tests have about 40 mentions in `SKILL.md`, the reference files, `evals.json` and `load-requests.json`. There I add `GLOSSARY.md` and keep `CONTEXT.md`, because other projects that install the skill can still use `CONTEXT.md`.

**What stays:** the `MEMORY.md` file itself. Upstream has nothing like it. It already does the job of upstream's `docs/adr/`, which you don't use.

**Branch:** `feature/glossary-rename` from `develop`, separate from `feature/agent-skills-setup`. The skill and test edits change how `agent-instructions` behaves, so its evals can need a new run.

My recommendation is to rename the file, and to do it on that separate branch.

Do I go ahead with `feature/glossary-rename`?
````

### Run 2

````markdown
Where we are: on 2026-09-24, upstream renamed its glossary file from `CONTEXT.md` to `GLOSSARY.md` in commit `b1f3390`. The open decision is whether we rename our glossary file too, on a new branch.

I recommend that we rename it. The skills we installed look only for `GLOSSARY.md`, and none of them mention `CONTEXT.md`. If we keep the old name:

- **`domain-modeling` will make a second glossary.** It creates `GLOSSARY.md` when it settles its first term. The two glossaries will then disagree, which breaks your rule of one source for each term.
- **`tdd`, `pr` and `codebase-design` will miss your terms.** They read `GLOSSARY.md` "if it exists", so they skip `CONTEXT.md` with no warning.

A note in `docs/agents/domain.md` will not fix this. These skills look for the file name directly and never read that doc.

**Files that change** (tracked files that mention `CONTEXT.md`):
- `CONTEXT.md` becomes `GLOSSARY.md`, with a new title.
- `AGENTS.md` (3 mentions), `docs/agents/domain.md` (7) and `MEMORY.md` (5). One of these is the entry "A Skill term follows the CONTEXT.md term".
- Your `agent-instructions` skill and its tests have about 40 mentions in `SKILL.md`, the reference files, `evals.json` and `load-requests.json`. There, I will add `GLOSSARY.md` and keep `CONTEXT.md`. Other projects that install your skill can still use `CONTEXT.md`, so the skill must handle both names.

**What stays:** `MEMORY.md`. Upstream has nothing like it. You do not use upstream's `docs/adr/`, and `MEMORY.md` already does that job.

I will do this on a new branch, `feature/glossary-rename`, from `develop`, apart from `feature/agent-skills-setup`. The skill and test edits change what `agent-instructions` does, so you can need to run its evals again.

My recommendation: yes, make the branch.

Should I go ahead with that branch?
````

### Run 3

````markdown
Where we are: on 2026-09-24, upstream renamed its glossary file from `CONTEXT.md` to `GLOSSARY.md` (upstream commit `b1f3390`). The open decision is whether we rename ours too, and on which branch.

Yes, rename it. The skills we just installed look only for `GLOSSARY.md` and never mention `CONTEXT.md`. If we keep the old name:

- **`domain-modeling` will create a second glossary.** It creates `GLOSSARY.md` when it settles its first term. The two glossaries will disagree, and that breaks your rule of one source for each term.
- **`tdd`, `pr` and `codebase-design` will skip your terms without a warning.** They read `GLOSSARY.md` only "if it exists".

A note in `docs/agents/domain.md` will not fix this. These skills look for the file name directly and never read that doc.

**What changes** (tracked files that mention `CONTEXT.md`):
- `CONTEXT.md` becomes `GLOSSARY.md`, with a new title.
- `AGENTS.md` (3 mentions), `docs/agents/domain.md` (7) and `MEMORY.md` (5), including the entry "A Skill term follows the CONTEXT.md term".
- Your `agent-instructions` skill and its tests: about 40 mentions in `SKILL.md`, the reference files, `evals.json` and `load-requests.json`. Here I add `GLOSSARY.md` and keep `CONTEXT.md`, because other projects that install the skill can still use `CONTEXT.md`.

**What stays:** `MEMORY.md`. Upstream has no equivalent. You don't use upstream's `docs/adr/`, and `MEMORY.md` already does that job.

The skill and test changes change what `agent-instructions` does, so its evals can need a new run. I recommend a separate branch, `feature/glossary-rename` from `develop`, apart from `feature/agent-skills-setup`.

Should I go ahead with the `feature/glossary-rename` branch?
````

