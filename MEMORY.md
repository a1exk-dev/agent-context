# Memory

## ASD-STE100 content stays outside the repo

Applies when: an Agent instruction, script, or test needs the writing rules or dictionary entries of ASD-STE100, or a Skill ships a word list.

Guidance: Write the writing rules in our own words, give their rule numbers, and give the URL of the official download page. Load dictionary data only from the Operator's own copy of the standard. A word list that a Skill ships contains only our own technical nouns and verbs with our own meanings. The word list never contains a table that gives approved words for words that are not approved. These pairs are a part of the dictionary. Before you change this guidance, read the ASD-STE100 research in `docs/research/asd-ste100.md`.

Reason: ASD reserves every reproduction of the standard "in whole or in part", and certifies no tool.

## ISO standard text stays outside agent reads

Applies when: an agent researches or checks work against an ISO standard, for example ISO 24495-1.

Guidance: Work from the ISO catalogue page, the bodies that drafted the standard, and other public secondary sources. Give the number and the title of the standard. Write its principles in our own words, only from these public sources. Before an agent reads ISO preview pages or a purchased copy, get the Operator's confirmation that the licence allows AI use. Before you change this guidance, read the ISO 24495-1 research in `docs/research/iso-24495-1.md`.

Reason: The ISO Online Browsing Platform terms (2026-09-18) forbid AI ingestion, restatement, or summary of ISO content. ISO copyright covers every part of a standard.

## The check container has no Git

Applies when: writing a unit test that `docker compose run --rm bun run check` runs.

Guidance: Do not run the real `git` in a unit test. Keep the code that runs Git small. In the test, give saved Git output to the functions that read the Git output. Or put a fake `git` first on the PATH, as `tests/skills/engineering/semver/check-script.test.ts` does. The script `skills/writing/agent-instructions/scripts/run-tests.ts` runs Git outside the `oven/bun` image.

Reason: The `oven/bun` image of `Dockerfile` has no Git, so a unit test that runs `git` fails in `docker compose run --rm bun run check`. The unit tests of `skills/writing/agent-instructions/scripts/run-tests.ts` read saved platform output from `tests/skills/writing/agent-instructions/scripts/fixtures/`. Some of these files also give saved Git output: HEAD and the `git status --porcelain` lines.

## The question text holds the data of an approval

Applies when: a Skill asks the Operator to approve a change with a question tool, for example a Commit review or a push.

Guidance: Tell the agent to put the data of the approval in the text of the question, before the answers. Do not tell the agent to show the data in a message before the question. Keep the data short: for a commit, one stat line for each file, not the full diff.

Reason: In interactive Claude Code sessions, the question dialog can hide the text that the agent writes before the question. The Operator also does not see the output of a command. The M1, M2, and M3 runs of the git-commit Skill showed only a one-line summary before the question. See "Commit review shows a one-line summary instead of the diff and message" (#91).

## A subagent report carries the instructions for the main agent

Applies when: a Skill tells a subagent to stop and give a result to the main agent, for example a Commit review.

Guidance: Tell the subagent to put the instruction for the main agent at the start of its report, for example "load the git-commit skill". Do not rely only on an instruction in the Skill for the main agent.

Reason: In M10 of the git-commit Skill, the main agent did not load the Skill in 3 of 3 runs. It put only a summary of the Commit review of the subagent in the question. With the instruction in the report, the main agent loaded the Skill and showed the full Commit review in 2 of 2 runs. See "Commit review shows a one-line summary instead of the diff and message" (#91).
