---
name: code-comments
description: "When you write, change, or delete a comment in code, use this Skill. When the Operator asks about code comments, for example for a review or a conversion, use this Skill. When a prompt says \"add a comment\", \"add a docblock\", \"write a docstring\", \"add a TODO\", \"review the comments\", or \"convert the comments\", use this Skill. This Skill tells you when code needs a comment, what the comment contains, and what to do with the old comments in changed code. Do not use it only because you add a function, change code, or review code. Do not use it for a comment on an issue or a pull request."
---

# Code comments

This Skill tells you when to write a comment in code, and what the comment contains. It is applicable to each language. For a question that this Skill does not answer, use your own judgment.

## Terms in this Skill

- The **Operator** is the person who controls a project and its agents.
- A **descriptive comment** is a comment that explains code to a reader of that code.
- A **documentation comment** is a comment in the documentation form of the language, for example a docblock or a docstring. It describes a function, a class, or a property. For a function, it can describe the parameters, the return value, and the errors.
- A **hidden catch** is something important that the reader cannot see in the code.
- A **tool comment** is a comment that gives an instruction to a tool, for example `// @ts-expect-error` or `# type: ignore`.
- The **changed code** is the code that the task adds or changes.

## Before you write or change a comment

- Apply this Skill to the comments that you write and to the old comments in the changed code. Do not change other old comments, because the diff then shows only the task.
- Do not rename, split, or refactor code because of this Skill. This Skill is only about comments. For example, when a bad name makes the code unclear, keep the name and write a descriptive comment.
- Keep each tool comment and each license header as it is, because tools and licenses need the exact text of these comments.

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

When a documentation comment gives a fact that the name and the type do not give, write the documentation comment. In all other cases, write no documentation comment.

## When the changed code has an old comment

- When an old comment is wrong and the code still needs a comment, correct the old comment. "When you write a descriptive comment" and "When you write a documentation comment" tell when code needs a comment.
- When an old comment only repeats the code, delete the old comment. Do not ask the Operator first.

## When you write a TODO or FIXME comment

- Complete all work of the task. Write a new TODO or FIXME comment only for work outside the task.
- Do not invent a link, for example a link to an issue.
- In your final message, list each new TODO and FIXME comment. The Operator then knows about the open work.

## When you select the form of a comment

Use the comment style of the project. The comment style controls only the form of a comment, not when you write a comment. When the project has no clear comment style, use the standard of the language. This table gives the standards of some languages. The table is not complete.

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

When the form of a comment and a writing rule do not agree, obey the form of the comment. This priority is also applicable to the writing rules of the human-communication Skill. For example, `Returns the user.` is correct in a Java comment.
