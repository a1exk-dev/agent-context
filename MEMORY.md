# Memory

## ASD-STE100 content stays outside the repo

Applies when: an Agent instruction, script, or test needs the writing rules or dictionary entries of ASD-STE100, or a Skill ships a word list.

Guidance: Write the writing rules in our own words, give their rule numbers, and give the URL of the official download page. Load dictionary entries only from the Operator's own copy of the standard. In a word list that a Skill ships, put only our own technical nouns and verbs, and give each of them only our own meaning. A table that gives approved words for words that are not approved is a part of the dictionary. Do not put this table in the word list. Before you change this guidance, read the ASD-STE100 research in `docs/research/asd-ste100.md`.

Reason: ASD reserves every reproduction of the standard "in whole or in part", and certifies no tool.

## ISO standard text stays outside agent reads

Applies when: an agent researches or checks work against an ISO standard, for example ISO 24495-1.

Guidance: Work from the ISO catalogue page, the bodies that drafted the standard, and other public secondary sources. Give the number and the title of the standard. Write its principles in our own words, only from these public sources. Before an agent reads ISO preview pages or a purchased copy, get the Operator's confirmation that the licence allows AI use. Before you change this guidance, read the ISO 24495-1 research in `docs/research/iso-24495-1.md`.

Reason: The ISO Online Browsing Platform terms (2026-09-18) forbid AI ingestion, restatement, or summary of ISO content. ISO copyright covers every part of a standard.

## The check container has no Git

Applies when: writing a unit test that `docker compose run --rm bun run check` runs.

Guidance: Do not run the real `git` in a unit test. Keep the code that runs Git small. In the test, give saved Git output to the functions that read the Git output. Or put a fake `git` first on the PATH, as `tests/src/skills/engineering/semver/check-script.test.ts` does. The script `src/skills/writing/agent-instructions/scripts/run-tests.ts` runs Git outside the `oven/bun` image.

Reason: The `oven/bun` image of `Dockerfile` has no Git, so a unit test that runs `git` fails in `docker compose run --rm bun run check`. The unit tests of `src/skills/writing/agent-instructions/scripts/run-tests.ts` read saved platform output from `tests/src/skills/writing/agent-instructions/scripts/fixtures/`. Some of these files also give saved Git output: HEAD and the `git status --porcelain` lines.

## A pull request for a Skill shows the passed test process

Applies when: an agent opens a pull request that adds or changes a Skill, or marks such a pull request ready for review.

Guidance: First, run the test process of the `agent-instructions` Skill on the last commit of the branch. The test process has 4 checks: the self-check, the reader test, the output tests, and the load test. Only when each check passes on that commit, open the pull request or mark it ready for review. In the pull request text, give the SHA of the tested commit and the result of each check. Also give the result of each output test and of each request of the load test. When a later commit changes the Skill, run the test process again on the new last commit before the merge. Do not save these results in the repository, because the repository keeps no test data for a Skill. Before you change this guidance, read `docs/adr/0001-agent-instructions-owns-the-test-process.md`.

Reason: `bun run check` examines only the form of a Skill. Only the output tests and the load test show that an agent obeys the Skill. In issue #506, the Skill changed after its last test process, and its pull request was ready for review with untested text.
