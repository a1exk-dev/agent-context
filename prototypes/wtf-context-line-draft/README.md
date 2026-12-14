# Prototype: draft context-line rules of the wtf Skill

This branch is a throwaway prototype for the ticket [Does the draft wording pass the 8 rebuilt wtf output tests?](https://github.com/a1exk-dev/agent-context/issues/445). Nobody merges this branch.

## Files

| File | Content |
|---|---|
| `SKILL.md` | The draft of `skills/writing/wtf/SKILL.md`. |
| `make-cases.mjs` | The script that writes the 8 cases. It is the baseline script without W8, with the Skill folder as argument 3. |
| `rewrites.md` | The rewrite of each of the 24 runs. |

## Changes of the draft

- "Terms in this Skill" defines "open decision" and "past decision".
- Step 1 of "When you give the rewrite" holds each rule for the context line.
- The bullet "Give each fact one time" loses its 2 context-line sentences.
- The bullet "Keep the rewrite near the length of the message" leaves the Skill.

## How the runs ran

Claude Code, `claude-opus-5-5`, effort `medium`. The engine `run-tests.ts cases` of the agent-instructions Skill ran 8 cases, 3 times each. Each run had 1 grader subagent. Each "no" of a grader had 2 confirmer subagents.

```sh
node make-cases.mjs <temporary folder> run-<n> <temporary folder>/skill/wtf
node skills/writing/agent-instructions/scripts/run-tests.ts cases <temporary folder>/run-<n> --platform claude --parallel-runs 5 --run-time 300 --model claude-opus-5-5 --effort medium
```

## Results

| Case | Run 1 | Run 2 | Run 3 | Rewrite words, draft | Rewrite words, baseline | Original words |
|---|---|---|---|---|---|---|
| 01-review-status | passed | passed | passed | 181, 159, 147 | 139, 150, 153 | 110 |
| 02-glossary-rename | passed | passed | passed | 325, 316, 306 | 322, 282, 302 | 258 |
| 03-identity-key | passed | passed | passed | 230, 218, 226 | 227, 196, 225 | 151 |
| 04-outbound-retention | passed | passed | passed | 242, 281, 242 | 251, 248, 214 | 172 |
| 05-grilling-q2 | passed | passed | passed | 187, 177, 172 | 182, 180, 182 | 107 |
| 06-diff-and-command | passed | passed | passed | 186, 190, 220 | 203, 181, 203 | 132 |
| 07-earlier-message | passed | passed | passed | 92, 130, 107 | 108, 110, 133 | 69 |
| 08-only-shorter | passed | failed: 8.1 | passed | 252, 280, 248 | 242, 280, 248 | 258 |

- Each statement passes at least as often as in the baseline. The baseline failed 8.1 in 2 of 3 runs. The draft fails 8.1 in 1 of 3 runs.
- The 8.1 failure: the rewrite adds the line "My recommendation: yes, make the branch.". The 2 confirmers answered "yes".
- The grader answered "yes" for W4 in each of the 24 runs.
- `wc -w` on the last message gives the rewrite words, as in the baseline.
- 7 of 24 rewrites use the Skill term "open decision" as text, for example "The open decision is whether we rename our glossary file too". The baseline has this text in 3 of 24 rewrites, all in 07-earlier-message. No statement failed because of this text. The Operator accepted the term in the rewrites.
