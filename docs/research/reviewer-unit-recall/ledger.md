# Recall of the review.md reviewers and of rule-group reviewers

Ticket: "Recall of the review.md reviewers and of rule-group reviewers" (#310), on the map "Map: agent-instructions rules that a reviewer decides from the text" (#288). The decision "Does each reviewer examine one rule group or one section?" (#298) uses this result. No pull request merges this branch.

Text: `develop` at `f28f951`, the text of round 25 in `research/recall-after-strict-rules`.

## Result

One reviewer for each class and file finds the most confirmed blocking findings. One reviewer for all files (the `review.md` setup) finds the fewest. One ASD-STE100 rule group for all files is between the two.

Share of a set = its confirmed blocking findings / the confirmed findings of all 6 sets of that class together.

| Class | Union | One file (25a, 25b) | All files (A, B) | One rule group, all files (A, B) |
|---|---|---|---|---|
| ASD-STE100 | 35 | 28.6 %, 42.9 %: mean 35.7 % | 17.1 %, 25.7 %: mean 21.4 % | 28.6 %, 34.3 %: mean 31.4 % |
| ISO 24495-1 | 28 | 67.9 %, 57.1 %: mean 62.5 % | 28.6 %, 75.0 %: mean 51.8 % | not measured |

Confirmed findings in both sets of a unit: ASD-STE100 one file 6, all files 4, rule group 6. ISO 24495-1 one file 11, all files 5.

Decision rule of #298: a narrower unit wins only when its mean share is 10 or more percentage points higher.

| Comparison | ASD-STE100 | ISO 24495-1 |
|---|---|---|
| One file against all files | +14.3 | +10.7 |
| One rule group against all files | +10.0 | not measured |
| One rule group against one file | −4.3 | not measured |

## Setup

- 2 sets "all files" (all-a, all-b): 3 reviewers (loading, ASD-STE100, ISO 24495-1). Each reviewer gets all 8 Markdown files of the Skill in one `Changes:` line, separated by `; `.
- 2 sets "one rule group" (grp-a, grp-b): 5 ASD-STE100 reviewers, one for each section of `ste-rules.md` with a blocking rule. The prompt line "Use each rule in the rule files ..." is replaced by "Use only the rules under the heading "<heading>" in ste-rules.md ... Skip each other rule of the rule files."
- The other prompt lines are the round-25 template (`prompts/reviewer-template.txt`, `gen.mjs.txt`). Each subagent got one message: read the prompt file and obey it. Round 25 gave the prompt text in the message.
- The check script findings are the round-25 `check.json`, because the text is the same.
- Vote: a finding is the same finding when its class, file, and quoted text are the same. 50 findings had a round-25 vote, and they use it: confirmed when one round-25 set confirmed it. The 29 new findings (21 ASD-STE100, 8 ISO 24495-1) got one vote for the 4 sets together: 2 confirmers for each class, and a third confirmer for the 6 splits. `new-findings-table.md` gives each new finding with its sets and votes.
- Round 25 keeps its own published votes (29 and 31 confirmed).
- A maximum of 5 subagents ran at the same time. Model: the session model (Claude Opus 5.5).

## Cost

Subagent tokens of the reviewers, from the task notifications:

| Set | Reviewers | Tokens |
|---|---|---|
| all-a | 3 | 454K (loading 124K, ASD-STE100 168K, ISO 24495-1 162K) |
| all-b | 3 | 508K (loading 135K, ASD-STE100 207K, ISO 24495-1 166K) |
| grp-a | 5 | 636K |
| grp-b | 5 | 703K |

This branch has no token count of the 24 round-25 reviewers of one set.

## Observations

1. The 2 "all files" ISO 24495-1 reviewers differ much: 8 and 21 confirmed. With one reviewer for all files, one bad run removes most findings of a class.
2. The rule-group reviewers gave few advisory findings (1 and 7), because their prompt skips all rules except one group.
3. The loading reviewers gave no blocking finding, as in rounds 22 and 25.
4. The counts are small. One set more can move a mean by 5 to 10 points. The ISO 24495-1 result of +10.7 is directly at the limit.
5. Not measured: one rule group for one file (40 ASD-STE100 reviewers for each set), and one section of a file.

## Files

- `round-*/`: the reviewer reports, `blocking.json` (blocking findings of the set), `new.json` (findings without a round-25 vote), and the report-form JSON for each file.
- `confirm-*.txt`, `votes-<class>-<n>.txt`, `pool-*.json`: the vote of the new findings. `votes-*-3.txt` has only the split findings.
- `result.json`: the shares and the votes of each new finding.
- `*.mjs.txt`: the scripts. They use the paths of the scratchpad of the session.
