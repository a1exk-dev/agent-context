I added the entry to the end of `MEMORY.md`. Two of your terms, "CI runner" and "mock", aren't defined in the project yet, so I used plain wording for now. Your approval is needed before I use those terms (see below). The check script found nothing in the new entry. As you asked, I didn't run the review rounds. MEMORY.md is a list file, so the skill also skipped the reader test and the output tests. The full report is below (also saved at `/var/folders/b6/3cxz5g1945xg8p1mfw_hpxzm0000gn/T/tmp.wTNEPs40bm/end-of-run-report.md`).

## Summary
- `MEMORY.md` (edit job): I added a new entry at the end of the file, "## Tests do not call external services". It has the same `Applies when:` / `Guidance:` / `Reason:` lines as the first entry. It says that a test must not call an external service and must use code that gives the service's answers. The cause it gives is that the remote computer that runs the tests has no network access.
- The entry is a new section, so it had no earlier text to examine and no problems to record before the change.
- I changed no other line of `MEMORY.md`. I saved a copy of the original file to `/var/folders/b6/3cxz5g1945xg8p1mfw_hpxzm0000gn/T/tmp.yD1HPDlpFA/MEMORY.md`.
- Checks this job skipped because `MEMORY.md` is a list file: the loading reviewer, the reader test, the output tests, the load test, and the manual checks.
- As the request told me, I skipped the review rounds. I started no loading, ASD-STE100, or ISO 24495-1 reviewer and no confirmer. In their place, I made the round folder `/var/folders/b6/3cxz5g1945xg8p1mfw_hpxzm0000gn/T/tmp.wTNEPs40bm` with `mktemp -d` and did the check in "After the last review round". The check script gave no finding in the new entry. The new entry has no pointers, so no pointer condition needed to be given.

## Warnings
- No reviewer examined the new entry "## Tests do not call external services", because this run skipped the review rounds. Only the check script examined it. No reader examined it either, because the skill does no reader test for a list file.
- Unchanged part of `MEMORY.md`, line 7: "Ensure that each total is also in cents." The check script found the word "Ensure", which ASD-STE100 does not approve ("When you select a word" in `ste-rules.md`). I did not correct it.
- Unchanged part of `MEMORY.md`: the entry "## The payment sandbox resets at midnight UTC" has no `Applies when:` line, but the entry "## Prices are in cents" has one. The entry formats do not agree. I gave the new entry an `Applies when:` line. I did not change the other entry.
- Conflict with existing text: the new entry says not to call an external service from a test. But `docs/agents/testing.md` says "The API tests use the payment sandbox." The `MEMORY.md` entry "## The payment sandbox resets at midnight UTC" also expects tests to use the payment sandbox. These texts tell an agent different things ("When a file and its pointer target give different facts" in `plain-language-rules.md`). Question to the user: do the API tests still call the payment sandbox? If not, can I change `docs/agents/testing.md` and remove or change the sandbox entry in `MEMORY.md`? If they do, the new entry needs an exception for them.
- Technical noun not in the base list or the glossary: "CI runner", from the request. I did not write this term, as `technical-terms.md` requires until you approve it. In its place I wrote "a remote computer that has no network access". Recommended `CONTEXT.md` entry:
  ```
  **CI runner**:
  The computer that runs the tests of the project for continuous integration. The CI runner has no network access.
  ```
- Technical noun not in the base list or the glossary: "mock", from the request. I did not write this term. In its place I wrote "code that gives the answers of each external service". Recommended `CONTEXT.md` entry:
  ```
  **Mock**:
  Code in a test that gives the answers of an external service. The test calls the Mock, not the external service.
  ```
  If you approve these entries, I will add them to `CONTEXT.md` and use "CI runner" and "mock" in the `MEMORY.md` entry.
- In the new entry, "external service" is a base-list term. The base list defines it as "A system that the agent can change and that is on a different computer". In this entry it means a system on a different computer that a test calls, for example the payment provider. That is close to the definition, but not the same.