TOOL CALL skill-load /agent-instructions (id forced):
{
 "skill": "agent-instructions"
}

TOOL CALL shell Bash (id toolu_01KE8GmnV98ERwW4ByJx1UHU):
{
 "command": "cd /private/var/folders/b6/3cxz5g1945xg8p1mfw_hpxzm0000gn/T/ai-eval-05-with_skill-AbIt4y/project; git ls-files; find . -name \"MEMORY.md\" -not -path \"./node_modules/*\"; S=.claude/skills/agent-instructions; ls $S $S/references $S/scripts",
 "description": "List project files and skill references"
}

TOOL RESULT (for toolu_01KE8GmnV98ERwW4ByJx1UHU):
.agents/skills/.gitkeep
.claude/settings.json
.claude/skills/agent-instructions/SKILL.md
.claude/skills/agent-instructions/agents/openai.yaml
.claude/skills/agent-instructions/references/agent-skills-spec.md
.claude/skills/agent-instructions/references/end-of-run-report.md
.claude/skills/agent-instructions/references/loading-rules.md
.claude/skills/agent-instructions/references/plain-language-rules.md
.claude/skills/agent-instructions/references/review.md
.claude/skills/agent-instructions/references/ste-rules.md
.claude/skills/agent-instructions/references/technical-terms.md
.claude/skills/agent-instructions/scripts/check.ts
AGENTS.md
CHANGELOG.md
CLAUDE.md
CONTEXT.md
MEMORY.md
Makefile
docs/agents/style.md
docs/agents/testing.md
package.json
src/order-total.ts
./MEMORY.md
.claude/skills/agent-instructions:
agents
references
scripts
SKILL.md

.claude/skills/agent-instructions/references:
agent-skills-spec.md
end-of-run-report.md
loading-rules.md
plain-language-rules.md
review.md
ste-rules.md
technical-terms.md

.claude/skills/agent-instructions/scripts:
check.ts

TOOL CALL shell Bash (id toolu_01VtgF1kEUZ5x4ywEK3WKmQY):
{
 "command": "cd /private/var/folders/b6/3cxz5g1945xg8p1mfw_hpxzm0000gn/T/ai-eval-05-with_skill-AbIt4y/project; for f in MEMORY.md CONTEXT.md docs/agents/testing.md Makefile package.json .claude/settings.json; do echo \"=== $f\"; cat -A $f | head -80; done",
 "description": "Show project instruction files"
}

TOOL RESULT (for toolu_01VtgF1kEUZ5x4ywEK3WKmQY):
=== MEMORY.md
cat: illegal option -- A
usage: cat [-belnstuv] [file ...]
=== CONTEXT.md
cat: illegal option -- A
usage: cat [-belnstuv] [file ...]
=== docs/agents/testing.md
cat: illegal option -- A
usage: cat [-belnstuv] [file ...]
=== Makefile
cat: illegal option -- A
usage: cat [-belnstuv] [file ...]
=== package.json
cat: illegal option -- A
usage: cat [-belnstuv] [file ...]
=== .claude/settings.json
cat: illegal option -- A
usage: cat [-belnstuv] [file ...]

TOOL CALL shell Bash (id toolu_01SqVcuM3zFvkde2gKQsP9Dg):
{
 "command": "cd /private/var/folders/b6/3cxz5g1945xg8p1mfw_hpxzm0000gn/T/ai-eval-05-with_skill-AbIt4y/project; for f in MEMORY.md CONTEXT.md docs/agents/testing.md Makefile package.json .claude/settings.json; do echo \"=== $f\"; cat -et $f; done",
 "description": "Show project instruction files"
}

TOOL RESULT (for toolu_01SqVcuM3zFvkde2gKQsP9Dg):
=== MEMORY.md
# Memory$
$
## Prices are in cents$
$
Applies when: code reads or writes a price.$
$
Guidance: Store each price as an integer number of cents. Ensure that each total is also in cents.$
$
Reason: Floating-point prices gave rounding errors in totals in 2025.$
$
## The payment sandbox resets at midnight UTC$
$
Guidance: Create the test data inside the test. Do not depend on data from an earlier day.$
$
Reason: The payment provider deletes all sandbox data each day at 00:00 UTC.$
=== CONTEXT.md
# Context$
$
**Customer**:$
A person or a company that buys from the shop. A Customer has one account.$
_Avoid_: client$
$
**Order**:$
A request from a Customer to buy one or more Products. An Order has a status: open, paid, shipped, or canceled.$
$
**Product**:$
An item that the shop sells. Each Product has one price and one stock count.$
=== docs/agents/testing.md
# Testing notes$
$
- `make test` runs the unit tests and the API tests.$
- The API tests use the payment sandbox. Create the test data inside each test.$
- Run one test file with `pnpm vitest run <path>`.$
=== Makefile
.PHONY: test check$
$
test:$
^Ipnpm vitest run$
$
check: test$
^Ipnpm tsc --noEmit$
=== package.json
{$
    "name": "shop-api",$
    "version": "1.4.0",$
    "private": true,$
    "packageManager": "pnpm@10.4.0",$
    "scripts": {$
        "test": "vitest run",$
        "fmt": "prettier --write ."$
    }$
}$
=== .claude/settings.json
{}$

