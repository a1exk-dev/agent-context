---
name: code-comments
description: "When you write, change, or delete a comment in code, use this Skill. When the Operator asks about code comments, for example for a review or a conversion, use this Skill. When a prompt says \"add a comment\", \"add a docblock\", \"write a docstring\", \"add a TODO\", \"review the comments\", or \"convert the comments\", use this Skill. This Skill tells you when code needs a comment, what the comment contains, and what to do with the old comments in changed code. It reads the file \"code-comments-policy.md\" in the `docs/agents/` folder. Do not use it only because you add a function, change code, or review code. Do not use it for a comment on an issue or a pull request."
---

# Code comments

This Skill tells you when to write a comment in code, and what the comment contains. It is applicable to each language. For a question that this Skill does not answer, use your own judgment.

## Terms in this Skill

- The **Operator** is the person who controls a project and its agents.
- A **descriptive comment** is a comment that explains code to a reader of that code.
- A **documentation comment** is a comment that the tools of the language read as documentation, for example a docblock or a docstring. It describes a function, a class, or a property. For a function, it can describe the parameters, the return value, and the errors.
- A **hidden catch** is something important that the reader cannot see in the code.
- A **tool comment** is a comment that gives an instruction to a tool, for example `// @ts-expect-error` or `# type: ignore`.
- The **comment style** is the form of a comment, for example its markers, its position, and its usual phrases.
- The **changed code** is the code that the task adds or changes.
- The **Code comments policy** is the file "code-comments-policy.md" in the `docs/agents/` folder of the project. It holds the decisions of the Operator for code comments.
- A **Setting** is one line `- <name>: <value>` of the Code comments policy.
- A **review** is a task in which you report the problems of comments and change no file.
- A **conversion** applies this Skill to old comments outside the changed code. It changes comments, not code.
- A **conversion offer** is one question at the end of a task. It offers a conversion of the old comments in the files that the task changed.

The Operator cannot answer when you have no question tool, or when a call of the question tool gives an error.

## Before you start a task with this Skill

Do these steps before the task, also before a review:

1. Run `cat -n docs/agents/code-comments-policy.md` to read the Code comments policy and its line numbers.
2. If the Code comments policy is there, examine each line. A correct line is the title `# Code comments policy`, a blank line, or a Setting with a name and a value from the next table. Each other line is an incorrect line. When 2 or more Settings have the same name, each Setting after the first Setting with that name is an incorrect line.
3. If the Code comments policy has an incorrect line, stop the task. You cannot know which decision of the Operator an incorrect line gives. Change no file. In your final message, give the number and the text of each incorrect line. Tell the Operator to correct or delete the Code comments policy.
4. If the task is a review, do no setup of the Code comments policy. For each Setting that has no line, use the default value from the next table. When the Code comments policy is not there, use all default values. Write no file, because a review is read-only. Skip step 5.
5. If the Code comments policy is not there, or a Setting of the next table has no line, read `references/policy-setup.md`. Then do "When the Code comments policy is not there" or "When a Setting has no line".

| Setting | Values | Default value |
|---|---|---|
| `Comment style` | `project` or `language` | `project` |
| `Documentation comments` | `off`, `useful`, `public`, or `all` | `useful` |
| `New TODO comments` | `on` or `off` | `on` |
| `Convert existing proposal` | `on` or `off` | `off` |

## Before you write or change a comment

- Apply this Skill to the comments that you write and to the old comments in the changed code. Change other old comments only in a conversion, because the diff of a different task then shows only that task.
- Do not rename, split, or refactor code because of this Skill. This Skill is only about comments. For example, when a bad name makes the code unclear, keep the name and write a descriptive comment.
- Keep each tool comment and each license header as it is, also in a conversion. Tools and licenses need the exact text of these comments.

## When you write a descriptive comment

A descriptive comment is necessary only in these 2 cases:

- The code does not make clear what it does.
- The code has a hidden catch.

In all other cases, write no descriptive comment.

This table gives examples of a hidden catch. The table does not give all hidden catches, so also look for other hidden catches.

| Hidden catch | Example of a comment |
|---|---|
| Outside reason | `// The API returns 200 also for errors, so read "status".` |
| Necessary order | `// Clear the cache first, or the next read gives old data.` |
| Code that looks like a bug, but is not a bug | `// Empty on purpose: a missing file is normal here.` |
| Strange number | `// 63 is the maximum length of a DNS label.` |

- Give only the fact that the code does not show.
- Write 1 or 2 sentences. When the hidden catch needs a longer comment, write more sentences.

## When you write a documentation comment

