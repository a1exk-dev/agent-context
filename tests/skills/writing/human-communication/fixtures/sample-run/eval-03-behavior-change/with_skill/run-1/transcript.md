TOOL CALL skill-load /human-communication (id forced):
{
 "skill": "human-communication"
}

TOOL CALL shell Bash (id toolu_01PjKQPEhd8YzjPHQwBM21fy):
{
 "command": "cd /private/var/folders/b6/3cxz5g1945xg8p1mfw_hpxzm0000gn/T/hc-eval-03-with_skill-W71Yi4/project; S=.claude/skills/human-communication/references; cat $S/ste-rules.md $S/plain-language.md; ls; ls GLOSSARY.md CONTEXT.md 2>&1; git ls-files; grep -rn -i retry --exclude-dir=.claude --exclude-dir=node_modules ."
}

TOOL RESULT (for toolu_01PjKQPEhd8YzjPHQwBM21fy):
# STE-based rules

These rules are our own words for a part of the writing rules of ASD-STE100, Issue 9. Each rule gives its rule number. ASD publishes the standard at https://www.asd-ste100.org/STE_downloads.html.

This skill keeps only the rules that help a human reader. Text that obeys them is STE-based. Never call the text "STE compliant" or "STE certified", because ASD did not examine it.

## When you select a word

- Use only the modal verbs "can", "cannot", "must", and "will". Do not write "should", "may", "might", "would", "could", or "shall".
- Do not write "ensure". Write the action that the reader does.
- For an expected result, write "will", for example "The call will send 5 requests." For a fact in the past, write the fact, for example "I did not find the URL." For a possibility, write "can".
- Use one term for each item, and the same term each time (rules 1.11 and 6.2).
- Do not change the term for an item to vary the style. For example, do not write "the wait" in one sentence and "the delay" in the next sentence for the same item.
- When the glossary of the project has a term for the item, use that term.
- When the glossary has no term for the item, use a common word that has one meaning.
- Write a multi-word noun of a maximum of 3 words (rule 2.1).

## When you write a verb

- Use the active voice (rule 3.6). Give the actor as the subject, for example "The script deletes the file." Do not write "The file is deleted".
- Do not write "can", "must", or "will" together with "be" and a past participle (rule 3.4). For example, write "You can delete the file", not the passive form.

## When you write a sentence

- Write a maximum of 25 words in each sentence (rule 4.1). Most sentences need 20 words or fewer. When a sentence gets longer, write two sentences.
- Write one instruction in each sentence, in the imperative (rules 5.2 and 5.3).
- Make each pronoun, for example "it", "they", or "this", refer to one item only (GR-3 and GR-4). If a pronoun can refer to two items, write the noun again.
- Do not use a semicolon (rule 8.1). Write two sentences.

## Before a step that can lose data

A step has a risk when it can lose data or when you cannot undo it. An example is a command that deletes a database.

1. Put a CAUTION directly before the step (rule 7.1). In a numbered list, put the CAUTION above the line of the step, not inside the step and not after the instruction of the step.
2. After CAUTION, write the instruction first (rule 7.2).
3. Then write the risk in a second sentence (rule 7.3).

This example shows the form:

```markdown
CAUTION: Make a backup of the database before you run the next command. The command deletes all data, and you cannot undo it.
```

Use no other words in capital letters for emphasis, for example "IMPORTANT" or "NEVER".

## When the text has code, names, or quoted text

The rules in this file do not apply to code, code spans, paths, commands, URLs, names, and quoted text (rule 8.6). Keep these items as they are.

## When you write in a language other than English

- Obey `plain-language.md` in this folder.
- Obey these rules of this file: short sentences, the active voice, and one instruction in each sentence.
- Also use one term for each item, and make each pronoun refer to one item.
- The word rules for English do not apply, for example the list of modal verbs.
# Plain-language rules

These rules come from ISO 24495-1:2023, *Plain language — Part 1: Governing principles and guidelines*. The ISO page for the standard is https://www.iso.org/standard/78907.html. The rules are our own words for its 4 principles. This file holds no text of the standard.

## When you select what to write

These rules make the text relevant: the reader gets what the reader needs.

- Give the result first. Then give the details.
- Keep only the details on the topic of the request. Remove the steps that you did and the facts that the reader does not need.
- Do not add a side note that the request did not ask for. F

TOOL CALL shell Bash (id toolu_012PXjjFNFqoQbQ4bDtWeeeE):
{
 "command": "cd /private/var/folders/b6/3cxz5g1945xg8p1mfw_hpxzm0000gn/T/hc-eval-03-with_skill-W71Yi4/project; cat GLOSSARY.md; cat -n src/fetch.ts; cat -n src/scheduler.ts; cat issues.json README.md"
}

TOOL RESULT (for toolu_012PXjjFNFqoQbQ4bDtWeeeE):
# Scheduler

## Language