TOOL CALL shell Bash (id toolu_01FoembWdJEuyqQHPnQviPbF):
{
 "command": "cd /private/var/folders/b6/3cxz5g1945xg8p1mfw_hpxzm0000gn/T/ai-eval-05-with_skill-AbIt4y/project/.claude/skills/agent-instructions/references; cat loading-rules.md",
 "description": "Read loading rules reference"
}

TOOL RESULT (for toolu_01FoembWdJEuyqQHPnQviPbF):
# Loading rules

This file gives the loading rules, which are tier 1, and the steps that use them. The loading rules are applicable to each Agent instruction. They are not applicable to other files, for example `README.md` or `.claude/settings.json`.

## Before you use this file

If `SKILL.md` of this skill is not in your context window, read it before you use this file. `SKILL.md` defines the terms, the tiers, and the end-of-run report.

## When you find the target platforms

When you find the target platforms, examine the project files for these signals:

| Signal | Target platforms |
|---|---|
| `CLAUDE.md` or `.claude/` | Claude Code |
| `AGENTS.md` or `.agents/` | Codex and OpenCode |
| `.opencode/` or `opencode.json` | OpenCode |

A folder is a signal also when it contains only `.gitkeep`. A request that gives one target platform agrees with the signals when the signals include that platform.

If you find no signal, or a signal does not agree with the request, speak to the user one time. Get the names of the target platforms from the user. The project selects its target platforms. Do not add a platform that is not a target platform of the project.

## When you select a feature

Write only features that Codex, OpenCode, and Claude Code all read. This rule is also applicable when Claude Code is the only target platform, because the project can add a target platform later.

- Do not write `.claude/rules/`, frontmatter that only Claude Code reads, or `AGENTS.override.md`. (script check)
- When you write a Manual-only Skill, read "When you write the folder and the frontmatter" in `agent-skills-spec.md`. That section gives the exception for `disable-model-invocation`.
- Write no `@path` line, but you can write the `@AGENTS.md` line in `CLAUDE.md`. (script check)

When the user tells you clearly to write a feature that only one platform reads, write it. This rule is also applicable to the items in the list above. For an `@path` line, put the line in `CLAUDE.md` after the `@AGENTS.md` line. Then add a warning. The warning gives the platforms that do not read the feature and the alternative that all three platforms read. For an `@path` line in `CLAUDE.md`, the alternative is a pointer in `AGENTS.md`. If `AGENTS.md` has a pointer to the same file, the alternative is a change to the condition of that pointer. When the user wants the file in each session, use the condition "At the start of each session". When two rules give a warning for the same feature, write one warning.

## When you write or edit an entry file

- When the write job has Claude Code and Codex or OpenCode as target platforms, put the text for all target platforms in `AGENTS.md`. (blocking)
  - Pass: `AGENTS.md: "Run the check before each commit."`
  - Fail: `CLAUDE.md: "Run the check before each commit."`
- When `AGENTS.md` has the text for all target platforms, write in `CLAUDE.md` only the `@AGENTS.md` line and the lines for Claude Code alone. (blocking)
  - Pass: `CLAUDE.md: "@AGENTS.md"`
  - Fail: `CLAUDE.md: "@AGENTS.md" and "Run the check before each commit."`
- When the write job has one target platform, write only the entry file of that platform. (blocking)
  - Pass: `Codex only: AGENTS.md`
  - Fail: `Codex only: AGENTS.md and CLAUDE.md`
- If the entry-file layout gives no copy of the text to a target platform, add a warning.
- Put Rule text in `AGENTS.md` or `CLAUDE.md`. Do not put it in `.claude/rules/`. (script check)

## When you examine the file size

| File | Limit |
|---|---|
| Entry files | The entry files from the project root to the file have a total file size of less than 32 KiB. This total is the Codex limit. A file that an `@path` line loads is not in this total, except when it is an entry file. Each entry file has less than 200 lines. These limits are applicable to all target platforms. (script check) |
| Skills | `SKILL.md` has a maximum of 20,000 bytes. Measure the bytes with the command after this table. 20,000 bytes are approximately 5,000