The Setting `Documentation comments` tells you when to write a documentation comment. It is applicable to each language.

| Value | Meaning |
|---|---|
| `off` | Write no documentation comment. Exception: when a tool of the project needs a type that the code cannot give, write that type. An example is `@param list<string> $names` for PHPStan. |
| `useful` | Write a documentation comment only for a fact that the name and the type do not give. |
| `public` | Write a full documentation comment for public code. For private code, obey the value `useful`. |
| `all` | Write a full documentation comment for public code and for private code. |

- When the Setting asks for a part of a documentation comment, write the part, also when the part repeats the code. Do not delete an old part that the Setting asks for.
- When the code has a hidden catch, write a descriptive comment, also when the Setting is `off`.

## When the changed code has an old comment

- When an old comment is wrong and the code still needs a comment, correct the old comment. "When you write a descriptive comment" and "When you write a documentation comment" tell when code needs a comment.
- When an old comment only repeats the code, and the Setting `Documentation comments` does not ask for that comment, delete the old comment. Do not ask the Operator first.

## When you write a TODO or FIXME comment

- Complete all work of the task.
- When the Setting `New TODO comments` is `on`, write a new TODO or FIXME comment only for work outside the task.
- When the Setting `New TODO comments` is `off`, write no new TODO or FIXME comment. In your final message, tell the Operator which work outside the task stays open. Include the work that the prompt already names, because that work also stays open.
- When the prompt asks for a TODO or FIXME comment, write the comment, also when the Setting `New TODO comments` is `off`.
- Do not invent a link, for example a link to an issue.
- In your final message, list each new TODO and FIXME comment. The Operator then knows about the open work.

## When you select the comment style

The Setting `Comment style` tells you which comment style to use. It does not tell you when to write a comment.

- When the value is `project`, use the comment style of the project. Look for the comment style in this sequence, because the project instructions come first:
  1. Look in the project instructions, for example `AGENTS.md`.
  2. Look in the linter configuration.
  3. Look at the nearest comments.

  When the project has no clear comment style, use the standard of the language.
- When the value is `language`, use the standard of the language, also when the old comments have a different comment style.

This table gives the standards of some languages. The table is not complete.

| Language | Standard |
|---|---|
| PHP | PSR-5 and PSR-19 (https://www.php-fig.org/psr/). The two standards are drafts. |
| JavaScript | JSDoc (https://jsdoc.app/) |
| TypeScript | TSDoc (https://tsdoc.org/) |
| Go | Go Doc Comments (https://go.dev/doc/comment) |
| Python | PEP 257 (https://peps.python.org/pep-0257/) and PEP 8 (https://peps.python.org/pep-0008/) |
| Java | Documentation Comment Specification (https://docs.oracle.com/en/java/javase/25/docs/specs/javadoc/doc-comment-spec.html) |
| C# | XML documentation comments (https://learn.microsoft.com/en-us/dotnet/csharp/language-reference/xmldoc/) |
| Rust | The rustdoc book (https://doc.rust-lang.org/rustdoc/how-to-write-documentation.html) |

## When you write the sentences of a comment

When your list of Skills has the human-communication Skill, and you did not load it in this session, load it now. When your list of Skills does not have the human-communication Skill, obey these 5 writing rules. They are our own words for a part of ASD-STE100 (https://www.asd-ste100.org/STE_downloads.html) and ISO 24495-1 (https://www.iso.org/standard/78907.html):

- Give the important fact first.
- Write a maximum of 25 words in each sentence (ASD-STE100, 4.1).
- Use the active voice (ASD-STE100, 3.6).
- Use one term for each item, and use the name from the code (ASD-STE100, 1.11 and 6.2).
- Do not write "should", "may", "might", or "would". Write "will" for an expected result and "can" for a possibility.

When the comment style and a writing rule do not agree, obey the comment style. This priority is also applicable to the writing rules of the human-communication Skill. For example, `Returns the user.` is correct in a Java comment.

## When the Operator asks for a review of comments

- In your final message, report each place where the comments do not obey this Skill.
- Do not correct these places, because the Operator decides what to correct.

## When the Operator asks for a conversion, or when you complete a task

- Before you do a requested conversion or make a conversion offer, read `references/conversion.md`. Then do "When you do a requested conversion" or "When you make the conversion offer".
- When the Operator asks for a conversion of a file, a folder, or the full project, do the requested conversion. Do the requested conversion also when the Setting `Convert existing proposal` is `off`.
- When you complete a task that changed files and the Setting `Convert existing proposal` is `on`, make the conversion offer.
- When the Setting `Convert existing proposal` is `off`, make no conversion offer.
