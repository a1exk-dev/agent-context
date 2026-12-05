| Class | File | Text | A votes | B votes | Confirmed |
|---|---|---|---|---|---|
| ste | SKILL.md | **Loading rules** are the rules that a file must obey. | yes,yes | - | A |
| ste | references/agent-skills-spec.md | When a step has a high risk of an error, give it more limits. | yes,yes | yes,no,yes | A+B |
| ste | references/agent-skills-spec.md | When the body gives a task that the description does not give, add the condition of that task to the description. | yes,no,no | - | no |
| ste | references/loading-rules.md | Name the reference file only in this pointer, one time in the file. | no,yes,yes | yes,yes | A+B |
| ste | references/loading-rules.md | When the write job has Claude Code and Codex or OpenCode as target platforms, put the text for all target platforms in `AGENTS.md`. | yes,yes | - | A |
| ste | references/loading-rules.md | When you move a section, write in its old place only a heading that gives the condition and the pointer. | yes,yes | yes,yes | A+B |
| ste | references/loading-rules.md | The warning gives the platforms that do not read the feature and the alternative that all three platforms read. | yes,yes | - | A |
| ste | references/plain-language-rules.md | Examine only the rules that you add or change for these cases. | no,yes,no | yes,no,yes | B |
| ste | references/review.md | Read the full text of each file only for context. | no,yes,no | - | no |
| ste | references/review.md | The main agent obeys this section. | yes,yes | - | A |
| ste | references/review.md | Do not use `cd`, `*`, or a loop to read files, because the tool calls must show each file that you read. | yes,yes | yes,yes | A+B |
| ste | references/review.md | Do not use `*`, because the command must show which reports the script examined. | yes,yes | yes,yes | A+B |
| ste | references/technical-terms.md | Then use the glossary meaning for that file. | yes,yes | yes,yes | A+B |
| iso | SKILL.md | When a term is not in this section, find it in `references/technical-terms.md`. | yes,yes | no,no | A |
| iso | references/loading-rules.md | In the write job, use "When the write job makes a SKILL.md or entry-file text" for a file size that is more than the limit. | yes,yes | yes,yes | A+B |
| iso | references/loading-rules.md | Move this text only when a file-size rule in this file or the user tells you to move it. | yes,yes | yes,yes | A+B |
| iso | references/loading-rules.md | Move an extraction candidate only after the user gives approval. | yes,yes | yes,yes | A+B |
| iso | references/review.md | Examine the report folder of a reviewer only after its last message. | yes,yes | yes,yes | A+B |
| iso | references/review.md | Do not review a file again when its report is in the report folder of that reviewer. | yes,yes | yes,yes | A+B |
| iso | references/review.md | Start the reader test only after the self-check stops. | yes,no,yes | - | A |
| iso | references/review.md | Do not start a reader subagent while a review round continues. | yes,yes | yes,yes | A+B |
| iso | references/review.md | Change a tested quote only when a correction changes its text. | yes,yes | yes,yes | A+B |
| iso | references/review.md | Also write a closed list for the out-of-scope report when it has a problem of the script. | yes,yes | yes,yes | A+B |
| iso | references/review.md | Write "yes" when the step obeys its quote for the task. | yes,yes | - | A |
| iso | references/review.md | Do not change a file of the readers until all readers and confirmers of the round give their reports. | yes,yes | - | A |
| iso | references/review.md | Start these steps only after a reader-test round passes. | yes,yes | - | A |
| iso | references/review.md | Select no output test, no load test, and no manual check for a list file. | yes,yes | - | A |
| iso | references/review.md | Run the load test only when the change edits the `description` of a Skill. | yes,yes | yes,yes | A+B |
| iso | references/review.md | Do not run a test again when it passed. | yes,yes | yes,yes | A+B |
| iso | references/review.md | Also read the files that the pointers in these files identify. | no,no | no,no | no |
| iso | references/ste-rules.md | When a step makes a visible change that you can undo, start the step with a condition, also when the heading gives a condition. | yes,yes | - | A |
| iso | references/ste-rules.md | Use no emphasis other than the signal word CAUTION. | no,no | - | no |
| iso | references/technical-terms.md | When the edit job changes this skill, add a term to the base list only when most projects use the term in Agent instructions. | yes,yes | - | A |
| iso | references/technical-terms.md | Do not write the term or the glossary entry until the user gives approval. | yes,yes | yes,yes | A+B |
| ste | references/agent-skills-spec.md | Put the Markdown text after the frontmatter. | - | yes,yes | B |
| ste | references/end-of-run-report.md | Then your last message gives the full lists, not a short summary. | - | yes,yes | B |
| ste | references/end-of-run-report.md | does not give, with the obeyed tier. | - | yes,yes | B |
| ste | references/end-of-run-report.md | Write that the user must run it. | - | yes,yes | B |
| ste | references/loading-rules.md | When you make a reference file, write one pointer to the file that gives the condition to read the file. | - | yes,yes | B |
| ste | references/review.md | Write it as the Warnings part in `end-of-run-report.md` tells you. | - | yes,yes | B |
| ste | references/review.md | Put the check in a warning, and write that the user must run it. | - | yes,yes | B |
| ste | references/technical-terms.md | It has no table that gives approved words for words that are not approved. | - | yes,no,yes | B |
| iso | references/review.md | Then do the next reader-test round, if the limit permits it. | - | yes,yes | B |
| iso | references/review.md | You can use a loop `for <name> in <words>; do <commands>; done` only when each command in the loop is on this list. | - | yes,yes | B |
| iso | references/ste-rules.md | Write a term in bold only when the glossary or the base list in `technical-terms.md` has it (rule 1.8). | - | yes,yes | B |
| iso | references/technical-terms.md | To find the text of a rule from its rule number, read `ste-rules.md`. | - | no,no | no |
| iso | references/technical-terms.md | \"When you count words\" in `ste-rules.md` tells when a colon stops a sentence | - | yes,no,yes | B |
| iso | references/technical-terms.md | \"When you count words\" in `ste-rules.md` tells when a colon stops a sentence | - | yes,no,yes | B |