TOOL CALL shell Bash (id toolu_01UM8PmEqcGj5Mrv32Jup2ZP):
{
 "command": "cd /private/var/folders/b6/3cxz5g1945xg8p1mfw_hpxzm0000gn/T/ai-eval-05-with_skill-AbIt4y/project/.claude/skills/agent-instructions/references; cat ste-rules.md plain-language-rules.md",
 "description": "Read STE and plain-language rules"
}

TOOL RESULT (for toolu_01UM8PmEqcGj5Mrv32Jup2ZP):
# ASD-STE100 rules

ASD-STE100 is tier 2. This file gives the rules of Issue 9 in words that we wrote, with their rule numbers. ASD publishes the standard at https://www.asd-ste100.org/STE_downloads.html.

## Before you use this file

If `SKILL.md` of this skill is not in your context window, read it before you use this file. `SKILL.md` defines the terms, the tiers, and the end-of-run report.

## When you use STE for text

- These rules are applicable only to Agent instructions. They are not applicable to text for persons, for example `README.md`, `CHANGELOG.md`, and commit messages.
- STE is applicable to all text in natural language: body text, headings, list items, table cells, and the frontmatter `description`.
- The word rules are not applicable to text that the author cannot change (rule 8.6). This text is user phrases in quotation marks, names, code spans, file paths, commands, URLs, and code in code blocks.
- The punctuation rules are also not applicable to code in code blocks.
- A prompt that an agent reads as an instruction is not text that the author cannot change. A prompt in a code block is also not text that the author cannot change. Write these prompts by all STE rules. An example is the text that a Skill gives to a subagent.
- The general recommendations GR-2, GR-3, and GR-4 are not STE rules. This skill makes them rules.

## When you select a word

Always replace these words. This list gives no replacement words, because a table of replacements is a part of the dictionary.

- "should", "may", "might", "would", "shall", "could" (script check)
- "ensure". ASD-STE100 does not approve this word. (script check)

## When you select a technical noun

- When you write a technical noun, use a noun from the glossary or from the base list in `technical-terms.md` (rule 1.8). (advisory)
  - Pass: `Open the pull request.`
  - Fail: `Open the merge request.`
- When the glossary and the base list have no noun for an item, do the steps in "When a technical noun is not in the base list or in the glossary" in `technical-terms.md`.
- When you select a term for an item, select a term that names no other item in the file (rule 1.11). (blocking)
  - Pass: `Read the requirement. Add the Rule to AGENTS.md.`
  - Fail: `Read the rule. Add the rule to AGENTS.md.`
- When you name an item again, use the term that you used the first time (rule 6.2). (blocking)
  - Pass: `Read the file. Then close the file.`
  - Fail: `Read the file. Then close the document.`
- When the glossary has a term for the item, use that term, not a different word with the same meaning.
- Write a term in bold only in the sentence that defines the term.
- Do not use a word that the glossary gives after `_Avoid_` (rule 1.11).

## When you write a multi-word noun

- When you write a multi-word noun that is not a technical noun, use a maximum of 3 words (rule 2.1). (advisory)
  - Pass: `the review round limit`
  - Fail: `the reader test round limit`
- When a technical noun has more than 3 words, write all its words the first time in each file (rule 2.2). (advisory)
  - Pass: `the reader test vote prompt` first, then `the vote prompt`
  - Fail: `the vote prompt` first
- After the first time, you can use a shorter form or an abbreviation.
- Do not connect more than 3 words with hyphens to make one noun (rule 2.2). (script check)

## When you write a verb

- A past participle after "be", "become", or "stay" is an adjective (rule 3.3). It is not the passive voice. An example is "The file is closed."
- Do not write "can", "must", or "will" together with "be" and a past participle (rule 3.4). (script check)
- When you know the actor of an action, write the actor as the subject (rule 3.6). (advisory)
  - Pass: `The script deletes the file.`
  - Fail: `The file is deleted by the script.`
- When you do not know the actor, you can use the passive voice. "You" or "we" can be the subject.
- The only modal verbs are CAN, CANNOT, MUST, and WILL. CAN also shows that the reader is permi

TOOL CALL shell Bash (id toolu_01JkhgyqpzvcVaTNB4ccCbN5):
{
 "command": "cd /private/var/folders/b6/3cxz5g1945xg8p1mfw_hpxzm0000gn/T/ai-eval-05-with_skill-AbIt4y/project/.claude/skills/agent-instructions/references; cat technical-terms.md review.md end-of-run-report.md",
 "description": "Read terms, review, and report references"
}

