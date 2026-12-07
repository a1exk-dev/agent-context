# Memory

## Knowledge edits ride on their feature branch

Applies when: planning or building a feature produces an edit to `GLOSSARY.md` or `MEMORY.md`.

Guidance: Commit the edit on that feature's `feature/<name>` branch, so it merges into `develop` in the same pull request as the feature.

Reason: A term or lesson only matters once its feature lands, and the Operator wants the glossary and the feature to change together.

## ASD-STE100 content stays outside the repo

Applies when: an Agent instruction, script, or test needs the writing instructions or dictionary entries of ASD-STE100.

Guidance: Paraphrase the writing instructions in our own words, cite their numbers, and link to the official download. Load dictionary data only from the Operator's own copy of the standard. A shipped word list holds only our own technical nouns and verbs with our own meanings. It never holds a table that maps non-approved words to approved ones, because those pairs are dictionary content. Describe tools as STE-based, never as STE compliant or certified. Before you change this guidance, read the ASD-STE100 research in `docs/research/asd-ste100.md`.

Reason: ASD reserves every reproduction of the standard "in whole or in part", and certifies no tool.

## ISO standard text stays outside agent reads

Applies when: an agent researches or checks work against an ISO standard, for example ISO 24495-1.

Guidance: Work from the ISO catalogue page, the bodies that drafted the standard, and other public secondary sources. Cite the standard by number and title, and paraphrase its principles in our own words. Before an agent reads ISO preview pages or a purchased copy, get the Operator's confirmation that the licence allows AI use. Before you change this guidance, read the ISO 24495-1 research in `docs/research/iso-24495-1.md`.

Reason: The ISO Online Browsing Platform terms (2026-09-18) forbid AI ingestion, restatement, or summary of ISO content. ISO copyright covers every part of a standard.

## Skills and Rules target Codex, OpenCode, and Claude Code

Applies when: writing or changing a Skill or Rule, or deciding which agent platforms it supports.

Guidance: Make each Skill and Rule work on Codex, OpenCode, and Claude Code. Use only `name` and `description` frontmatter for behaviour. Point to other files with a plain sentence, not `@path`. Exception: in a Manual-only Skill, also write `disable-model-invocation: true` in the frontmatter. Give each Skill the file `skills/<category>/<name>/agents/openai.yaml`, which Codex reads. In this file, write `interface.display_name`, `interface.short_description`, `interface.default_prompt`, and `policy.allow_implicit_invocation`. Write `allow_implicit_invocation: false` only in a Manual-only Skill. `bun run check` fails for a Skill without `skills/<category>/<name>/agents/openai.yaml`. Leave other platforms, for example Copilot and Cursor, for a later effort. Before you change this guidance, read the agent platform research in `docs/research/agent-platforms.md`. Run the output tests, the load test, and the manual checks of a change to a Skill only on the platform of the session. When the runner of the test set cannot start that platform, first add the platform to the runner and to the grade scripts.

