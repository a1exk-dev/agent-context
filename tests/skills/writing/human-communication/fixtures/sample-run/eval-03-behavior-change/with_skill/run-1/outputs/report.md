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