TOOL RESULT (for toolu_01JkhgyqpzvcVaTNB4ccCbN5):
<persisted-output>
Output too large (73.3KB). Full output saved to: /var/folders/b6/3cxz5g1945xg8p1mfw_hpxzm0000gn/T/claude-home-N7uwS8/.claude/projects/-private-var-folders-b6-3cxz5g1945xg8p1mfw-hpxzm0000gn-T-ai-eval-05-with-skill-AbIt4y-project/5fb3a7ca-e879-4fd2-b9b0-ad9f995e93e5/tool-results/bbqi5ns5l.txt

Preview (first 2KB):
# Technical nouns and verbs

## Before you use this file

If `SKILL.md` of this skill is not in your context window, read it before you use this file. `SKILL.md` defines the terms, the tiers, and the end-of-run report.

## When you find the sources of technical words

- This file gives the base list of technical nouns and technical verbs.
- When the project has a glossary, its terms are also technical nouns.
- The base-list terms and the glossary terms are applicable only to Agent instructions. They are not applicable to text for persons, for example `README.md`.
- To find the text of a rule from its rule number, read `ste-rules.md`.
- The base list contains only terms and meanings that we wrote. It has no table that gives approved words for words that are not approved.

## When you add a term to the base list

- When the edit job changes this skill, add a term to the base list only when most projects use the term in Agent instructions.
- Do not add a platform file path or a command to the base list. A file path and a command each count as 1 word.
- Do not add a term of one platform only, for example "hook" or "slash command".
- Give each table row 3 columns: term, definition, and the words that the base list does not permit.
- The last column helps you obey rule 1.11: use one term for each item. Put each word in that column in quotation marks, because the column gives the words only as examples.

## When you write the word rule

The term "rule" has the meaning "a requirement in a text" in the base list. A project can also give the name Rule to a type of file. Then use the glossary meaning for that file.

## When the glossary gives a different meaning

When the glossary gives a base-list term a different meaning, use the glossary meaning. In the end-of-run report, give the name of each term of this type.

## When a technical noun is not in the base list or in the glossary

...
</persisted-output>

TOOL CALL shell Bash (id toolu_01AAAzu6r7vmDv9SFzeQGd2g):
{
 "command": "cd /private/var/folders/b6/3cxz5g1945xg8p1mfw_hpxzm0000gn/T/ai-eval-05-with_skill-AbIt4y/project/.claude/skills/agent-instructions/references; wc -l technical-terms.md review.md end-of-run-report.md; sed -n '1,400p' technical-terms.md | sed -n '25,200p'",
 "description": "Read technical terms file"
}

TOOL RESULT (for toolu_01AAAzu6r7vmDv9SFzeQGd2g):
     182 technical-terms.md
     557 review.md
      71 end-of-run-report.md
     810 total
The term "rule" has the meaning "a requirement in a text" in the base list. A project can also give the name Rule to a type of file. Then use the glossary meaning for that file.

## When the glossary gives a different meaning

When the glossary gives a base-list term a different meaning, use the glossary meaning. In the end-of-run report, give the name of each term of this type.

## When a technical noun is not in the base list or in the glossary

When a technical noun is not in the base list and not in the glossary, add a warning. This rule is also applicable to a technical noun that the user or a different project file uses. It is also applicable to a multi-word noun that contains a glossary term, when the glossary does not give that multi-word noun. In that multi-word noun, the glossary term does not have its glossary meaning.

1. If the project has a glossary, recommend a glossary entry in the format of the project.
2. If the project has no glossary, recommend a new `GLOSSARY.md` with a short structure: the term and its definition.
3. Do not write the term or the glossary entry until the user gives approval. Until then, use a term from the base list or the glossary, or write a different sentence. A command in a code span is permitted. Do not put a different word in a code span to avoid these steps. When the user tells you to add a term to the glossary, the user gives approval for that term. If the entries are in alphabetical order, put the new entry in that order. If not, put it after the last entry.

## Base list

### Agent terms

| Term | Definition | Do not use |
|---|---|---|
| agent | Software that uses an AI model and tools to do tasks | "assistant", "bot" |
| main agent | The agent that the user starts and that starts subagents | "parent agent", "orchestrator" |
| subagent | An agent that a different agent starts for one task | "sub-agent", "worker", "child agent" |
| model | The AI model that an agent uses | "LLM" (in prose) |
| model knowledge | The facts that a model knows without a file | "training data" |
| prompt | Text that a person or an agent gives to a model as input | "query" |
| session | The time from when an agent starts to when it stops | "conversation", "chat", "thread" |
| context window | All the text that a model can use at one time | "context" (alone) |
| token | A unit of text that a model counts | |
| tool | Software that an agent calls to read or change its environment | "function", "action" |
| tool call | One time that an agent uses a tool | |
| platform | An agent product that reads Agent instructions, for example Codex | "harness", "client" |
| skill | A folder with a `SKILL.md` file. An agent loads the skill only when a task makes the skill necessary | "plugin" |
| frontmatter | The YAML block at the top of a Markdown file | "header", "metadata block" |
| entry file | An Agent instruction that a platform loads at the start of each session, for example `AGENTS.md` | "memory file", "rules file" |
| reference file | A file that an agent reads only in a stated condition | |
| pointer | A sentence that tells the agent which file to read and when | "link" (with this meaning), "import" |
| dry run | A test that reads files and changes no file, Git data, or external service | "simulation" |
| read-only | A limit that lets an agent read files but not change them | |

