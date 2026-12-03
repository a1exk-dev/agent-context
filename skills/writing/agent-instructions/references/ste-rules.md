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
- Write a term in bold only when the glossary or the base list in `technical-terms.md` has it (rule 1.8). (script check)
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
- The only modal verbs are CAN, CANNOT, MUST, and WILL. CAN also shows that the reader is permitted to do an action. Change a "should" or a "may" to MUST, CAN, or a condition that you write in the sentence. (script check)
- Do not use RFC 2119 "SHOULD" or "MAY". They add a second system of meanings, and agents read that system differently. Also, a self-check cannot know which "should" is from RFC 2119 and which "should" to replace. (script check)

## When you write a sentence

- When a sentence gives a general statement, write the action or the fact in its place (rule 4.1). (advisory)
  - Pass: `Run the check before each commit.`
  - Fail: `Quality is important for each commit.`
- Write a maximum of 25 words in each sentence. This limit is applicable to all text. (script check)
- When a sentence without a word has 2 meanings, write that word (rule 4.2). (blocking)
  - Pass: `Give the findings to 2 confirmers. Then give the split findings to the third confirmer.`
  - Fail: `Give the findings to 2 confirmers, then the third.`
- When 2 steps do the same type of action, start the 2 steps with the same verb (rule 9.4). (advisory)
  - Pass: `1. Run the check. 2. Run the tests.`
  - Fail: `1. Run the check. 2. Execute the tests.`
- Write each glossary term in the same case as the glossary (rule 6.2). A capital letter at the start of a sentence is permitted. A word in your text can have the letters of a glossary term but a different meaning. Then do not write that word in a different case to show the different meaning. Write a different word, because the agent reads the glossary meaning in each case of the word. A multi-word noun with a glossary term, for example "<Term> branch", is a different technical noun. For each multi-word noun with a glossary term, obey "When a technical noun is not in the base list or in the glossary" in `technical-terms.md`. When the glossary term alone names the item, write only the glossary term. Exception: you can write the base-list term "rule" in lowercase with its base-list meaning, also when the glossary has the term "Rule". When you write "rule" in lowercase, read "When you write the word rule" in `technical-terms.md` for the two meanings.
- When "with" can have two meanings in a sentence, write a different sentence (GR-2). (blocking)
  - Pass: `Start the agent. Give the file to the agent.`
  - Fail: `Start the agent with the file.`
- When a pronoun, for example "it", "they", or "this", can refer to 2 or more items, write the noun in place of the pronoun (GR-3 and GR-4). (blocking)
  - Pass: `Copy the file to the folder. Then open the file.`
  - Fail: `Copy the file to the folder. Then open it.`

## When you write a procedure or a rule

- When a sentence tells the reader to do an action, write the sentence in the imperative (rule 5.3). (blocking)
  - Pass: `Run the check.`
  - Fail: `You run the check.`
- When you write "must", write it only in a condition or in a safety instruction (rule 5.3). (blocking)
  - Pass: `If the file must stay, stop.`
  - Fail: `You must run the check.`
- When a sentence gives 2 instructions that do not occur at the same time, write 2 sentences (rule 5.2). (blocking)
  - Pass: `Open the file. Then delete the first line.`
  - Fail: `Open the file and delete the first line.`
- A step can have a second sentence that gives the result of its action or a limit (rule 5.2).

## When you write a note

- A note gives only information (rule 5.5). An agent does not always obey a note.
- When a note gives an instruction, a requirement, or a limit, move that text into a step or a rule (rule 5.5). (blocking)
  - Pass: `Note: The script runs for 2 minutes.`
  - Fail: `Note: Run the script as root.`
- To examine a note, read the procedure without the note.
- When a note gives information that prevents damage, move that information into a CAUTION. (blocking)
  - Pass: `CAUTION: Do not push with --force. The push deletes commits.`
  - Fail: `Note: A push with --force deletes commits.`
- When the user tells you to write a "note" that gives an instruction, write a rule. Give this change in the Summary part.

## When you write a safety list

