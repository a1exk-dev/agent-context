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