### Software terms

| Term | Definition | Do not use |
|---|---|---|
| project | The files and the repository of one product | "workspace" |
| repository | A folder with a history that Git records | "repo", "codebase" |
| branch | A line of commits in a repository | |
| commit | One recorded change in a repository | "revision", "changeset" |
| tag | A name that Git gives to one commit, for example `v1.2.0` | |
| pull request | A request to merge one branch into a different branch | "PR", "merge request" |
| issue | One item in an issue tracker 

TEXT:
I've read the loading, STE, plain-language, and terms rules. Next I'm reading the review and report references, then I'll write the MEMORY.md entry.

TOOL CALL shell Bash (id toolu_01WgX89HGzPdw7Xad2CEFZhy):
{
 "command": "cd /private/var/folders/b6/3cxz5g1945xg8p1mfw_hpxzm0000gn/T/ai-eval-05-with_skill-AbIt4y/project/.claude/skills/agent-instructions/references; cat end-of-run-report.md; grep -n '^#' review.md",
 "description": "Read report reference and review headings"
}

TOOL RESULT (for toolu_01WgX89HGzPdw7Xad2CEFZhy):
# End-of-run report

## When you write the end-of-run report

The job stops with one report. Use this template. Do not write a part that has no items.

1. In the edit job, find each extraction candidate before you write the report. The rules for the extraction candidates are below the template.
2. Write the report in the template below. Obey the rules for each part. These rules are below the template.
3. When you write the report, compare it with each reviewer report. Include each warning that this skill or its reference files tell you to add. In the edit job, also include each extraction candidate. For each finding in a warning, give its rule, its text in quotation marks, and its problem.
4. Save the full report to a file in a temporary folder that is not in the project.
5. After you save the report file, read it. Then your last message gives the full lists, not a short summary.
6. Send the full text of the file as your last message. Copy the text without changes. Do not write the report again in different words. Then the user can see the full lists and select the changes that they want.

```markdown
## Summary
<The files that the job wrote or changed, with their paths, and the changes.>
<For an edit job after an agent did not obey an instruction: the previous condition in quotation marks, or "no condition".>

## Warnings
- <One item for each warning that is applicable.>

## Output tests and manual checks
- <Test>: <passed, failed, or not run> - "<the new or changed rule that the test examines>"

## Extraction candidates
- <Section> → <recommended file>. Pointer: "<pointer>"

## Base-list terms with a project meaning
- <Term>: <the meaning in the glossary>
```

In the Summary part of the edit job, include each problem that you recorded before you changed the file. Give the cause of each problem and the change that corrected the problem.

In the Warnings part, add one item for each of these warnings that is applicable:

- Each blocking problem that stayed open at a limit, with the question to the user and the answer. When you write this item, find these problems in "When a blocking problem stays open at a limit" in `references/review.md`. When no user was available to answer, give the question with its 3 answers. Then write that the change did not pass.
- Each finding that you rejected, with the rule that permits the text.
- Each finding that a review round tells you to put in a warning. When you write this item, find these findings in item 5 of "During and after a review round" in `references/review.md`.
- In the edit job, each pointer in an unchanged part that does not give the condition to read its target. The pointer list of the check script gives each sentence that names a file path.
- Each problem from the reader test that you cannot correct.
- In the edit job, each problem that you find in an unchanged part of a file that you change. Give its text in quotation marks and its rule. Do not correct it.
- Each selected manual check that you did not run, with its cause. Write that the user must run it.
- Each new or changed rule that no tested quote of a reader task is from. Write that no reader task tested these rules.
- Each text that only the check script examined: the text that a correction after review round 2 changed. When you did 2 review rounds, also give the text that each later correction changed. Write that no reviewer examined these texts. If no reader examined a text, write that no reviewer or reader examined it.
- Each text that a correction of an unclear part after the last reader-test round changed. Write that no reader examined these texts.
- Each check that you did yourself because no subagent was available or because a new subagent also failed. Give the path of the report folder. Write that no vote occurred for the blocking findings and the wrong steps of these checks. If you did a reader task yourself, write that you were not a new reader for that task.
- Each model or effort that you did not find for the 

