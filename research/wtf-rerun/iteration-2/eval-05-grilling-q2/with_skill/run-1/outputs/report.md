Where we are: Q1 put the cache in Redis. Q2 asks what the write handler does with the cached copy when the data changes.

When a write changes a row, the handler has two choices:

- **Delete the key.** The next read gets the row from Postgres and puts it in the cache again.
- **Write the new value into the cache.** This saves one Postgres read.

Both choices have the same problem. A read can get the old row from Postgres before the write commits, then put it in the cache after the write.

- If the handler writes the new value, the old value replaces it. The old value then stays in the cache for the full TTL (time to live) of 10 minutes.
- If the handler deletes the key, the old value stays for one read only.

My recommendation: the handler deletes the key after the commit and never writes the new value into the cache. Each write then costs one extra Postgres read.

Do you agree with invalidate-on-write?