Reason: The Operator supports these three platforms for now and plans to add others later. See "Which jobs does the agent-instructions skill do?" (#6). A change to a Skill runs the tests of the Skill only on the platform of the session, so that a change needs one platform. The Skill text still targets the 3 platforms. See "Which rules make a change need tests on only the harness of the session?" (#278). Only Claude Code reads most other frontmatter fields or expands `@path`. OpenCode 2 also reads `disable-model-invocation`, and Codex reads `<name>/agents/openai.yaml` in place of `disable-model-invocation`. The target version of OpenCode is OpenCode 2. OpenCode 1 is not a target, and OpenCode 1 does not read `disable-model-invocation`. See "Spec: wtf Skill" (#234). On 2026-11-18, the Operator asked for `skills/<category>/<name>/agents/openai.yaml` in each Skill, so that Codex shows a display name and a short text for each Skill.

## A SKILL.md stays at 20,000 bytes or less

Applies when: writing or changing a `SKILL.md`, or changing the Skill size check in `scripts/check.ts`.

Guidance: Keep each `SKILL.md` at 20,000 bytes or less, about 5,000 tokens. Move detail into reference files, because reference files have no limit. The check fails over 20,000 bytes. It does not count lines.

Reason: After compaction, Claude Code keeps only the first 5,000 tokens of a Skill, so it loses the end of a longer file. Codex shell output has a limit of about 10,000 tokens. When Codex reads a longer `SKILL.md` with a shell command, it removes the middle of the file. OpenCode has no limit. No platform refuses to load a long file. See "Review findings: agent-instructions SKILL.md (round 1)" (#28).

## A Skill term follows the GLOSSARY.md term

Applies when: a Skill names an item that `GLOSSARY.md` also names.

Guidance: Use the `GLOSSARY.md` term in the Skill. Define the term in the Skill in a general form, because other projects install the Skill without this `GLOSSARY.md`.

Reason: The agent-instructions Skill said "Rule file" where `GLOSSARY.md` says "Rule". Its ISO 24495-1 reviewer reported the two names as a problem 2 times. See "Review findings: agent-instructions SKILL.md (round 1)" (#28).

## Test files live under tests/, outside the Skill folder

Applies when: adding test files, eval requests, or sample files for a Skill or Rule.

Guidance: Put them under `tests/` with a path that copies the repo layout: `tests/skills/<category>/<name>/` for a Skill and `tests/rules/<category>/<name>/` for a Rule. Keep the Skill folder for files the Skill reads at run time.

Reason: The `skills` CLI installs the full Skill folder, so test files inside it go to each project that installs the Skill. See "Which test prompts and pass criteria go in the skill's eval plan?" (#16).

## Eval runs stay at 5 at a time

Applies when: running output tests or load tests for a Skill or Rule.

Guidance: Run a maximum of 5 headless runs at the same time. Before you run more than 5 headless runs at the same time, ask the Operator. The graders and the Confirmers of the output tests are headless runs, so they count in the maximum of 5. Check the progress of the runs yourself, without a wait. Do not use sleep or delayed retries to wait until the usage limit resets.

Reason: More runs at the same time hit the Operator's usage limit. A run that hits the limit stops early, and its result does not count.

## Fix failed output tests before the full matrix

Applies when: output tests for a Skill or Rule fail in the full matrix at the end of an effort.

Guidance: Run only the failed output tests until every statement of these tests passes. Then run the full matrix again. For the output tests of one change, obey "After the reader test: the output tests and the manual checks" in `skills/writing/agent-instructions/references/review.md`. That section tells you to run only the touched tests with `--ids`. It also tells you to correct the text only one time.

Reason: The Operator wants agents to fix failures before they repeat tests that passed. The full matrix then checks the other topics. The full matrix runs one time at the end of an effort, because it costs too many tokens for one change. See "Spec: agent-instructions reviews that stop" (#256).

## The full matrix gets half of one 5-hour window

Applies when: running the full matrix of the test sets in `tests/skills/`, or changing what the full matrix runs.

Guidance: Keep the full matrix at a maximum of 50% of one 5-hour window, about $150 at API prices. Count the output runs, the graders, the Confirmers, the load-test runs, and the main session. Start the full matrix with `tests/skills/run-matrix.ts`, as "The full matrix" in the README of each test set tells. When the summary total and the main session cost more than $150, stop the reruns and ask the Operator. When the full matrix must cost less, take tokens first from the graders, then from the load tests.

Reason: One window is rarely empty when the full matrix starts. In the measurement of #331, the window was at 19.3% before the runs. The reruns of "Fix failed output tests before the full matrix" need room in the same window. A run that hits the usage limit does not count. The graders cost the most for the smallest change to what the output tests examine. See "Which part of one window does the full matrix get?" (#336).

## Output-test runs skip the review rounds

Applies when: changing the runner prompt or the statements of the output tests of the agent-instructions Skill.

Guidance: Tell each run to use the Skill. When `skills/writing/agent-instructions/references/review.md` asks for a reader test, tell each run to do the reader test and the vote of the reader test. Tell each run to start no loading, ASD-STE100, or ISO 24495-1 reviewer and no Confirmer for a reviewer. Write no statement whose only subject is a review round. Keep the review checks of `tests/skills/writing/agent-instructions/process.ts`, because they grade recorded runs.

Reason: The output tests show how well the Skill does its job. The review rounds used most of the 34M tokens of the 25 runs of the #209 matrix. Agents run the reviewers on each edit of the Skill before the matrix. The reader test stays, because it is the most important check of the written instruction. See #211.

## One check per message makes agents work in sequence

Applies when: an Agent instruction tells the agent to do several checks or tasks itself, one after the other, without subagents.

Guidance: Tell the agent to save each result with one tool call, sent alone in a new message. Keep the results in files, not in long message text.

Reason: In test 10 of the agent-instructions Skill (#17), Opus 5.5 put 3 checks in one tool call. The instruction only asked for a separate file per check. It almost never sent a required long report as message text in the middle of a run. The instruction "one tool call alone in a new message" passed 2 of 2 runs.

## The glossary file is GLOSSARY.md

Applies when: naming the project glossary file, or changing how a Skill finds the glossary of a project.

Guidance: Name the glossary of this repo `GLOSSARY.md`. In each Skill, accept `GLOSSARY.md` and `CONTEXT.md`, and use `GLOSSARY.md` when a project has the two files.

Reason: Since 2026-09-24, the mattpocock/skills Skills that this repo installs, for example `domain-modeling`, `tdd`, and `pr`, read only `GLOSSARY.md`. With `CONTEXT.md`, `domain-modeling` makes a second glossary. Projects that install our Skills can still use `CONTEXT.md`.

## Skills and Rules reach projects in different ways

Applies when: adding a file to a Skill, or telling a project how to get a Rule.

Guidance: Keep each file that a Skill uses in the folder of that Skill. Tell a project to copy the text of a Rule into its `AGENTS.md` or `CLAUDE.md`.

Reason: The `skills` CLI installs and tracks updates for each Skill folder alone. No installer for Rules exists yet.

## A Skill can ship a script for countable checks

Applies when: adding a file to a Skill or Rule, or making a Skill run a script to do its own work.

Guidance: A Skill can contain code files in any language, and a Rule can contain code blocks. A code file can be an example or a file that the agent copies into the project that installs the Skill. A Skill can also ship a script that does the countable checks of its own work. An example is `scripts/check.ts` of the agent-instructions Skill. Write the script as erasable TypeScript that runs with `node`, or as a POSIX `sh` script. A TypeScript script imports only `node:` built-ins and files inside the Skill folder. For a TypeScript script, state "Requires Node.js 22.18 or later" in `SKILL.md` and call the script with `node`. Call a `sh` script with `sh`. Do not call a script through its shebang. Leave each check that needs judgment to the agent. A Rule runs no script.

Reason: An LLM reviewer gives different verdicts for the same countable check in different runs, and a script gives the same verdict each time. See "Spec: deterministic agent-instructions reviewers and evals" (#130). No platform puts `bun` on the PATH, and the `skills` CLI runs no install step. A `sh` script that only runs Git needs no Node.js, so the semver Skill ships its Check script in `sh`. See "Which jobs does the semver Skill do?" (#155) item 11. See "How does a TypeScript script that a Skill ships run on the user's machine?" (#21). An example file gets its TypeScript configuration from the project that installs the Skill, so the TypeScript check of this repository skips Skills and Rules. It examines only the `scripts/` folders of Skills.

## The check and source-branch job names stay

Applies when: an agent edits the `check` job or the `source-branch` job in `.github/workflows/check.yml`.

Guidance: Keep the job IDs `check` and `source-branch`. Add no `name:` value to these jobs. Before you change these IDs or add a `name:` value, ask the Operator, because only the Operator changes the rulesets.

Reason: The `main` ruleset waits for the jobs `check` and `source-branch` to pass, and the `develop` ruleset waits for `check`. GitHub finds each job by its `name:` value, or by its job ID when the job has no `name:` value. When that name changes, no pull request can merge into a branch if its ruleset contains the old name. See "What happens to gitflow.yml's inline bash step?" (#36).

## The check container has no Git

Applies when: writing a unit test that `docker compose run --rm bun run check` runs.

Guidance: Do not run `git` in a unit test. Keep the code that runs Git small, and test its parsers with saved Git output. The eval runners run Git on the host.

Reason: The `oven/bun` image of `Dockerfile` has no Git, so a unit test that runs `git` fails in the check. The semver eval frame (#165) tests its Git state parser with saved output.

## The question text holds the data of an approval

Applies when: a Skill asks the Operator to approve a change with a question tool, for example a Commit review or a push.

Guidance: Tell the agent to put the data of the approval in the text of the question, before the answers. Do not tell the agent to show the data in a message before the question. Keep the data short: for a commit, one stat line for each file, not the full diff.

Reason: In interactive Claude Code sessions, the question dialog can hide the text that the agent writes before the question. The Operator also does not see the output of a command. The M1, M2, and M3 runs of the git-commit Skill showed only a one-line summary before the question. See "Commit review shows a one-line summary instead of the diff and message" (#91).

## A subagent report carries the instructions for the main agent

Applies when: a Skill tells a subagent to stop and give a result to the main agent, for example a Commit review.

Guidance: Tell the subagent to put the instruction for the main agent at the start of its report, for example "load the git-commit skill". Do not rely only on an instruction in the Skill for the main agent.

Reason: In M10 of the git-commit Skill, the main agent did not load the Skill in 3 of 3 runs. It put only a summary of the Commit review of the subagent in the question. With the instruction in the report, the main agent loaded the Skill and showed the full Commit review in 2 of 2 runs. See "Commit review shows a one-line summary instead of the diff and message" (#91).

## The glossary only permits a word in a review

Applies when: changing the reviewers of the agent-instructions Skill, its rule marks, or the term checks of its `scripts/check.ts`.

Guidance: Give no reviewer `MEMORY.md` or the glossary as a rule source. A reviewer reads the glossary only to examine a word that it found, and the glossary can then permit the word. Give no mark and no script check to a rule that compares the text with the glossary. A reviewer reviews `MEMORY.md` or the glossary only when the job changed that file.

Reason: The Skill runs in projects that have no glossary and no `MEMORY.md`. In round 4 of "One review and one full output-test matrix" (#265), 2 of the 6 confirmed findings came only from the `_Avoid_` list of this repo. The Operator decided this in "Reviewers do not depend on the glossary or MEMORY.md" (#268). "Which term checks go into scripts/check.ts?" (#299) removed the bold-term check, the last check of `scripts/check.ts` that read the glossary.

## Each Skill has 2 links for the agents of this repository

Applies when: adding a Skill folder `skills/<category>/<name>/`, or changing the link check in `scripts/check.ts`.

Guidance: For each Skill, make the 2 symbolic links `.claude/skills/<name>` and `.agents/skills/<name>`. Make each link point to exactly `../../skills/<category>/<name>`. `bun run check` fails for a Skill without these 2 links. The check does not examine third-party Skills in `.agents/skills/`. It also does not examine a link whose Skill is gone.

Reason: Without the 2 links, no agent in this repository can load the Skill. The commit that added `skills/writing/wtf` did not add the 2 links of the wtf Skill. No agent loaded the wtf Skill until "feat(agent-instructions): add reviews that stop" (#272) added them. The Operator decided the check in "How does the repository stop a new Skill without its links?" (#273).

## A tested quote of review.md comes from outside its prompts

Applies when: writing the tested quotes of a reader test for `skills/writing/agent-instructions/references/review.md`.

Guidance: Do not use a line of a prompt in `skills/writing/agent-instructions/references/review.md` as a tested quote. Use a line outside the prompts, for example a step or a rule.

Reason: A reader copies the lines of a prompt into its report but quotes only the placeholder lines. A reader can also quote its own reader prompt, because the reader prompt holds the same lines as `skills/writing/agent-instructions/references/review.md`. See "Do the labels "Instruction files:" and "Report:" in review.md stay?" (#291).

## The "Do not use" column gives no script check

Applies when: adding a term check to `scripts/check.ts` of the agent-instructions Skill, or changing the "Do not use" column of `skills/writing/agent-instructions/references/technical-terms.md`.

Guidance: Keep the words of the "Do not use" column as examples for the author. Give them no script check. Leave rules 1.11 and 6.2 to the ASD-STE100 reviewer.

Reason: The same word often names a different item, for example "header" for the first line of a commit message. A scan of the Skills and Rules gave about 100 hits and 0 true findings. No confirmed 1.11 or 6.2 finding of review rounds 1 to 25 used a word of the column. See "Which term checks go into scripts/check.ts?" (#299).

## Each reviewer examines one file

Applies when: changing how many reviewers `skills/writing/agent-instructions/references/review.md` starts, or what one reviewer examines.

Guidance: Start one reviewer of each class for each file of a round, with all rules of its class. Do not give one reviewer all files, one rule group, or one section. Keep one vote for each reviewer class: 2 Confirmers for the reports of all files of that class, and a third Confirmer for the splits.

Reason: The measurement "Recall of the review.md reviewers and of rule-group reviewers" (#310) compared these units. One reviewer for each file confirmed 14.3 points more ASD-STE100 findings than one reviewer for all files. For ISO 24495-1, the difference was 10.7 points. One ASD-STE100 rule group for all files confirmed 4.3 points fewer than one file, with 5 reviewers in place of 1. The Operator decided this in "Does each reviewer examine one rule group or one section?" (#298) and "One reviewer for each class and file in review.md" (#313).