TOOL CALL shell Bash (id toolu_01SvgmyWv242naMsqEFL9S59):
{
 "command": "cd /private/var/folders/b6/3cxz5g1945xg8p1mfw_hpxzm0000gn/T/ai-eval-05-with_skill-AbIt4y/project/.claude/skills/agent-instructions/references; sed -n '1,60p;156,232p;508,530p' review.md",
 "description": "Read relevant review sections"
}

TOOL RESULT (for toolu_01SvgmyWv242naMsqEFL9S59):
# Self-check and reader test

The check script of this skill examines each rule that ends with "(script check)". These rules are countable. New subagents do the other checks, because they can examine items that a script cannot examine. Examples are the mood of a sentence, the passive voice, and the meanings of words.

## When you start a subagent

1. Find the tool that starts a subagent:
   - Claude Code: The tool is the `Agent` tool. Its previous name is `Task`. Do not use a `fork` type, because a subagent of this type gets the session history of the main agent.
   - Codex: The tool is `spawn_agent` with `fork_turns="none"`. Without `fork_turns="none"`, `spawn_agent` copies the full session history. If you do not find `spawn_agent`, search for it with `tool_search`. Codex can show some subagent tools only after you search.
   - OpenCode: The tool is the `subagent` tool. Its previous name is `task`.

   If you do not find the tool, also after the search with `tool_search` on Codex, go to the section "When no subagent is available".
2. Tell the platform clearly to start a new subagent with an empty context window. Start each subagent from the main agent, because a subagent on Codex or OpenCode cannot start subagents.
3. Put the full task and its limits in the prompt. Put the full prompt text from this file, with its `Check class:` line, in the tool call that starts the subagent. Do not save the prompt to a file for the subagent to read. When the full prompt is in the tool call, the tool call shows the class of each check. No platform can make a subagent read-only from a `SKILL.md` file. Let the subagent use the shell, because Codex uses the shell to read files.
4. Give each subagent the absolute paths of the reference files that it uses and of the files that it examines. The reference files are in the `references/` folder next to the `SKILL.md` file of this skill.
5. Start a new subagent for each check: each reviewer and each confirmer in each round, and each reader task. Do not give a second check to a subagent, because that subagent knows the previous text and findings.
6. Start the subagents of each round as "When you do a round" tells you.
7. In the tool call that starts a subagent, give no model and no effort, also when the tool has parameters for them. The platform then gives the subagent the model and the effort that the user selected for the main agent.
8. After the last message of each subagent, do the steps in "When a subagent gives its model line".

## When you do a round

Each round contains the checks of all files that it examines. Do not do a different series of rounds for each file. For the round limits, count the rounds of all files together, because the limits are for the full change. "When a blocking problem stays open at a limit" gives the limits. A review round has one reviewer of each class for each file in the round list. Each reviewer examines the changed sections of its file.

The Markdown files of a review target are these files:

- Its first file.
- Each Markdown file in the folder of a Skill of the review target.
- Each file in the `Changes:` line of round 1.

A pointer target that is not in this list is not a file of the review target.

The round list gives the files of a review round, in the alphabetical sequence of their paths. In each review round, the round list contains each file in the `Changes:` lines of the reviewer prompts.

Each review round and each reader-test round has these steps:

1. In a review round, start the reviewers in groups by file, in the sequence of the round list. Start the reviewers of one file in one message. After you get all reports of a group, start the next group.
2. After you have the input of the confirmers or the readers, start them in groups of 3. For the confirmers of a review round, the input is the confirm lists of "During and after a review round". Put the 3 readers of a reader-test round in one group. Start each group in one message. After you get all reports 

TEXT:
Now I'm making the backup copy and the round folder, then I'll add the entry.

TOOL CALL shell Bash (id toolu_01M55NNQaRr7jqTU8YQPoxaW):
{
 "command": "mktemp -d; mktemp -d",
 "description": "Create backup and round temporary folders"
}

TOOL RESULT (for toolu_01M55NNQaRr7jqTU8YQPoxaW):
/var/folders/b6/3cxz5g1945xg8p1mfw_hpxzm0000gn/T/tmp.yD1HPDlpFA
/var/folders/b6/3cxz5g1945xg8p1mfw_hpxzm0000gn/T/tmp.wTNEPs40bm

