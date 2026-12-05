# Recall of one full review set after the strict rules (round 25)

Ticket: "Recall of one full review set after the strict rules" (#297), on the map "Map: agent-instructions rules that a reviewer decides from the text" (#288).

Text: `develop` at `f28f951`, after the 5 topic-1 pull requests (#303, #305, #307, #308, #309). No pull request merges this branch.

## Setup

The setup is the same as in round 22 (branch `research/review-ledger-rounds-1-24`):

- 2 independent full review sets, A (round 25a) and B (round 25b), on the same text. Nobody changed the text between the sets.
- Each set has 24 reviewers: 1 reviewer for each class (loading, ASD-STE100, ISO 24495-1) and each of the 8 Markdown files of the Skill. Each reviewer gets `Changes: <file>: all`.
- The reviewer prompt is the prompt of the current `review.md`. `prompts/` holds each prompt. The only difference from the round-22 prompts is the merged line "In each finding, give one rule from the rule files and the text from the file in quotation marks."
- The report form of `scripts/check.ts` gives the blocking list of each set. The vote is the vote of `review.md`: 2 confirmers for each reviewer class with blocking findings, and a third confirmer for the splits.
- A maximum of 5 subagents ran at the same time. Model: the session model (Claude Opus 5.5).

## Result

| Measure | Round 22 | Round 25 |
|---|---|---|
| Script findings per set | 59 | 59 |
| Blocking findings, set A | 14 (STE 12, ISO 2) | 34 (STE 13, ISO 21) |
| Blocking findings, set B | 11 (STE 10, ISO 1) | 35 (STE 15, ISO 20) |
| Blocking findings in both sets | 4 | 20 |
| Confirmed, set A | 6 | 29 (STE 10, ISO 19) |
| Confirmed, set B | 7 | 31 (STE 15, ISO 16) |
| Confirmed in both sets | 1 | 17 |
| Confirmed in A or B | 12 | 42 |
| Raised in both sets, but confirmed in only 1 set | 3 of 4 | 2 of 20 |
| Advisory findings, A and B | 47 and 37 | 42 and 39 |
| Loading-reviewer blocking findings | 0 | 0 |

A finding is "in both sets" when its file and its quoted text are the same in A and B. `findings-table.md` gives each finding with its votes.

Lincoln-Petersen estimates (rough):

- Raised findings: 34 × 35 / 20 ≈ 60. One set finds about 57 %. Round 22: about 1/3.
- Confirmed findings: 29 × 31 / 17 ≈ 53. One set confirms about 55 %. Round 22: 6 × 7 / 1 ≈ 42, with an overlap of only 1.

## One rule gives half of the findings

The rule "When a step or a procedure has a condition, write the condition before the action. (blocking)" in `plain-language-rules.md` gives 17 findings in A and 15 in B. 11 are in both sets. The vote confirmed all 32. They are 21 of the 42 confirmed findings. Examples:

- `review.md`: "Do not run a test again when it passed."
- `loading-rules.md`: "Move an extraction candidate only after the user gives approval."
- `technical-terms.md`: "Do not write the term or the glossary entry until the user gives approval."

Without this rule:

| Measure | Set A | Set B | Both |
|---|---|---|---|
| Raised | 17 | 20 | 9 |
| Confirmed | 12 | 16 | 6 |

The estimates without this rule are 17 × 20 / 9 ≈ 38 raised and 12 × 16 / 6 = 32 confirmed. One set then finds about 45 % of the raised findings and 38 to 50 % of the confirmed findings.

## Observations

1. The vote agrees more. Of the 20 findings in both sets, the votes agreed on 18. In round 22, the votes agreed on 1 of 4.
2. The 2 disagreements:
   - ASD-STE100, `plain-language-rules.md`: "Examine only the rules that you add or change for these cases." Rule 4.2. A: 1 of 3 "yes". B: 2 of 3 "yes".
   - ISO 24495-1, `SKILL.md`: "When a term is not in this section, find it in `references/technical-terms.md`." Rule "When you add a pointer or change the condition of a pointer, put the pointer in a section whose heading gives the condition." A: 2 of 2 "yes". B: 0 of 2 "yes".
3. The B confirmers of the rule "When you add a pointer or change the condition of a pointer ..." compared the files with `main`. They answered "no" for 3 findings, because the pointer was the same on `main`. The condition of the rule depends on the change. A full review with `Changes: all` does not tell the confirmer which pointers the job added. So the vote for this rule depends on the confirmer.
4. The loading reviewers gave no blocking finding in 16 reports, as in round 22.
5. The text is not the text of round 22. Round 22 examined the text before the round-22 fixes and before the topic-1 rewrite. So the absolute numbers do not compare directly. The overlap rates compare: they show how repeatable one full set is.

## Files

- `round-25a/`, `round-25b/`: `check.json`, the reviewer reports (`loading/`, `ste/`, `iso/`), the report-form JSON for each file (`reports-*.json`), `blocking.json`, the confirm lists (`confirm-*.txt`), and the confirmer answers (`votes-<class>-<n>.txt`).
- `prompts/`: the reviewer prompts and the confirmer prompts of the first 2 confirmers. The third-confirmer prompts are the same prompts with only the split findings.
- `findings-table.md`: each blocking finding of A and B, with its votes.
- `*.mjs.txt`: the scripts that made the prompts, the confirm lists, and the comparison. They use the paths of the scratchpad of the session.