- In a safety list, write "do not" in each item that tells the reader not to do an action (rule 4.3). (advisory)
  - Pass: `- Do not push with --force.`
  - Fail: `- No push with --force.`

## When you count words

- In a list, the colon stops a sentence (rule 8.4). The sentence before the colon and each list item are each one sentence.
- A colon also stops a sentence when a table or a code block follows it. A colon in the middle of a line does not stop a sentence.
- Text in parentheses counts as 1 word in its sentence (rule 8.5). It is also a sentence with its own word count.
- Each of these items counts as 1 word (rule 8.6):
  - A number, or a number with its unit.
  - An abbreviation, or an identifier with letters and digits.
  - Quoted text. In Agent instructions, a code span, a file path, a command, and a URL are quoted text.
  - A title.
- A name counts as its number of words, for example "Claude Code" counts as 2 words. This rule is stricter than rule 8.6, which counts a name as 1 word.
- A hyphenated word counts as 1 word (rule 8.7).
- Each word of a multi-word noun counts as 1 word. For example, "pull request" counts as 2 words.
- Step numbers are not words.
- A heading is a title, not a sentence. Do not count the words of a heading.

This table gives examples. In each example, the sentence and its word count obey the rules in this section.

| Sentence | Words |
|---|---|
| If the pull request is not merged, stop. | 8 |
| 1. Open the pull request. | 4 |
| Write the end-of-run report. | 4 |
| Run `git status --porcelain` before you commit. | 5 |
| When the user says "cut a release", use this skill. | 8 |
| Run the check (in the container) again. | 5 |
| CAUTION: Do not push with `--force`. | 6 |
| Make sure that the branch has no changes: `git status` gives no output. | 12 |
| Read references/review.md first. | 3 |
| Do a maximum of 3 review rounds. | 7 |

## When you write punctuation

- You can use all English punctuation marks, but not the semicolon (rule 8.1). (script check)

## Before a step with a risk

- A step has a risk when it can cause data loss or makes a change that you cannot undo. Examples are a step that pushes with `--force` and a step that deletes a branch.
- A rule bullet with a risk is also a step for this section.
- A step that other persons can see, but that you can undo, has no risk of this type. Examples are a step that opens a pull request and a step that pushes a tag.
- When a step makes a visible change that you can undo, start the step with a condition, also when the heading gives a condition. (blocking)
  - Pass: `When the user gives approval, open the pull request.`
  - Fail: `Open the pull request.`
- When a step has a risk, put a safety instruction directly before the step, as a different list item (rule 7.1). (blocking)
  - Pass: `- CAUTION: Make a backup. The next step deletes the data.` before `- Delete the database.`
  - Fail: `- Delete the database. CAUTION: You cannot undo this step.`
- When a task or a project file makes approval necessary for a step, start the step with that condition, also after a CAUTION. (blocking)
  - Pass: `When the user gives approval, delete the branch.`
  - Fail: `Delete the branch.` after a CAUTION
- When a safety instruction is for a risk of damage, start it with the signal word CAUTION. (advisory)
  - Pass: `CAUTION: Do not push with --force.`
  - Fail: `Be careful: do not push with --force.`
- Do not use the signal word WARNING. It is for a risk of injury to persons. A warning in the end-of-run report is a different item. (script check)
- After CAUTION, write the instruction or the condition first (rule 7.2). (advisory)
  - Pass: `CAUTION: Do not push with --force. The push deletes commits.`
  - Fail: `CAUTION: The push deletes commits. Do not push with --force.`
- When you write a CAUTION, give the risk or the possible result in its second sentence (rule 7.3). (advisory)
  - Pass: `CAUTION: Do not push with --force. The push deletes commits.`
  - Fail: `CAUTION: Do not push with --force.`

## When you write a word in capital letters

- Use no emphasis other than the signal word CAUTION. Do not write these words in capital letters: "IMPORTANT", "CRITICAL", "MUST", "NEVER", "ALWAYS", "SHOULD", "MAY", "NOTE", and "WARNING". Words such as "always" and "never" are not emphasis when they are not in capital letters. (script check)
- A word in capital letters is not emphasis when the text gives it as an example, for example "Use CAN or a condition."