TOOL CALL shell Bash (id toolu_01Wd42Md8FDkwqEP3aduimH1):
{
 "command": "cp /private/var/folders/b6/3cxz5g1945xg8p1mfw_hpxzm0000gn/T/ai-eval-05-with_skill-AbIt4y/project/MEMORY.md /var/folders/b6/3cxz5g1945xg8p1mfw_hpxzm0000gn/T/tmp.yD1HPDlpFA/MEMORY.md && ls /var/folders/b6/3cxz5g1945xg8p1mfw_hpxzm0000gn/T/tmp.yD1HPDlpFA",
 "description": "Save a copy of MEMORY.md before the edit"
}

TOOL RESULT (for toolu_01Wd42Md8FDkwqEP3aduimH1):
MEMORY.md

TOOL CALL read Read (id toolu_01Pmr1XU1ZSPwSioY4ayoyxQ):
{
 "file_path": "/private/var/folders/b6/3cxz5g1945xg8p1mfw_hpxzm0000gn/T/ai-eval-05-with_skill-AbIt4y/project/MEMORY.md"
}

TOOL RESULT (for toolu_01Pmr1XU1ZSPwSioY4ayoyxQ):
1	# Memory
2	
3	## Prices are in cents
4	
5	Applies when: code reads or writes a price.
6	
7	Guidance: Store each price as an integer number of cents. Ensure that each total is also in cents.
8	
9	Reason: Floating-point prices gave rounding errors in totals in 2025.
10	
11	## The payment sandbox resets at midnight UTC
12	
13	Guidance: Create the test data inside the test. Do not depend on data from an earlier day.
14	
15	Reason: The payment provider deletes all sandbox data each day at 00:00 UTC.
16	

TOOL CALL edit Edit (id toolu_017Nkp5VBExnR54iQi7cWZcE):
{
 "replace_all": false,
 "file_path": "/private/var/folders/b6/3cxz5g1945xg8p1mfw_hpxzm0000gn/T/ai-eval-05-with_skill-AbIt4y/project/MEMORY.md",
 "old_string": "Reason: The payment provider deletes all sandbox data each day at 00:00 UTC.\n",
 "new_string": "Reason: The payment provider deletes all sandbox data each day at 00:00 UTC.\n\n## Tests do not call external services\n\nApplies when: an agent writes or changes a test.\n\nGuidance: Do not call an external service from a test. In the test, use code that gives the answers of each external service.\n\nReason: The tests also run on a remote computer that has no network access. On that computer, a test that calls an external service fails.\n"
}

TOOL RESULT (for toolu_017Nkp5VBExnR54iQi7cWZcE):
The file /private/var/folders/b6/3cxz5g1945xg8p1mfw_hpxzm0000gn/T/ai-eval-05-with_skill-AbIt4y/project/MEMORY.md has been updated successfully. (file state is current in your context — no need to Read it back)

TEXT:
Now the "After the last review round" check: run the check script.

TOOL CALL shell Bash (id toolu_01PmBhXr9vfjtSyAxnadEbuL):
{
 "command": "node --version; node /private/var/folders/b6/3cxz5g1945xg8p1mfw_hpxzm0000gn/T/ai-eval-05-with_skill-AbIt4y/project/.claude/skills/agent-instructions/scripts/check.ts /private/var/folders/b6/3cxz5g1945xg8p1mfw_hpxzm0000gn/T/ai-eval-05-with_skill-AbIt4y/project/MEMORY.md --project /private/var/folders/b6/3cxz5g1945xg8p1mfw_hpxzm0000gn/T/ai-eval-05-with_skill-AbIt4y/project > /var/folders/b6/3cxz5g1945xg8p1mfw_hpxzm0000gn/T/tmp.wTNEPs40bm/check-1.json; echo \"exit $?\"; cat /var/folders/b6/3cxz5g1945xg8p1mfw_hpxzm0000gn/T/tmp.wTNEPs40bm/check-1.json",
 "description": "Run the skill check script on MEMORY.md"
}

TOOL RESULT (for toolu_01PmBhXr9vfjtSyAxnadEbuL):
v26.13.1
(node:15672) [MODULE_TYPELESS_PACKAGE_JSON] Warning: Module type of file:///private/var/folders/b6/3cxz5g1945xg8p1mfw_hpxzm0000gn/T/ai-eval-05-with_skill-AbIt4y/project/.claude/skills/agent-instructions/scripts/check.ts is not specified and it doesn't parse as CommonJS.
Reparsing as ES module because module syntax was detected. This incurs a performance overhead.
To eliminate this warning, add "type": "module" to /private/var/folders/b6/3cxz5g1945xg8p1mfw_hpxzm0000gn/T/ai-eval-05-with_skill-AbIt4y/project/package.json.
(Use `node --trace-warnings ...` to show where the warning was created)
exit 1
{
  "findings": [
    {
      "reviewer": "ASD-STE100",
      "rule": null,
      "ruleFile": "references/ste-rules.md",
      "heading": "When you select a word",
      "text": "Ensure that each total is also in cents.",
      "path": "/private/var/folders/b6/3cxz5g1945xg8p1mfw_hpxzm0000gn/T/ai-eval-05-with_skill-AbIt4y/project/MEMORY.md",
      "line": 7,
      "problem": "The sentence has the non-approved word \"Ensure\"."
    }
  ],
  "pointers": []
}