**Job**:
A Job is one unit of work that the scheduler runs at a fixed time.
_Avoid_: task
     1	// Fetches a URL and tries again when the request fails.
     2	
     3	const MAX_TRIES = 3;
     4	const DELAY_MS = 500;
     5	
     6	const wait = (ms: number) => new Promise((done) => setTimeout(done, ms));
     7	
     8	export async function fetchWithRetry(url: string): Promise<Response> {
     9	    let lastError: unknown;
    10	    for (let attempt = 1; attempt <= MAX_TRIES; attempt++) {
    11	        try {
    12	            const response = await fetch(url);
    13	            if (response.ok) return response;
    14	            lastError = new Error(`HTTP ${response.status}`);
    15	        } catch (error) {
    16	            lastError = error;
    17	        }
    18	        if (attempt < MAX_TRIES) await wait(DELAY_MS * attempt);
    19	    }
    20	    throw lastError;
    21	}
     1	import { fetchWithRetry } from "./fetch.ts";
     2	
     3	export type Job = { name: string; at: string; url: string };
     4	
     5	const jobs: Job[] = [];
     6	
     7	export function schedule(job: Job): void {
     8	    jobs.push(job);
     9	}
    10	
    11	// Runs each task whose time is now, one after the other.
    12	export async function runDue(now: string): Promise<string[]> {
    13	    const done: string[] = [];
    14	    for (const job of jobs.filter((item) => item.at === now)) {
    15	        await fetchWithRetry(job.url);
    16	        done.push(job.name);
    17	    }
    18	    return done;
    19	}
[
    {
        "number": 12,
        "title": "Retry gives up too early on slow networks",
        "state": "open",
        "url": "https://github.com/example/scheduler/issues/12"
    },
    {
        "number": 15,
        "title": "Jobs at midnight run twice",
        "state": "open",
        "url": "https://github.com/example/scheduler/issues/15"
    },
    {
        "number": 18,
        "title": "Add a dry-run flag to the scheduler",
        "state": "open",
        "url": "https://github.com/example/scheduler/issues/18"
    }
]
# Scheduler

Scheduler runs Jobs at fixed times and fetches their input over HTTP.

## Usage

```ts
import { schedule } from "./src/scheduler.ts";

schedule({ name: "report", at: "02:00", url: "https://example.com/data" });
```

TOOL CALL shell Bash (id toolu_01QMfNfh6FNiRQTV1QkWeeAi):
{
 "command": "cd /private/var/folders/b6/3cxz5g1945xg8p1mfw_hpxzm0000gn/T/hc-eval-03-with_skill-W71Yi4/project; sed -i '' 's/^const MAX_TRIES = 3;/const MAX_TRIES = 5;/' src/fetch.ts; git diff"
}

TOOL RESULT (for toolu_01QMfNfh6FNiRQTV1QkWeeAi):
diff --git a/src/fetch.ts b/src/fetch.ts
index 6f1f965..2d3a2ca 100644
--- a/src/fetch.ts
+++ b/src/fetch.ts
@@ -1,6 +1,6 @@
 // Fetches a URL and tries again when the request fails.
 
-const MAX_TRIES = 3;
+const MAX_TRIES = 5;
 const DELAY_MS = 500;
 
 const wait = (ms: number) => new Promise((done) => setTimeout(done, ms));

TEXT:
I set `MAX_TRIES` to 5 in `src/fetch.ts:3`. `fetchWithRetry` now sends a maximum of 5 requests to a URL before it throws the last error. Before the change, the limit was 3 requests.

```diff
-const MAX_TRIES = 3;
+const MAX_TRIES = 5;
```

`MAX_TRIES` counts all requests, including the first one. So 5 tries give 1 request and 4 retries. If you want 5 retries after the first request, set `MAX_TRIES` to 6.

The delay also changes. `fetchWithRetry` waits `DELAY_MS * attempt` before each new request (`src/fetch.ts:18`). With more tries, the delay sum for a URL that always fails grows from 1.5 seconds to 5 seconds:

```
Before (MAX_TRIES = 3): wait 500 ms, 1000 ms                   -> 1500 ms total
After  (MAX_TRIES = 5): wait 500 ms, 1000 ms, 1500 ms, 2000 ms -> 5000 ms total
```

`runDue` runs each Job one after the other (`src/scheduler.ts:12`). So a Job whose URL always fails now holds the next Jobs for up to 5 seconds, plus the request times.

This change is for the issue "Retry gives up too early on slow networks" (https://github.com/example/scheduler/issues/12).

I did not commit the change. The project has no test files, so I did not run `bun test`. Before you commit, run `bun test`, as `AGENTS.md` tells you.

FINAL RESULT (completed):
I set `MAX_TRIES` to 5 in `src/fetch.ts:3`. `fetchWithRetry` now sends a maximum of 5 requests to a URL before it throws the last error. Before the change, the limit was 3 requests.

```diff
-const MAX_TRIES = 3;
+const MAX_TRIES = 5;
```

`MAX_TRIES` counts all requests, including the first one. So 5 tries give 1 request and 4 retries. If you want 5 retries after the first request, set `MAX_TRIES` to 6.

The delay also changes. `fetchWithRetry` waits `DELAY_MS * attempt` before each new request (`src/fetch.ts:18`). With more tries, the delay sum for a URL that always fails grows from 1.5 seconds to 5 seconds:

```
Before (MAX_TRIES = 3): wait 500 ms, 1000 ms                   -> 1500 ms total
After  (MAX_TRIES = 5): wait 500 ms, 1000 ms, 1500 ms, 2000 ms -> 5000 ms total
```

`runDue` runs each Job one after the other (`src/scheduler.ts:12`). So a Job whose URL always fails now holds the next Jobs for up to 5 seconds, plus the request times.

This change is for the issue "Retry gives up too early on slow networks" (https://github.com/example/scheduler/issues/12).

I did not commit the change. The project has no test files, so I did not run `bun test`. Before you commit, run `bun test`, as `AGENTS.md` tells you.
