# Research: what published guidelines say about when to write a comment

Question (issue #535, map #532): Which published standards and guidelines say when a code comment is necessary, and what it must contain? What does each one say about comments that repeat the code, comments that give a reason or a hidden catch, a code change in place of a comment, comments that are out of date, and TODO and FIXME comments? Which sources can a Published Skill name and restate, and under which licence?

Use: the spec of the `code-comments` Skill (#532). The comment syntax and the documentation standards of each language are in issues #533 and #534, not here.

Sources, read on 2026-12-27. A commit is the last commit that changed the file.

- PEP 8: [`pep-0008.rst`](https://github.com/python/peps/blob/5514795/peps/pep-0008.rst), section "Comments", at `5514795`. Rendered at [peps.python.org/pep-0008](https://peps.python.org/pep-0008/#comments). Also the rejected [PEP 350, Codetags](https://peps.python.org/pep-0350/).
- Go: [Go Code Review Comments](https://go.dev/wiki/CodeReviewComments) (`golang/wiki` at `228ca0b`), [Go Doc Comments](https://go.dev/doc/comment), and the [`go/doc` package source](https://github.com/golang/go/blob/master/src/go/doc/reader.go).
- Google style guides: [C++](https://google.github.io/styleguide/cppguide.html#Comments), [Python](https://google.github.io/styleguide/pyguide.html#38-comments-and-docstrings), [Java](https://google.github.io/styleguide/javaguide.html#s4.8.6-comments), [TypeScript](https://google.github.io/styleguide/tsguide.html), [Shell](https://google.github.io/styleguide/shellguide.html#s4-comments), and Go: [guide](https://google.github.io/styleguide/go/guide) and [best practices](https://google.github.io/styleguide/go/best-practices). Repository `google/styleguide`, HEAD `c0dac57`.
- Google code review guide: [What to look for in a code review](https://google.github.io/eng-practices/review/reviewer/looking-for.html#comments) and [How to write code review comments](https://google.github.io/eng-practices/review/reviewer/comments.html#explanations).
- *Software Engineering at Google* (O'Reilly): the free online [chapter 8](https://abseil.io/resources/swe-book/html/ch08.html).
- Linux kernel: [coding style, section 8](https://docs.kernel.org/process/coding-style.html#commenting) (`323fa4b`) and [Rust coding guidelines](https://docs.kernel.org/rust/coding-guidelines.html#comments) (`2ecb981`).
- [LLVM Coding Standards](https://llvm.org/docs/CodingStandards.html#commenting) (`50517bf`).
- [C++ Core Guidelines](https://isocpp.github.io/CppCoreGuidelines/CppCoreGuidelines#S-naming), NL.1 to NL.3 (`5baf9fe`).
- Rust compiler: [rustc dev guide, conventions](https://rustc-dev-guide.rust-lang.org/conventions.html) (`129fe3d`).
- Chromium: [TODOs in code](https://chromium.googlesource.com/chromium/src/+/main/styleguide/todos.md) (`3701577`, read from the GitHub mirror).
- Sun and Oracle: [Code Conventions for the Java Programming Language, section 5](https://www.oracle.com/java/technologies/javase/codeconventions-comments.html) and [section 10](https://www.oracle.com/java/technologies/javase/codeconventions-programmingpractices.html). The page says that nobody maintains it and that its last revision is of 1999-04-20.
- [GNU Coding Standards, section 5.2](https://www.gnu.org/prep/standards/html_node/Comments.html).
- [Airbnb JavaScript Style Guide](https://github.com/airbnb/javascript#comments), rules 18.4 to 18.6 (`8ed1924`).
- [Drupal documentation standards](https://www.drupal.org/docs/develop/standards/php/api-documentation-and-comment-standards) and [WordPress PHP documentation standards](https://developer.wordpress.org/coding-standards/inline-documentation-standards/php/).
- [Kubernetes coding conventions](https://github.com/kubernetes/community/blob/7b08e42/contributors/guide/coding-conventions.md) and [Microsoft C# coding conventions](https://learn.microsoft.com/dotnet/csharp/fundamentals/coding-style/coding-conventions) (`156931b`).
- [A Philosophy of Software Design vs Clean Code](https://github.com/johnousterhout/aposd-vs-clean-code/blob/2ce0742/README.md#comments): a discussion that John Ousterhout and Robert C. Martin wrote together about their 2 books. Below: "the Ousterhout and Martin discussion".
- Studies: section 7.

## Summary

- The sources agree on one core rule: do not write a comment that repeats what the code clearly says. The most common positive rule is to write the reason, and to comment code that is tricky or not obvious.
- The sources do not agree on "why, not what". Google code review, Google Go, and the rustc guide prefer "why". The Linux kernel wants "what" (not "how") at the head of the function. LLVM wants "what the code tries to do, and why". WordPress tells the writer to avoid "why" in a documentation summary.
- Part of this conflict comes from the comment kind. Google separates implementation comments (the reason) from documentation comments (purpose, use, and behavior).
- Six sources tell the writer to improve the code first, and 3 of them are Google guides. John Ousterhout disagrees with one form of this rule: a very long name in place of a comment.
- PEP 8 has the strongest rule on old comments: a comment that contradicts the code is worse than no comment, and the comment changes with the code.
- For TODO, newer rules put an issue link first. Google Python and Google Java discourage a person as the context, and Chromium calls the username form deprecated. Google C++ and Google Shell still permit a name.
- No source in this list requires a date on each TODO. The Google guides want a specific date or a specific event only when the TODO is about a future action.
- `TODO` and `FIXME` have no common definition. The sources conflict (section 5).
- A Published Skill can name each source. Restrictive or unclear terms apply to 7 of them, and this research found no licence for WordPress (section 8).

## 1. Comments that repeat the code

| Source | What it says |
| - | - |
| PEP 8, "Inline Comments" | Use inline comments sparingly. An inline comment that states the obvious is unnecessary and distracts. Its bad and good examples have the same code, `x = x + 1`: "Increment x" is bad, and "Compensate for border" is sometimes useful. |
| Google C++, "Don'ts" | Do not state the obvious. Do not describe literally what the code does, unless a reader who knows C++ well does not see it. |
| Google Python, 3.8.5 | Never describe the code. Assume that the reader knows Python better than the writer, but does not know the goal of the writer. |
| Google Go, "Clarity" | Extra comments can hide the purpose of the code: they add clutter, repeat the code, contradict it, or add maintenance work. |
| Google TypeScript, "Make comments that actually add information" | Do not only repeat the name and the type of a parameter. `@param` and `@return` lines are necessary only when they add information. |
| C++ Core Guidelines, NL.1 | Do not say in a comment what the code can clearly say. Reasons: compilers do not read comments, comments are less precise, and people update them less consistently. |
| Linux kernel, section 8 | Warns of too many comments. Do not add kernel-doc text that only repeats the signature. |
| LLVM, "Doxygen Use" | Do not repeat what the API name or the signature shows. |
| Sun Java, section 5 | Do not duplicate information that is clear in the code. Redundant comments go out of date too easily. |
| GNU, 5.2 | It is not necessary to repeat the C argument declarations in words, or the function name. |

The sources differ on required documentation comments:

- Some sources require one for each public item, also when it can be redundant. [Go Code Review Comments](https://go.dev/wiki/CodeReviewComments#doc-comments) wants one for each top-level exported name, and accepts full sentences that seem a little redundant. PEP 8 wants a docstring for each public module, function, class, and method. For a method that is not public, PEP 8 wants a comment that says what the method does.
- GNU wants a comment on each function and on each static variable.
- Google TypeScript wants documentation for each top-level export, but lets the writer omit descriptions that the name and the type make obvious.

## 2. Comments that give a reason, a constraint, or a hidden catch

### When a comment is necessary

- Google C++ ("Implementation Comments") and Google Shell: comment the tricky, non-obvious, interesting, or important parts. Google Shell adds: do not comment everything.
- Google Python, 3.8.5: when the writer will have to explain the code at the next code review, the writer comments it now. Kubernetes has a similar signal: reviewer questions about why the code is as it is.
- Drupal, "In-line code comments": when the writer does not want to describe a section, that section needs a comment.
- Google Go, "Why is the code doing what it does?", names these catches: a nuance of the language, a nuance of the business logic, code that is hard to follow for performance reasons, and unexpected type conversions.
- Google Go best practices, ["Signal boosting"](https://google.github.io/styleguide/go/best-practices#signal-boost): add a comment when a line looks like a common pattern but is not, for example `err == nil`.
- *Software Engineering at Google*, chapter 8, names cases that must have a comment because the intent is not always obvious: fall-through in a switch, an empty catch block, and template metaprogramming.
- Linux kernel Rust guidelines: a `// SAFETY:` comment before each `unsafe` block, which says why the code is sound. This rule is for the kernel.
- GNU: name each nonstandard use of an argument, and each possible value that does not work as the reader expects.
- LLVM, "Method information": describe the edge cases, for example if a method returns null.
- Google JavaScript, [8.2.2](https://google.github.io/styleguide/jsguide.html#822-how-to-handle-a-warning): when the writer suppresses a false compiler warning, a comment convinces the reader that the code is safe.

### What the comment contains: why, what, or how

| Source | Why | What | How |
| - | - | - | - |
| Google code review | Yes, usually | No, with exceptions: regular expressions and complex algorithms | (not named) |
| Google Go | Yes, often better | Not as a repeat of the code | (not named) |
| Google C++ | Yes, as a higher-level comment | Only when the behavior is not obvious | (not named) |
| rustc dev guide | Yes. Detail is fine for non-obvious bugs. | No | (not named) |
| Linux kernel | Possibly | Yes, at the head of the function | Never |
| LLVM | Yes | Yes: what the code tries to do | Not at the level of small steps |
| C++ Core Guidelines, NL.2 | State the intent | Code says what it does, not what it is supposed to do | (not named) |
| WordPress, summary of a documentation block | Avoid | Yes, and "when" | (not named) |

The Google code review guide says that comments are different from the documentation of classes, modules, and functions. Documentation gives the purpose, the use, and the behavior. The Linux kernel Rust guidelines make the same separation: comments are for implementation details, not for users. The WordPress rule is only for documentation summaries, so it does not directly contradict the Google rule for implementation comments.

### Where the comment goes

- The Linux kernel tells the writer to avoid comments inside a function body, except small notes about something clever or ugly.
- Google Python, C++, and Shell put comments at the tricky code, which is usually inside the function.
- PEP 8 permits both, but wants few comments on the same line as the code.

## 3. A code change in place of a comment

- Google code review: when the code does not explain itself, make the code simpler. When a reviewer does not understand the code, the usual result is clearer code. A comment is only sometimes the correct answer, and not as an explanation of code that is too complex.
- Google C++: the best code documents itself. Good names are much better than obscure names with a comment. For an unclear argument, it gives 4 changes first (a named constant, an enum in place of a bool, an options struct, a named variable). A comment at the call is the last resort. Its example replaces a comment with the function name `IsAlreadyProcessed`.
- Google TypeScript: before a parameter name comment at a call, think about an interface that the caller fills by name.
- Google Go: let the code speak for itself, for example with names that describe themselves. But for unclear code it lists better names, more comments, and a refactor as equal options, and says that no one approach fits all cases.
- Sun Java, section 5: many comments can show code of poor quality. Before the writer adds a comment, the writer thinks about clearer code.
- Linux kernel: write code whose operation is obvious. Do not explain badly written code. A function that needs comments on its parts is probably too complex.
- LLVM, "Doxygen Use": use descriptive function and argument names, so that fewer documentation comments are necessary.

The disagreement: in the [Ousterhout and Martin discussion](https://github.com/johnousterhout/aposd-vs-clean-code/blob/2ce0742/README.md#comments-summary), Martin prefers to move the information of a comment into code when possible. Ousterhout says that very long names are hard to read, and prefers a shorter name with a comment. They agree that implementation code needs a comment only when the code is not obvious.

## 4. Comments that are out of date

- PEP 8: a comment that contradicts the code is worse than no comment. Make the update of the comment a priority when the code changes.
- Sun Java, section 5: avoid comments that will probably go out of date as the code changes.
- C++ Core Guidelines, NL.2: when the comment and the code disagree, both are probably wrong.
- Google code review: the reviewer also examines the comments that were there before the change. Examples are a TODO that the writer can now remove, or a comment that advises against this change.
- Google Go: the work to keep comments current is a cost of each extra comment.
- Drupal: document the current version of the code, not the differences from old code and not future plans. `@todo` and `@deprecated` are the exceptions.

The disagreement: Ousterhout says that old comments did not cause him large problems, and that missing comments cost much more. Martin says that bad comments, as people usually write them, cost more time than good comments save. The two authors give experience, not data.

## 5. TODO and FIXME comments

### Form

| Source | Form | Issue link | Person | Date |
| - | - | - | - | - |
| Google Python, 3.12 | `# TODO(example.com/12345): Text.` The form `# TODO: link - Text` is old and discouraged in new code. | Preferred | Avoid | A very specific date or event, only for a future action |
| Google Java, 4.8.6.2 | `// TODO: example.com/12345678 - Text` | Preferred | Avoid | The same rule |
| Google C++, "TODO Comments" | `// TODO(bug 12345): text` | One of the options | Permitted: name or e-mail address | The same rule |
| Google Shell | `# TODO(username): Text (bug ####)` | In the example, at the end | Name, e-mail address, or other identifier | (not stated) |
| Chromium | 1. `TODO(crbug.com/40192027): text`. 2. `TODO: crbug.com/40192027 - text`, less preferred. | Preferred | `TODO(username)` is deprecated | (not stated) |
| Drupal | `@todo Text`, with a Drupal.org link | Usually make an issue and refer to it | (not stated) | (not stated) |
| Airbnb | `// TODO: text` and `// FIXME: text` | (not stated) | (not stated) | (not stated) |
| Linux kernel Rust | `// TODO: Text.` and `// FIXME: Text.`, as full sentences | (not stated) | (not stated) | (not stated) |
| Go, `go/doc` | `MARKER(uid): text`. The tool collects a note only when it has text in the parentheses. | (not stated) | The field name is `UID` | (not stated) |

- The Google guides conflict with each other. Google Python calls `TODO: link - text` the old form. Google Java prescribes that form.
- The Google guides use a TODO for temporary code, a short-term solution, or code that is good enough but not perfect. The purpose of one form is that people can search for it and find more details.
- Google C++ and Google Shell say that the name is the person with the best context, not a promise that this person will do the fix.

### The difference between TODO and FIXME

| Source | TODO | FIXME |
| - | - | - |
| Airbnb, 18.4 to 18.6 | A solution that somebody must implement | A problem that somebody must examine again |
| rustc dev guide | Only for work before the merge. The `tidy` script reports an error for `// TODO`. | For a note that stays in the code |
| Sun Java, 10.5.4 | (not named) | Code that is wrong and does not work. `XXX` marks code that is wrong but works. |
| Google guides in this list | The only marker that they define | (not named) |

PEP 350 tried to standardize these markers for Python. Its [rejection notice](https://peps.python.org/pep-0350/#rejection-notice) says that there is no desire to make the standard library follow it. So no Python standard for TODO comes from a PEP in this list.

## 6. Comments as text

- Complete sentences: PEP 8, GNU, and the Linux kernel Rust guidelines ask for them. Google C++ and Python say that they are often more readable, and permit a less formal short comment at the end of a line.
- PEP 8 and GNU ask for comments in English. PEP 8 gives an exception when the writer is almost certain that only speakers of a different language will read the code.
- C++ Core Guidelines, NL.3: keep comments short. Long text makes the code harder to read.

## 7. Studies

| Study | Status | Result | Limit |
| - | - | - | - |
| Wang and others, [What Makes a Good TODO Comment?](https://arxiv.org/abs/2503.15277), [DOI 10.1145/3664811](https://doi.org/10.1145/3664811) | Peer-reviewed: ACM TOSEM, 2024 | The authors classified 2,863 TODO comments from 100 popular Java repositories. About 46.7% had low quality. A good task TODO says clearly what to do and how. A TODO with only an issue link counts as low quality, because the link can move or disappear. Good TODOs took 98.56 days on average to resolve, and low-quality TODOs took 234.79 days (Table 4). | Java only. The authors defined "quality". The share that developers resolved differs only a little (15.67% and 13.24%). |
| Wen and others, [A Large-Scale Empirical Study on Code-Comment Inconsistencies](https://www.inf.usi.ch/faculty/lanza/PUBS/P/Wen2019a.pdf) | Peer-reviewed: ICPC 2019 | In 1,500 Java projects, many kinds of code change triggered a comment change in only about 10% to 20% of cases. Changes to arrays, lambda expressions, loops, literals, method calls, and names triggered fewer. Changes to selection statements and variable declarations were among those that triggered more. | A code change with no comment change is only a possible inconsistency. |
| Ibrahim and others, [On the Relationship between Comment Update Practices and Software Bugs](https://sail.cs.queensu.ca/data/pdfs/JSS_OnTheRelationshipBetweenCommentUpdatePracticesAndSoftwareBugs.pdf) | Peer-reviewed: Journal of Systems and Software, 2012 | Code changes with no comment update do not always correlate with more bugs. The risk is a sudden break from the usual update practice of a function. | 3 systems: FreeBSD, PostgreSQL, Eclipse. |
| Radmanesh and others, [Investigating the Impact of Code Comment Inconsistency on Bug Introducing](https://arxiv.org/abs/2409.10781) | arXiv preprint. This research did not find a peer-reviewed version. | Inconsistent changes were about 1.5 times more likely to lead to a commit that adds a bug. The effect is highest directly after the inconsistency starts. | GPT-3.5 found the inconsistencies. The result is a correlation. |
| [On the Impact of Code Comments for Automated Bug-Fixing](https://arxiv.org/abs/2601.23059) | arXiv. This research read only the abstract, and did not verify the venue. | Comments improved the bug fixes of language models by up to 3 times, when they were there in training and in use. Comments with implementation details helped most. | About models, not about persons. Another model wrote some of the comments. |

The studies conflict in part. Ibrahim and others do not find a general link between inconsistent updates and bugs, and Radmanesh and others do. The bug-fixing study favors implementation detail, which many style guides discourage for persons.

## 8. Licences, and the sources that a Skill can name

This section gives facts about licences, not legal advice. No source in this list forbids its name or a link to it. The columns apply when a Skill copies or adapts the text.

| Source | Licence | Effect |
| - | - | - |
| PEP 8 | [Public domain](https://peps.python.org/pep-0008/#copyright) | None |
| Google style guides, Google code review guide | [CC BY 3.0](https://github.com/google/styleguide/blob/gh-pages/LICENSE), [CC BY 3.0](https://github.com/google/eng-practices/blob/master/LICENSE) | Adapted text needs attribution |
| Go documents on go.dev | [CC BY 4.0 for the text, BSD for the code](https://go.dev/copyright) | Adapted text needs attribution |
| Microsoft C# conventions | [CC BY 4.0](https://github.com/dotnet/docs/blob/main/LICENSE) | Adapted text needs attribution |
| LLVM | [Apache 2.0 with LLVM exceptions](https://github.com/llvm/llvm-project/blob/main/LICENSE.TXT) | Copied text needs the licence notices |
| rustc dev guide | [MIT](https://github.com/rust-lang/rustc-dev-guide/blob/main/LICENSE-MIT) or Apache 2.0 | Copied text needs the licence notice |
| Kubernetes community | [Apache 2.0](https://github.com/kubernetes/community/blob/master/LICENSE) | Copied text needs the licence notices |
| Airbnb | [MIT](https://github.com/airbnb/javascript/blob/master/LICENSE.md) | Copied text needs the licence notice |
| Chromium | [BSD style](https://chromium.googlesource.com/chromium/src/+/main/LICENSE) | Copied text needs the licence notice |
| Linux kernel documents | [GPL-2.0](https://github.com/torvalds/linux/blob/master/COPYING) | Restrictive: copyleft for copied or derived text |
| GNU Coding Standards | [GFDL 1.3 or later](https://www.gnu.org/prep/standards/standards.html) | Restrictive: copyleft |
| Drupal documentation | [CC BY-SA 2.0](https://www.drupal.org/docs/develop/standards/php/api-documentation-and-comment-standards) (page footer) | Restrictive: share-alike |
| *Software Engineering at Google*, online | [CC BY-NC-ND 4.0](https://abseil.io/resources/swe-book/html/ch10.html) (end of each chapter) | Restrictive: no adapted text, no commercial use |
| C++ Core Guidelines | [Own licence](https://github.com/isocpp/CppCoreGuidelines/blob/master/LICENSE): personal or internal business use only | Restrictive for a public Skill that copies or adapts text |
| Ousterhout and Martin discussion | No licence in the repository | Unclear: no permission to copy |
| Sun and Oracle Java conventions | Not verified | Unclear. The page is also old and has no maintenance. |

This research found no licence on the WordPress page, and did not search further.

A restatement of a rule in new words, with the name and the URL of the source, copies no text. This is the same method that `MEMORY.md` requires for ASD-STE100. The sources with a permissive licence that say most on this question are PEP 8, the Google style guides, and the Google code review guide.

## 9. What this research did not verify

- *Clean Code* and *A Philosophy of Software Design* are not free online. This file gives only what their authors say in the open discussion. That discussion quotes *Clean Code*, page 54. This research did not compare the quotation with the book.
- The Microsoft C# conventions give rules for the form of comments, not for when to write one. The Rust style guide also gives [only the form](https://doc.rust-lang.org/style-guide/#comments).
- [Go Doc Comments](https://go.dev/doc/comment) covers documentation comments, not comments inside functions.
- The PEAR coding standards page redirected to the PEAR home page, so this file does not use PEAR.
- The search for studies was short. It is not a full review of the literature.