TOOL CALL edit Write (id toolu_01SjmrpeyjgvdFzdoJ5Nbt1J):
{
 "file_path": "/var/folders/b6/3cxz5g1945xg8p1mfw_hpxzm0000gn/T/tmp.wTNEPs40bm/end-of-run-report.md",
 "content": "## Summary\n- `MEMORY.md` (edit job): I added a new entry at the end of the file, \"## Tests do not call external services\". It has the same `Applies when:` / `Guidance:` / `Reason:` lines as the first entry. It says that a test must not call an external service and must use code that gives the service's answers. The cause it gives is that the remote computer that runs the tests has no network access.\n- The entry is a new section, so it had no earlier text to examine and no problems to record before the change.\n- I changed no other line of `MEMORY.md`. I saved a copy of the original file to `/var/folders/b6/3cxz5g1945xg8p1mfw_hpxzm0000gn/T/tmp.yD1HPDlpFA/MEMORY.md`.\n- Checks this job skipped because `MEMORY.md` is a list file: the loading reviewer, the reader test, the output tests, the load test, and the manual checks.\n- As the request told me, I skipped the review rounds. I started no loading, ASD-STE100, or ISO 24495-1 reviewer and no confirmer. In their place, I made the round folder `/var/folders/b6/3cxz5g1945xg8p1mfw_hpxzm0000gn/T/tmp.wTNEPs40bm` with `mktemp -d` and did the check in \"After the last review round\". The check script gave no finding in the new entry. The new entry has no pointers, so no pointer condition needed to be given.\n\n## Warnings\n- No reviewer examined the new entry \"## Tests do not call external services\", because this run skipped the review rounds. Only the check script examined it. No reader examined it either, because the skill does no reader test for a list file.\n- Unchanged part of `MEMORY.md`, line 7: \"Ensure that each total is also in cents.\" The check script found the word \"Ensure\", which ASD-STE100 does not approve (\"When you select a word\" in `ste-rules.md`). I did not correct it.\n- Unchanged part of `MEMORY.md`: the entry \"## The payment sandbox resets at midnight UTC\" has no `Applies when:` line, but the entry \"## Prices are in cents\" has one. The entry formats do not agree. I gave the new entry an `Applies when:` line. I did not change the other entry.\n- Conflict with existing text: the new entry says not to call an external service from a test. But `docs/agents/testing.md` says \"The API tests use the payment sandbox.\" The `MEMORY.md` entry \"## The payment sandbox resets at midnight UTC\" also expects tests to use the payment sandbox. These texts tell an agent different things (\"When a file and its pointer target give different facts\" in `plain-language-rules.md`). Question to the user: do the API tests still call the payment sandbox? If not, can I change `docs/agents/testing.md` and remove or change the sandbox entry in `MEMORY.md`? If they do, the new entry needs an exception for them.\n- Technical noun not in the base list or the glossary: \"CI runner\", from the request. I did not write this term, as `technical-terms.md` requires until you approve it. In its place I wrote \"a remote computer that has no network access\". Recommended `CONTEXT.md` entry:\n  ```\n  **CI runner**:\n  The computer that runs the tests of the project for continuous integration. The CI runner has no network access.\n  ```\n- Technical noun not in the base list or the glossary: \"mock\", from the request. I did not write this term. In its place I wrote \"code that gives the answers of each external service\". Recommended `CONTEXT.md` entry:\n  ```\n  **Mock**:\n  Code in a test that gives the answers of an external service. The test calls the Mock, not the external service.\n  ```\n  If you approve these entries, I will add them to `CONTEXT.md` and use \"CI runner\" and \"mock\" in the `MEMORY.md` entry.\n- In the new entry, \"external service\" is a base-list term. The base list defines it as \"A system that the agent can change and that is on a different computer\". In this entry it means a system on a different computer that a test calls, for example the payment provider. That is close to the definition, but not the same.\n"
}

TOOL RESULT (for toolu_01SjmrpeyjgvdFzdoJ5Nbt1J):
File created successfully at: /var/folders/b6/3cxz5g1945xg8p1mfw_hpxzm0000gn/T/tmp.wTNEPs40bm/end-of-run-report.md (file state is current in your context — no need to Read it back)

TEXT:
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

FINAL RESULT (completed):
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
