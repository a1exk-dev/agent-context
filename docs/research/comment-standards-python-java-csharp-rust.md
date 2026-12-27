# Research: comment standards of Python, Java, C#, and Rust

<!-- cspell:ignore docstrings numpydoc pydocstyle doclint doclet rustdoc rustfmt rustc clippy Checkstyle Javadoc javac Codetags FIXME StyleCop docparams numpy typeparam inheritdoc cref temurin -->

Question (issue #534, map #532): Which comment forms and documentation standards do Python, Java, C#, and Rust have? When does each standard ask for comments on parameters, return values, and errors? What do popular linters require by default, and what is the usual form of TODO and FIXME comments?

Use: the spec of the `code-comments` Skill (#532). This file reports facts. It makes no design decision for the Skill.

Sources, read on 2026-12-27. The commit is the head of the default branch on that day.

- Python: [PEP 8](https://peps.python.org/pep-0008/), [PEP 257](https://peps.python.org/pep-0257/), [PEP 350](https://peps.python.org/pep-0350/), and [PEP 1](https://peps.python.org/pep-0001/) (python/peps `e003f7d`). [Python reference, "Comments"](https://docs.python.org/3/reference/lexical_analysis.html#comments) (python/cpython `e62e59b`). [Google Python Style Guide](https://google.github.io/styleguide/pyguide.html) (google/styleguide `c0dac57`). [numpydoc style guide](https://numpydoc.readthedocs.io/en/latest/format.html) (numpy/numpydoc `9def1f9`).
- Java: [JLS SE 25, 3.7](https://docs.oracle.com/javase/specs/jls/se25/html/jls-3.html#jls-3.7). [JavaDoc comment specification, JDK 25](https://docs.oracle.com/en/java/javase/25/docs/specs/javadoc/doc-comment-spec.html). [JEP 467](https://openjdk.org/jeps/467). [`javadoc`](https://docs.oracle.com/en/java/javase/25/docs/specs/man/javadoc.html) and [`javac`](https://docs.oracle.com/en/java/javase/25/docs/specs/man/javac.html) manuals, JDK 25. [Google Java Style Guide](https://google.github.io/styleguide/javaguide.html). [Sun Code Conventions, chapter 5](https://www.oracle.com/java/technologies/javase/codeconventions-comments.html). [How to Write Doc Comments for the Javadoc Tool](https://web.archive.org/web/20241231150032/https://www.oracle.com/technical-resources/articles/java/javadoc-tool.html) (archive copy, see section 8).
- C#: C# standard, [comments](https://github.com/dotnet/csharpstandard/blob/draft-v8/standard/lexical-structure.md#633-comments) and [Annex D](https://github.com/dotnet/csharpstandard/blob/standard-v7/standard/documentation-comments.md). [ECMA-334](https://ecma-international.org/publications-and-standards/standards/ecma-334/). Microsoft Learn: [XML documentation comments](https://learn.microsoft.com/en-us/dotnet/csharp/language-reference/xmldoc/), [recommended tags](https://learn.microsoft.com/en-us/dotnet/csharp/language-reference/xmldoc/recommended-tags), [coding conventions](https://learn.microsoft.com/en-us/dotnet/csharp/fundamentals/coding-style/coding-conventions) (dotnet/docs `2586268`). [Google C# guide](https://google.github.io/styleguide/csharpguide.html).
- Rust: [Rust Reference, "Comments"](https://doc.rust-lang.org/reference/comments.html) (rust-lang/reference `e88e831`). [Rust Style Guide](https://doc.rust-lang.org/style-guide/) and [rustdoc book](https://doc.rust-lang.org/rustdoc/how-to-write-documentation.html) (rust-lang/rust `3abb837`). [Rust API Guidelines](https://rust-lang.github.io/api-guidelines/documentation.html) (`97a0969`). [RFC 505](https://github.com/rust-lang/rfcs/blob/main/text/0505-api-comment-conventions.md) and [RFC 1574](https://github.com/rust-lang/rfcs/blob/main/text/1574-more-api-documentation-conventions.md) (`8d54645`). [Standard library developers guide](https://std-dev-guide.rust-lang.org/development/how-to-write-documentation.html).
- Linters: Ruff 0.17.8, pydocstyle, Pylint, Checkstyle (`3a36016`), StyleCop Analyzers (`aac36fb`), Roslyn, and Clippy (`3bfbbc7`). Section 6 gives each URL.
- Observed: one run of `javadoc` and `javac` in the image `eclipse-temurin:25-jdk` (OpenJDK 25.0.5.1). These facts have the mark "observed".

## Summary

- Parameter comments divide the languages. The JavaDoc specification asks for a tag for each parameter. C# asks for all `<param>` tags or none. The Python styles make parameter sections conditional. The Rust sources that were read define no parameter section.
- Types: Google Python asks for a type in the docstring only when the code has no annotation. The rustdoc book sees "no benefit" in types in the text. The Java and C# forms have no field for a type. NumPy style writes the types.
- Errors have stronger support than parameters. Each language has a place for them: `Raises:`, `@throws`, `<exception>`, and `# Errors` with `# Panics` and `# Safety`.
- Linters: in Ruff, `rustc`, `javac`, and the C# compiler, no missing-parameter check is on by default. In the `javadoc` tool, the Checkstyle Sun configuration, and StyleCop Analyzers, the check is on.
- TODO: no language standard that was read defines a form. The Google guides, the linters, and the Rust compiler project do. Their forms do not agree.
- Project style: PEP 8 gives a project guide precedence over PEP 8. Google Java tells the writer to match the Javadoc style that a file already uses.

## 1. Comparison table

| Subject | Python | Java | C# | Rust |
| - | - | - | - | - |
| Single line | `# text` | `// text` | `// Text.` | `// Text.` |
| Multi-line | `#` on each line. The language has no block comment. | `/* ... */` or `//` on each line | `//` on each line. Microsoft avoids `/* */`. | `//` on each line. `/* */` nests, but the style guide prefers `//`. |
| Documentation | Docstring `"""..."""`, the first statement in the body | `/** ... */`, or `///` with Markdown since JDK 23 | `///` with XML tags. `/** */` is legal. | `///` for the next item, `//!` for the enclosing module or crate, with Markdown |
| Parameters | Google `Args:`, NumPy `Parameters`, or a PEP 257 list | `@param name text` | `<param name="name">text</param>` | Prose. No standard section. |
| Return value | Google `Returns:`, NumPy `Returns` | `@return text` or `{@return text}` | `<returns>text</returns>` | Prose, usually in the summary |
| Errors | `Raises:` or `Raises` | `@throws Type text` | `<exception cref="Type">text</exception>` | `# Errors`, `# Panics`, `# Safety` |
| Does the standard ask for each parameter? | PEP 257: "if applicable". Google: not when a one-line docstring is sufficient. | Yes, in the JavaDoc specification. Google Java is less strict. | Only when one `<param>` is there | No |
| Default check for a missing parameter | Ruff: off. Pylint: extension only. | `javac`: off. `javadoc`: warning. Checkstyle Sun: on. Checkstyle Google: missing tags permitted. | Compiler: only with XML output. StyleCop: on after installation. | None found |
| Summary mood | PEP 257: command ("Return"). Google: either, but one for each file. | Google: a phrase, for example "Returns the customer ID." | No rule found in Microsoft sources. Google: "Opens the file". | RFC 1574: "Returns", not "Return" |
| TODO form | Google: `# TODO(link): text` | Google: `// TODO: link - text` | No written form found. Visual Studio reads `// TODO: text`. | No general form. The compiler project lands `// FIXME`, not `// TODO`. |
| Status | PEP 8 and PEP 257: Active | JEP 467: delivered in JDK 23. Sun conventions: archive only. | ECMA-334, 7th edition. The documentation annex is informative. | RFCs merged. API Guidelines: recommendations. |

## 2. Python

### 2.1. Syntax and correct lines

- The language has one comment form: `#` to the end of the line ([reference](https://docs.python.org/3/reference/lexical_analysis.html#comments)).
- Block comments: each line starts with `#` and one space, at the indentation of the code. A line with a single `#` separates paragraphs ([PEP 8](https://peps.python.org/pep-0008/#block-comments)).
- Inline comments: at least two spaces before `#`, then one space. PEP 8 says "Use inline comments sparingly" and calls a comment that states the obvious "distracting" ([PEP 8](https://peps.python.org/pep-0008/#inline-comments)).
- Comments "should be complete sentences" with a capital first letter ([PEP 8](https://peps.python.org/pep-0008/#comments)).
- A docstring is a string literal, not a comment. It is the first statement of a module, function, class, or method, and becomes `__doc__`. PEP 257 always uses `"""` ([PEP 257](https://peps.python.org/pep-0257/#what-is-a-docstring)).
- A one-line docstring keeps both quotes on one line. A longer docstring has a summary line, a blank line, and the description. Its closing quotes are on their own line ([PEP 257](https://peps.python.org/pep-0257/#multi-line-docstrings)).

```python
# Compensate for the border, because the driver counts
# only the visible columns.
#
# This paragraph is separate.
width = width + 1  # The border has 1 column.


def close(handle: int) -> None:
    """Close the handle."""


def fetch(keys: list[str], strict: bool = False) -> dict[str, str]:
    """Fetch the rows for the keys.

    Args:
        keys: The key of each row to fetch.
        strict: If True, return only rows with a value for each key.

    Returns:
        A dict from key to row. An unknown key is not in the dict.

    Raises:
        ConnectionError: The table is not reachable.
    """
```

The same parameter in the NumPy style:

```python
    """Fetch the rows for the keys.

    Parameters
    ----------
    keys : list of str
        The key of each row to fetch.
    """
```

### 2.2. Which form for which purpose

- Public modules, functions, classes, and methods get docstrings. A non-public method needs none, but PEP 8 asks for a comment after the `def` line that tells what the method does ([PEP 8](https://peps.python.org/pep-0008/#documentation-strings)).
- Google makes a docstring mandatory for a function that is part of the public API, has a nontrivial size, or has non-obvious logic ([3.8.3](https://google.github.io/styleguide/pyguide.html#383-functions-and-methods)).
- Google puts `#` comments in "tricky parts of the code" and says "never describe the code" ([3.8.5](https://google.github.io/styleguide/pyguide.html#385-block-and-inline-comments)).

### 2.3. Parameters, return values, and errors

- PEP 257: a function docstring documents the arguments, return values, side effects, and exceptions, "all if applicable". A one-line docstring is not a "signature" that repeats the parameters, because introspection gives them. The return value is an exception: the docstring mentions it ([PEP 257](https://peps.python.org/pep-0257/#one-line-docstrings)). PEP 257 fixes no markup.
- Google: the sections "can be omitted in cases where the function's name and signature are informative enough that it can be aptly described using a one-line docstring". When `Args:` is there, it lists each parameter by name ([3.8.3](https://google.github.io/styleguide/pyguide.html#383-functions-and-methods)).
- Google and types: the text gives the type only "if the code does not contain a corresponding type annotation". `Returns:` is not necessary when the function returns only `None`, or when the first sentence is sufficient.
- Google and errors: `Raises:` lists the exceptions that are relevant to the interface. It does not list an exception that occurs when the caller breaks the documented API.
- Google and overrides: a method with `@override` needs no docstring unless it changes the contract.
- NumPy: `Parameters` describes the arguments "and their respective types". The parameter type can be absent, but the type of each return value is "always required". `Raises` is optional, "only for errors that are non-obvious or have a large chance of getting raised" ([numpydoc](https://numpydoc.readthedocs.io/en/latest/format.html#parameters)). It has no rule about types that annotations already give.

## 3. Java

### 3.1. Syntax and correct lines

- The JLS has two forms, `/* */` and `//`. Comments do not nest ([JLS 3.7](https://docs.oracle.com/javase/specs/jls/se25/html/jls-3.html#jls-3.7)). The JavaDoc specification, not JLS 3.7, defines documentation comments.
- Traditional documentation comments start with `/**`. The tool removes the leading asterisks ([specification](https://docs.oracle.com/en/java/javase/25/docs/specs/javadoc/doc-comment-spec.html)).
- Markdown documentation comments are consecutive lines that start with `///`. The block tags, for example `@param`, stay the same ([JEP 467](https://openjdk.org/jeps/467), release 23).
- In a JDK before 23, `///` is an ordinary `//` comment, because the lexical grammar gives it no other meaning. This is a conclusion from the JLS and the JEP.
- Google: in a multi-line `/* */` comment, each later line starts with an aligned `*`. Multi-line `//` is also permitted. Boxes of asterisks are not ([4.8.6.1](https://google.github.io/styleguide/javaguide.html#s4.8.6.1-block-comment-style)).

```java
// One line about the implementation.

/*
 * A longer comment about
 * the implementation.
 */

/**
 * Returns the row for the key.
 *
 * @param key the key of the row, not empty
 * @return the row, or null if the key is unknown
 * @throws IOException if the table is not reachable
 */
Row fetch(String key) throws IOException { ... }

/// Returns the row for the key.
///
/// @param key the key of the row, not empty
/// @return the row, or `null` if the key is unknown
/// @throws IOException if the table is not reachable
Row fetch(String key) throws IOException { ... }
```

### 3.2. Which form for which purpose

- Google now says "Markdown Javadoc is preferred for new Javadoc comments, though Traditional Javadoc is also acceptable". It adds: "Avoid mixing both styles within the same file; when editing an existing file, match the style already used there" ([7.1.1](https://google.github.io/styleguide/javaguide.html#s7.1.1-javadoc-multi-line)).
- Google asks for Javadoc on each visible class, member, or record component. "Simple, obvious" members and overrides are exceptions ([7.3](https://google.github.io/styleguide/javaguide.html#s7.3-javadoc-where-required)).
- The Sun conventions use `/* */` and `//` for the implementation, and `/** */` for the specification of the code. They say to avoid "duplicating information that is present in (and clear from) the code" ([chapter 5](https://www.oracle.com/java/technologies/javase/codeconventions-comments.html)).

### 3.3. Parameters, return values, and errors

- The JavaDoc specification says that the comment of a method "must at least provide" these items: a main description, a `param` tag for each type parameter and each parameter, a `return` tag when the result is not `void`, and a `throws` tag for each type in the `throws` clause. An overriding method inherits the missing items ([Method Documentation](https://docs.oracle.com/en/java/javase/25/docs/specs/javadoc/doc-comment-spec.html)). The specification calls a missing item "an error". The tool reports only a warning (observed).
- The old Oracle guide agrees: `@param` is "required" by convention "even when the description is obvious", and `@return` is required "even if it is redundant" ([Required Tags](https://web.archive.org/web/20241231150032/https://www.oracle.com/technical-resources/articles/java/javadoc-tool.html)).
- Google is less strict. It fixes the order `@param`, `@return`, `@throws`, `@deprecated`, and forbids an empty description, but only for tags "that are used" ([7.1.3](https://google.github.io/styleguide/javaguide.html#s7.1.3-javadoc-block-tags)). It calls a comment that has only `@return the customer ID` incorrect. The correct forms are `Returns the customer ID.` and `{@return the customer ID}` ([7.2](https://google.github.io/styleguide/javaguide.html#s7.2-summary-fragment)).
- Google warns against too much omission: do not omit `@param canonicalName` when a typical reader does not know the term ([7.3.1](https://google.github.io/styleguide/javaguide.html#s7.3.1-javadoc-exception-self-explanatory)).

## 4. C\#

### 4.1. Syntax and correct lines

- The language has `//` and `/* */` comments ([standard 6.3.3](https://github.com/dotnet/csharpstandard/blob/draft-v8/standard/lexical-structure.md#633-comments)).
- Documentation comments use `///` or `/** */` with well-formed XML, directly before the type or member and before its attributes ([Annex D](https://github.com/dotnet/csharpstandard/blob/standard-v7/standard/documentation-comments.md)). Microsoft's examples and templates use `///` ([XML comment formats](https://learn.microsoft.com/en-us/dotnet/csharp/language-reference/xmldoc/)).
- `///` text without tags goes into the XML file, but IntelliSense and most other tools do not read it (same page).
- Microsoft's conventions: one space after `//`, a capital first letter, a period at the end, and the comment on its own line ([Comment style](https://learn.microsoft.com/en-us/dotnet/csharp/fundamentals/coding-style/coding-conventions#comment-style)).

```csharp
// The driver counts only the visible columns.
// Thus, the code adds the border.
width += 1;

/// <summary>
/// Fetches the row for the key.
/// </summary>
/// <param name="key">The key of the row, not empty.</param>
/// <returns>The row, or <c>null</c> if the key is unknown.</returns>
/// <exception cref="IOException">The table is not reachable.</exception>
public Row? Fetch(string key) { ... }

/// <inheritdoc/>
public override string ToString() { ... }
```

### 4.2. Which form for which purpose

- Microsoft uses `//` for brief explanations and XML comments for "methods, classes, fields, and all public members". It avoids `/* */` for longer explanations. The given reason is translation of the docs: longer text goes into the article.
- These conventions are for Microsoft samples and docs. The page calls them "not an authoritative list" and says "modify them to suit your team's needs" ([coding conventions](https://learn.microsoft.com/en-us/dotnet/csharp/fundamentals/coding-style/coding-conventions)).

### 4.3. Parameters, return values, and errors

- Annex D says that no tag is mandatory. But when a `<param>` tag is there, the generator verifies "that all parameters are described" ([D.2](https://github.com/dotnet/csharpstandard/blob/standard-v7/standard/documentation-comments.md)). So the rule is all parameters or none.
- Microsoft calls the general tags, for example `<summary>`, "the minimum set for any API". `<param>`, `<returns>`, and `<exception>` are tags "used when documenting methods and properties" ([recommended tags](https://learn.microsoft.com/en-us/dotnet/csharp/language-reference/xmldoc/recommended-tags)). No Microsoft source that was read says when to omit `<param>`.
- Google C# lists the inputs, the outputs, and possible null values as things to mention, but says "do not be unnecessarily verbose or state the completely obvious". For class members: "if the type and name suffice, no comment is needed" ([Comments](https://google.github.io/styleguide/csharpguide.html)).

## 5. Rust

### 5.1. Syntax and correct lines

- Ordinary comments are `//` and `/* */`. Block comments nest. Exactly three slashes start a documentation comment, but `////` is an ordinary comment ([reference](https://doc.rust-lang.org/reference/comments.html)).
- `///` and `/** */` document the next item. `//!` and `/*! */` document the enclosing item, usually a module or crate. The compiler reads them as `doc` attributes.
- Style guide: prefer `//` to `/* */` and `///` to `/** */`. Put one space after the marker, and put documentation comments before attributes. Use `//!` only for modules and crates. Comments are usually complete sentences with a period. A comment line has a maximum of 80 characters ([Comments](https://doc.rust-lang.org/style-guide/#comments)).

````rust
//! Access to the rows of a table.

// The driver counts only the visible columns.
// Thus, the code adds the border.
let width = width + 1;

/// Returns the row for `key`, or `None` if the key is unknown.
///
/// # Errors
///
/// Returns an error if the table is not reachable.
///
/// # Examples
///
/// ```
/// let row = table.fetch("a")?;
/// ```
pub fn fetch(&self, key: &str) -> io::Result<Option<Row>> { ... }
````

### 5.2. Which form for which purpose

- "If an item is public then it should be documented" ([rustdoc book](https://doc.rust-lang.org/rustdoc/how-to-write-documentation.html)). Its structure is a short sentence, more details, and at least one code example.
- The API Guidelines ask for an example on each public item, "within reason" ([C-EXAMPLE](https://rust-lang.github.io/api-guidelines/documentation.html#c-example)).

### 5.3. Parameters, return values, and errors

- No Rust source that was read defines a tag or a heading for parameters or return values. The common headings of RFC 1574 are Examples, Panics, Errors, Safety, Aborts, and Undefined Behavior ([RFC 1574](https://github.com/rust-lang/rfcs/blob/main/text/1574-more-api-documentation-conventions.md)).
- The standard library guide wants the prose to explain "what each of its arguments are for". Its example is one sentence that names the parameter in backticks ([guide](https://std-dev-guide.rust-lang.org/development/how-to-write-documentation.html)).
- Types: "there is no benefit of explicitly writing it into the documentation", because the type system and the links in the signature give this information ([rustdoc book](https://doc.rust-lang.org/rustdoc/how-to-write-documentation.html)).
- Errors go into `# Errors`, panics into `# Panics`, and the duties of the caller of an unsafe function into `# Safety`. It is not necessary to document each possible panic, but "when in doubt, err on the side of documenting more panic cases" ([C-FAILURE](https://rust-lang.github.io/api-guidelines/documentation.html#c-failure)).

## 6. Linter defaults

| Tool | Missing documentation | Missing parameter, return, or error text | Form checks |
| - | - | - | - |
| Ruff 0.17.8 | The `D` rules are off, except `D419` (empty docstring) ([default rules](https://docs.astral.sh/ruff/default-rules/)). | `D417` is off. With `D` selected, `google` turns it on, and `pep257` and `numpy` turn it off. It checks only docstrings that already have an arguments section ([D417](https://docs.astral.sh/ruff/rules/undocumented-parameter/)). | `convention` is `google`, `numpy`, or `pep257`. The default is none ([FAQ](https://docs.astral.sh/ruff/faq/)). |
| pydocstyle | Deprecated and archived. Its README sends users to Ruff ([repository](https://github.com/PyCQA/pydocstyle)). | `D417` is in the `google` convention only. | Not applicable |
| Pylint | Not examined for defaults | Only the extension `docparams`, which a project loads ([extensions](https://pylint.readthedocs.io/en/stable/user_guide/checkers/extensions.html)). | `fixme` (W0511) reports TODO, FIXME, and XXX comments ([fixme](https://pylint.readthedocs.io/en/stable/user_guide/messages/warning/fixme.html)). |
| `javac` 25 | `-Xdoclint` is "disabled by default" ([manual](https://docs.oracle.com/en/java/javase/25/docs/specs/man/javac.html)). | Off | Off |
| `javadoc` 25 | `-Xdoclint` is on by default ([manual](https://docs.oracle.com/en/java/javase/25/docs/specs/man/javadoc.html)). "no comment" is a warning (observed). | Warnings: "no @param for b", "no @return" (observed) | A wrong name in `@param` is typically an error (manual, DocLint groups). |
| Checkstyle, [`sun_checks.xml`](https://github.com/checkstyle/checkstyle/blob/master/src/main/resources/sun_checks.xml) | `MissingJavadocMethod` with its default scope, `public` | `JavadocMethod` with its defaults reports missing `@param` and `@return` tags when Javadoc is there. `validateThrows` is off. | `TodoComment` reports each `TODO:`. |
| Checkstyle, [`google_checks.xml`](https://github.com/checkstyle/checkstyle/blob/master/src/main/resources/google_checks.xml) | Public and protected methods, as warnings | `allowMissingParamTags` and `allowMissingReturnTag` are `true`. | Tag order, summary, and the text `TODO:` in capital letters |
| C# compiler | [CS1591](https://learn.microsoft.com/en-us/dotnet/csharp/language-reference/compiler-messages/cs1591) for public members, only when the project makes the XML file | CS1573: a parameter has no tag "but other parameters do" ([Roslyn text](https://github.com/dotnet/roslyn/blob/main/src/Compilers/CSharp/Portable/CSharpResources.resx)). No `<param>` tag at all gives no CS1573. | CS1572 reports a tag for an unknown parameter. |
| StyleCop Analyzers (a separate package) | [SA1600](https://github.com/DotNetAnalyzers/StyleCopAnalyzers/blob/master/documentation/SA1600.md), on as a warning. Exposed and internal elements: yes. Private elements: no ([configuration](https://github.com/DotNetAnalyzers/StyleCopAnalyzers/blob/master/documentation/Configuration.md)). | [SA1611](https://github.com/DotNetAnalyzers/StyleCopAnalyzers/blob/master/documentation/SA1611.md) for parameters and [SA1615](https://github.com/DotNetAnalyzers/StyleCopAnalyzers/blob/master/documentation/SA1615.md) for return values, on as warnings when a comment is there | [SA1005](https://github.com/DotNetAnalyzers/StyleCopAnalyzers/blob/master/documentation/SA1005.md): one space after `//` |
| `rustc` and rustdoc | `missing_docs` is "allowed by default" ([rustdoc lints](https://doc.rust-lang.org/rustdoc/lints.html#missing_docs)). | No parameter lint found | `broken_intra_doc_links` warns by default. |
| Clippy ([source](https://github.com/rust-lang/rust-clippy/blob/main/clippy_lints/src/doc/mod.rs), [groups](https://github.com/rust-lang/rust-clippy/blob/main/README.md)) | Not applicable | `missing_safety_doc` warns by default. `missing_errors_doc` and `missing_panics_doc` are `pedantic`, which is off. | `empty_docs` warns by default. |

`rustfmt` does not change `/* */` to `//` and does not wrap comments by default. Its options for this work are unstable ([configuration](https://github.com/rust-lang/rustfmt/blob/main/Configurations.md#normalize_comments)).

## 7. TODO and FIXME comments

- PEP 8, PEP 257, numpydoc, the JavaDoc specification, Annex D, the Microsoft conventions, the Rust Style Guide, and the Rust API Guidelines do not mention TODO or FIXME.
- PEP 350 proposed a standard for such "codetags". Its status is Rejected ([PEP 350](https://peps.python.org/pep-0350/)).
- Google Python: `# TODO(example.com/12345): Investigate cpufreq optimizations.` The form `# TODO: link - text` is "discouraged for use in new code" ([3.12](https://google.github.io/styleguide/pyguide.html#312-todo-comments)).
- Google Java: `// TODO: example.com/12345678 - Remove this after ...` ([4.8.6.2](https://google.github.io/styleguide/javaguide.html#s4.8.6.2-todo-comments)). So the current Python and Java guides of Google give different forms.
- Both Google guides prefer a link to a bug, and say to avoid a person or a team as the context. They ask for a specific date or event for a "do this later" comment. Neither guide mentions FIXME.
- The Ruff rules for TODO are off by default. `TD002` asks for an author, which is contrary to the Google rule. `TD003` asks for a link. `TD001` rejects other tags, for example FIXME ([rules](https://docs.astral.sh/ruff/rules/#flake8-todos-td)).
- Visual Studio reads the tokens `HACK`, `TODO`, `UNDONE`, and `UnresolvedMergeConflict` in C#. `FIXME` is not in this list. Its example is `// TODO: Load state from previously suspended application` ([Task List](https://learn.microsoft.com/en-us/visualstudio/ide/using-the-task-list?view=visualstudio)).
- The Rust compiler project uses `// TODO` only for work before the merge. Its `tidy` check rejects TODO. A note that stays in the code uses `// FIXME` ([rustc guide](https://rustc-dev-guide.rust-lang.org/conventions.html), [`tidy`](https://github.com/rust-lang/rust/blob/main/src/tools/tidy/src/style.rs)). This rule is for that project, not for all Rust code.

## 8. Language style and project style

- PEP 8: "In the event of any conflicts, such project-specific guides take precedence for that project." It also says that consistency in a project is more important than consistency with PEP 8, and that consistency in one module or function is the most important ([PEP 8](https://peps.python.org/pep-0008/#introduction)).
- PEP 8 accepts old code that breaks a rule when "there is no other reason to be modifying that code".
- Google Python: "local style is also important", but consistency is not a reason to keep an old style without a look at the new style ([4](https://google.github.io/styleguide/pyguide.html#4-parting-words)).
- Google Java: match the Javadoc style that the file already uses.
- JEP 467 gives as a non-goal the "automated conversion of existing documentation comments to Markdown syntax".
- Microsoft permits a team to change its conventions. The Rust Style Guide "recommends" the default style.
- Python has more than one docstring style, so "the language standard" does not select one. PEP 257 sets the structure, and Google and NumPy set the sections. Ruff reads the choice of a project from `lint.pydocstyle.convention`.

## 9. Status of each standard

| Standard | Status |
| - | - |
| PEP 8 (Process), PEP 257 (Informational) | Active. PEP 1 uses this status for a PEP that is "never meant to be completed". |
| Google and numpydoc guides | Maintained by their projects. They have no formal status outside these projects. |
| JLS SE 25, JavaDoc specification for JDK 25 | Published with JDK 25 |
| JEP 467 | Closed / Delivered, release 23 |
| Sun Code Conventions | "Archive Purposes Only", last revision on April 20, 1999 |
| Oracle "How to Write Doc Comments" | The live URL now goes to the Oracle downloads page. The archive copy is from 2024-12-31. |
| ECMA-334 | 7th edition, December 2023. Annex D is informative, not normative. |
| Rust Style Guide | Defines the default style. Its comment rules are "recommendations only". |
| RFC 505, RFC 1574 | Merged. RFC 1574 amends RFC 505 and holds the combined text. |
| Rust API Guidelines | "These are only guidelines", with some parts "still in development". The last commit is from July 2025. |
| PEP 350 | Rejected |

## 10. Not verified

- The Oracle guide "How to Write Doc Comments" was read only as an archive copy.
- The rules of StyleCop, Ruff, Checkstyle, Clippy, and the C# compiler come from their docs and source. No run of these tools tested them.
- Pylint's default for `missing-function-docstring` was not examined.
- The absence of a parameter section in Rust is an absence in the sources above. How frequently Rust projects use an `# Arguments` heading was not measured.
- No Microsoft source for a TODO text form, or for the omission of `<param>`, was found. Such a source can exist.
- FIXME: no source gives a text form for Python, Java, or C#. How frequently projects use it was not measured.
