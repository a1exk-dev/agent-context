# Research: which comment standards PHP, JavaScript, TypeScript, and Go have

Question (issue #533, map #532): Which comment forms and documentation standards do PHP, JavaScript, TypeScript, and Go have? For each language, find the comment syntax, the recommended form for each purpose, and the format for parameters, return values, and errors. Also find if parameter comments are good practice, what popular linters require by default, the form of TODO and FIXME comments, and the status of each standard.

Use: the spec of the `code-comments` Skill (#532). This file reports facts. It makes no design decision for the Skill.

I read all sources on 2026-12-27. Each claim has its source URL. "Key words" are the words of the source, for example MUST or RECOMMENDED. Text marked "Inference" is my conclusion from the sources, not a statement of a source.

## Summary

- **No language has an official rule that each parameter must have a comment.** Google TypeScript, Google Go, Symfony, and PHP-CS-Fixer (`@Symfony` set) say to leave out, or remove, a parameter comment that adds no information. JavaScript is the exception for types: JSDoc `@param {type}` is where plain JavaScript writes the type.
- **Go has no parameter tag.** A Go doc comment names the parameters in normal sentences.
- **A PHP docblock opens with `/**`, not `/***`.** PSR-5 and the PHP manual require `/**` and then whitespace. JSDoc ignores a comment that opens with `/***`.
- **PSR-5 (PHPDoc) and PSR-19 (PHPDoc tags) are both "Draft".** PSR-12 is "Accepted", but PER Coding Style (now 3.1) "extends, expands and replaces" it. PSR-12 and PER set no format for normal comments or docblocks.
- **TSDoc and JSDoc disagree on types.** JSDoc puts the type in `{braces}`. The TSDoc parser reports a problem for `{type}` in `@param`, and Google TypeScript forbids it.
- **Linter defaults disagree.** PHP_CodeSniffer 4 and golangci-lint require no comments by default. PHP_CodeSniffer 3, `eslint-plugin-jsdoc` (recommended), and `revive` do require them.

## 1. Comparison

| Item | PHP | JavaScript | TypeScript | Go |
| - | - | - | - | - |
| Single-line comment | `//` or `#` | `//` | `//` | `//` |
| Block comment | `/* ... */` | `/* ... */` | `/* ... */` | `/* ... */` |
| Documentation comment | `/** ... */` | `/** ... */` (JSDoc) | `/** ... */` (TSDoc or JSDoc) | `//` lines directly above the declaration |
| Form for a multi-line normal comment | No official rule. WordPress: `/*` with `*` lines | Google: `/* */` with `*` lines, or `//` lines | Google: only `//` lines | `//` lines are the norm |
| Parameter | `@param Type $name Description` | `@param {Type} name - Description` | `@param name - Description` (TSDoc) | Prose, no tag |
| Return value | `@return Type Description` | `@returns {Type} Description` | `@returns Description` | Prose |
| Error | `@throws Type Description` | `@throws {Type} Description` | `@throws {@link Type}`, then a description | Prose that names the error value or type |
| Type in the comment | Necessary only when the native type is insufficient | Yes, the comment is the place for the type | No | No |
| Official text on leaving out parameters | PSR-19 permits it when the signature gives "all useful info" | Google: descriptions can go, types cannot | Google: `@param` only when it adds information | Google: "Not every parameter must be enumerated" |
| Main standard and status | PSR-5 and PSR-19: Draft | JSDoc: a tool, no formal specification | TSDoc: "a proposal" | Go Doc Comments: official and current |

## 2. PHP

### 2.1. Syntax

- PHP has `//`, `#`, and `/* ... */` comments. A block comment ends at the first `*/`, so block comments do not nest ([PHP manual, Comments](https://www.php.net/manual/en/language.basic-syntax.comments.php)).
- A doc comment starts with `/**`, "followed by whitespace" ([PHP manual, `getDocComment`](https://www.php.net/manual/en/reflectionclass.getdoccomment.php)).
- PSR-5: a DocComment MUST start with `/**` and a whitespace character, and MUST end with `*/`. In a multi-line DocComment, each line MUST start with `*`. The `*` SHOULD align with the first asterisk of the opening ([PSR-5, section 3](https://github.com/php-fig/fig-standards/blob/master/proposed/phpdoc.md#3-definitions)).
- Inference: `/***` is not a doc comment opening, because a third asterisk is not whitespace.

```php
// A single-line comment.

/*
 * A normal comment that needs
 * more than one line.
 */

/**
 * Finds the open orders of a customer.
 *
 * @param list<string> $states Order states to include. An empty list means all states.
 *
 * @return list<Order> Newest order first.
 *
 * @throws CustomerNotFound When the customer does not exist.
 */
public function findOrders(int $customerId, array $states = []): array
```

This example leaves out `$customerId`, because the signature gives its type and meaning.

### 2.2. Which form for which purpose

- PSR-5 uses docblocks for "Structural Elements", for example classes, functions, properties, and constants. It is RECOMMENDED to put a docblock before each element. Its example says "there should be no docblock here" for a statement in a method body ([PSR-5, section 3](https://github.com/php-fig/fig-standards/blob/master/proposed/phpdoc.md#3-definitions)).
- A docblock has a summary, an optional description, and tags, in that sequence. The summary is RECOMMENDED to be one or two lines ([PSR-5, section 5](https://github.com/php-fig/fig-standards/blob/master/proposed/phpdoc.md#5-the-phpdoc-format)).
- PSR-12 and PER give no format for comments. PER has only 3 related rules: a comment for an intentional `case` fall-through, no comment after a closing brace, and a docblock before attributes with no blank line ([PER, `spec.md`](https://github.com/php-fig/per-coding-style/blob/3.1.0/spec.md)).
- The meta document of PSR-5 says that PSR-5 is "not a coding standard". It gives no recommendation on "how and when" to use its concepts ([PSR-5 meta, section 3.2](https://github.com/php-fig/fig-standards/blob/master/proposed/phpdoc-meta.md)).
- WordPress uses `//` for one line and `/* ... */` with `*` lines for more lines. It says that these comments must not open with `/**` ([WordPress PHP documentation standards, section 5](https://developer.wordpress.org/coding-standards/inline-documentation-standards/php/#5-inline-comments)).

### 2.3. Parameters, return values, and errors

- `@param`: PSR-19 recommends the tag "with every function and method". It also permits omission when "all useful info" is "already being visible in the code signature itself". When the tag is there, it MUST have a type. The description is "OPTIONAL yet RECOMMENDED" ([PSR-19, `@param`](https://github.com/php-fig/fig-standards/blob/master/proposed/phpdoc-tags.md#510-param)).
- phpDocumentor differs. "At a minimum", it recommends `@param` for each argument whose signature has no type. The type in the tag is optional ([phpDocumentor, `@param`](https://docs.phpdoc.org/guide/references/phpdoc/tags/param.html)).
- `@return`: PSR-19 recommends it "where PHP native types are insufficient" ([PSR-19, `@return`](https://github.com/php-fig/fig-standards/blob/master/proposed/phpdoc-tags.md#512-return)). phpDocumentor recommends it for each function, with exceptions for constructors and functions that return nothing ([phpDocumentor, `@return`](https://docs.phpdoc.org/guide/references/phpdoc/tags/return.html)).
- `@throws`: the tag MAY be used. A description of the reason is RECOMMENDED, and one tag for each occurrence of an exception is RECOMMENDED ([PSR-19, `@throws`](https://github.com/php-fig/fig-standards/blob/master/proposed/phpdoc-tags.md#515-throws)).
- Symfony adds docblocks "only when they add relevant information that does not duplicate the name, native type declaration or context". It leaves out `@return` when the method returns nothing ([Symfony coding standards](https://symfony.com/doc/current/contributing/code/standards.html#documentation)).
- WordPress lists functions and class methods, classes, and class members in "what should be documented" ([WordPress](https://developer.wordpress.org/coding-standards/inline-documentation-standards/php/#what-should-be-documented)).

### 2.4. Linter defaults

| Tool | Default | Effect on comments |
| - | - | - |
| PHP_CodeSniffer 4.x | `PSR12`, when the project has no ruleset file ([`Config.php`](https://github.com/PHPCSStandards/PHP_CodeSniffer/blob/4.x/src/Config.php)) | The [`PSR12` ruleset](https://github.com/PHPCSStandards/PHP_CodeSniffer/blob/4.x/src/Standards/PSR12/ruleset.xml) requires no docblock. |
| PHP_CodeSniffer 3.x | `PEAR` ([`Config.php`, `3.x`](https://github.com/PHPCSStandards/PHP_CodeSniffer/blob/3.x/src/Config.php)) | [PEAR `FunctionCommentSniff`](https://github.com/PHPCSStandards/PHP_CodeSniffer/blob/4.x/src/Standards/PEAR/Sniffs/Commenting/FunctionCommentSniff.php) (read on the 4.x branch) reports an error for a missing docblock, `@param`, or parameter description, and for a missing `@return` except in special methods. It checks private methods too. |
| PHP-CS-Fixer 3.x | `@PSR12`. The future version 4 uses `@PER-CS` ([`Config.php`](https://github.com/PHP-CS-Fixer/PHP-CS-Fixer/blob/master/src/Config.php)) | Requires no docblock. |
| PHP-CS-Fixer `@Symfony` (not the default) | `no_superfluous_phpdoc_tags` ([rule](https://github.com/PHP-CS-Fixer/PHP-CS-Fixer/blob/master/doc/rules/phpdoc/no_superfluous_phpdoc_tags.rst)) | Removes `@param`, `@return`, and `@var` tags "that don't provide any useful information". |
| PHP-CS-Fixer `@PhpCsFixer` (not the default) | The same rule, plus `phpdoc_add_missing_param_annotation` ([set](https://github.com/PHP-CS-Fixer/PHP-CS-Fixer/blob/master/src/RuleSet/Sets/PhpCsFixerSet.php)) | One rule adds missing `@param` tags, and the other rule removes those with no information. |

### 2.5. TODO and FIXME

- The documentation tag is `@todo`. It MUST have a description, which can be only an issue number ([PSR-19, `@todo`](https://github.com/php-fig/fig-standards/blob/master/proposed/phpdoc-tags.md#516-todo)).
- For a comment in the code, phpDocumentor points to "TODO markers" ([phpDocumentor, `@todo`](https://docs.phpdoc.org/guide/references/phpdoc/tags/todo.html)). Its configuration example has the markers `TODO` and `FIXME` ([configuration](https://docs.phpdoc.org/guide/references/configuration.html)).
- PHP_CodeSniffer has a [`Todo` sniff](https://github.com/PHPCSStandards/PHP_CodeSniffer/blob/4.x/src/Standards/Generic/Sniffs/Commenting/TodoSniff.php) that gives a warning, and a [`Fixme` sniff](https://github.com/PHPCSStandards/PHP_CodeSniffer/blob/4.x/src/Standards/Generic/Sniffs/Commenting/FixmeSniff.php) that gives an error. The PSR12 ruleset uses neither sniff.
- I found no official PHP format for the text after `TODO`.

## 3. JavaScript

### 3.1. Syntax

- ECMAScript has only `//` and `/* ... */` comments. Block comments do not nest ([ECMA-262, Comments](https://tc39.es/ecma262/multipage/ecmascript-language-lexical-grammar.html#sec-comments)). A `/** ... */` comment has no special meaning in that section.
- JSDoc reads only comments that start with `/**`. It ignores "Comments beginning with `/*`, `/***`, or more than 3 stars". The comment goes immediately before the code ([JSDoc, Getting started](https://jsdoc.app/about-getting-started)).

```js
// A single-line comment.

/*
 * A normal comment that needs
 * more than one line.
 */

/**
 * Finds the open orders of a customer.
 *
 * @param {number} customerId - ID from the billing system, not from the shop.
 * @param {string[]} [states] - Order states to include. Default: all states.
 * @returns {Promise<Order[]>} Newest order first.
 * @throws {CustomerNotFoundError} When the customer does not exist.
 */
async function findOrders(customerId, states) {}
```

### 3.2. Which form for which purpose

- ECMAScript recommends no form. The Google JavaScript guide is a company guide, not a language standard. It says that it is "no longer being updated", and it recommends TypeScript ([Google JavaScript guide](https://google.github.io/styleguide/jsguide.html)).
- Google: do not use `/** ... */` for implementation comments. A multi-line implementation comment is `//` lines, or `/* ... */` with aligned `*` lines ([section 4.8.1](https://google.github.io/styleguide/jsguide.html#formatting-block-comment-style)).
- Google also has a different "parameter name" comment at the call: `someFunction(obviousParam, /* shouldRender= */ true)`. Use it when the value and the method name do not give the meaning ([section 4.8.2](https://google.github.io/styleguide/jsguide.html#formatting-param-name-comments)).

### 3.3. Parameters, return values, and errors

- `@param` requires the name. The type and the description are optional. A hyphen before the description is optional ([JSDoc, `@param`](https://jsdoc.app/tags-param)).
- [`@returns`](https://jsdoc.app/tags-returns) and [`@throws`](https://jsdoc.app/tags-throws) have an optional `{type}` and an optional description.
- The JSDoc pages that I read do not say when to leave out a tag.
- Google: in methods and named functions, parameter and return types "must be documented". The descriptions, "but not types", can go when they are obvious ([section 7.8](https://google.github.io/styleguide/jsguide.html#jsdoc-method-and-function-comments)).
- The TypeScript compiler reads `@param`, `@returns`, and `@type` as type information in JavaScript files ([TypeScript, JSDoc reference](https://www.typescriptlang.org/docs/handbook/jsdoc-supported-types.html)).

### 3.4. Linter defaults

- `@eslint/js` recommended has no rule that requires comments ([source](https://github.com/eslint/eslint/blob/main/packages/js/src/configs/eslint-recommended.js)). ESLint 9 removed `valid-jsdoc` and points to `eslint-plugin-jsdoc` ([ESLint](https://eslint.org/docs/latest/rules/valid-jsdoc)).
- `eslint-plugin-jsdoc` `recommended` gives warnings. It turns on `require-jsdoc`, `require-param`, `require-param-description`, `require-param-type`, `require-returns`, and `require-returns-description`. `require-throws` is off ([`src/index.js`](https://github.com/gajus/eslint-plugin-jsdoc/blob/main/src/index.js)).
- By default, `require-jsdoc` checks only function declarations, exported or not. It does not check arrow functions, classes, or methods ([rule](https://github.com/gajus/eslint-plugin-jsdoc/blob/main/docs/rules/require-jsdoc.md)).

### 3.5. TODO and FIXME

- JSDoc has a `@todo` tag with free text ([JSDoc, `@todo`](https://jsdoc.app/tags-todo)).
- The ESLint rule `no-warning-comments` finds `todo`, `fixme`, and `xxx`. Its examples are `// TODO: do something` and `// FIXME: this is not a good idea` ([rule](https://eslint.org/docs/latest/rules/no-warning-comments)). The recommended configuration does not use this rule.
- The Google guide mentions "a TODO comment", but gives no format for it.

## 4. TypeScript

### 4.1. Syntax and purpose

- TypeScript uses the JavaScript comment forms. I found no official comment style from the TypeScript team.
- TSDoc is "a proposal to standardize the doc comments used in TypeScript code" ([TSDoc](https://tsdoc.org/)).
- Google TypeScript: use `/** JSDoc */` for "comments a user of the code should read". Use `//` for implementation comments. A multi-line implementation comment "must use multiple single-line comments", not `/* */` ([Comments](https://google.github.io/styleguide/tsguide.html#jsdoc-vs-comments)). This rule differs from Google JavaScript.

```ts
// A normal comment that needs
// more than one line.

/**
 * Finds the open orders of a customer.
 *
 * @param customerId - ID from the billing system, not from the shop.
 * @returns Newest order first.
 *
 * @throws {@link CustomerNotFoundError}
 * Thrown when the customer does not exist.
 */
async function findOrders(customerId: number, states: OrderState[] = []): Promise<Order[]> {}
```

### 4.2. Types in documentation comments

- TSDoc: the `@param` block "should not include a JSDoc-style `{type}`" or a name in `[ ]` ([`TSDocMessageId.ts`](https://github.com/microsoft/tsdoc/blob/main/tsdoc/src/parser/TSDocMessageId.ts)). TSDoc says that type annotations are "not a primary concern for a strongly-typed language such as TypeScript" ([TSDoc](https://tsdoc.org/)).
- TypeScript handbook: "Only documentation tags are supported in TypeScript files. The rest of the tags are only supported in JavaScript files." ([JSDoc reference](https://www.typescriptlang.org/docs/handbook/jsdoc-supported-types.html))
- Google: types in JSDoc are "redundant in TypeScript source code". Do not write them in `@param` or `@return` ([JSDoc type annotations](https://google.github.io/styleguide/tsguide.html#jsdoc-type-annotations)).

### 4.3. Parameters, return values, and errors

- TSDoc `@param` has the name, a hyphen, and a description ([`@param`](https://tsdoc.org/pages/tags/param/)). [`@returns`](https://tsdoc.org/pages/tags/returns/) has only a description. These pages do not say when to leave out a tag.
- TSDoc uses one `@throws` block for each exception type. The first line has only the name of the exception. This form is "suggested, but not required" ([`@throws`](https://tsdoc.org/pages/tags/throws/)).
- Google: `@param` and `@return` lines "are only required when they add information". Avoid comments that "just restate the parameter name and type". Google examples use no hyphen, and write `@return`, not `@returns` ([Comments that add information](https://google.github.io/styleguide/tsguide.html#redundant-comments)).
- Google: document all top-level exports of a module, and each other property or method whose purpose is not immediately obvious ([Document exports](https://google.github.io/styleguide/tsguide.html#document-all-top-level-exports-of-modules)).

### 4.4. Linter defaults

- `eslint-plugin-jsdoc` `recommended-typescript` keeps `require-jsdoc`, `require-param`, and `require-param-description`. It turns off `require-param-type` and `require-returns-type`, and it turns on `no-types` ([`src/index.js`](https://github.com/gajus/eslint-plugin-jsdoc/blob/main/src/index.js)).
- `eslint-plugin-tsdoc` has one rule, `tsdoc/syntax`. It examines the syntax and does not require comments ([README](https://github.com/microsoft/tsdoc/blob/main/eslint-plugin/README.md)).

### 4.5. TODO and FIXME

TSDoc has no `@todo` in its [tag list](https://tsdoc.org/pages/tags/param/), and the Google TypeScript guide gives no TODO format. Inference: the ESLint rule from section 3.5 also works for TypeScript, because it reads only comments.

## 5. Go

### 5.1. Syntax and purpose

- Go has line comments (`//`) and general comments (`/* ... */`) ([Go specification](https://go.dev/ref/spec#Comments)).
- "Line comments are the norm". Block comments appear mostly as package comments, in an expression, or to disable code ([Effective Go](https://go.dev/doc/effective_go#commentary)).
- A doc comment has no special opening. It is the comment immediately before a top-level `package`, `const`, `func`, `type`, or `var`, with no blank line between them ([Go Doc Comments](https://go.dev/doc/comment)).
- "Every exported (capitalized) name should have a doc comment." The comment uses complete sentences and starts with the name of the symbol ([Go Doc Comments](https://go.dev/doc/comment)).
- A doc comment does not explain internal details, for example the algorithm. Those go into comments in the function body ([Funcs](https://go.dev/doc/comment#func)).
- `gofmt` changes doc comments to a standard format ([Syntax](https://go.dev/doc/comment#syntax)).

```go
// FindOrders returns the open orders of a customer, newest first.
// If states is empty, FindOrders includes all states.
//
// If the customer does not exist, FindOrders returns [ErrCustomerNotFound].
func FindOrders(customerID int, states []State) ([]Order, error) {
	// The billing system sorts oldest first,
	// so reverse the result here.
}
```

### 5.2. Parameters, return values, and errors

- There is no tag. The comment refers to named parameters and results "directly", "without any special syntax like backquotes" ([Funcs](https://go.dev/doc/comment#func)).
- The comment says what the function returns, or what it does when it has side effects. For a boolean result, the usual words are "reports whether" ([Funcs](https://go.dev/doc/comment#func)).
- Google Go: "Not every parameter must be enumerated in the documentation." Document the "error-prone or non-obvious" parameters, and say why they are interesting ([Parameters and configuration](https://google.github.io/styleguide/go/best-practices#documentation-conventions-params)).
- Google Go: document significant error values and error types that the function returns. Do not repeat implied behavior, for example that a cancelled context stops the function ([Errors](https://google.github.io/styleguide/go/best-practices#documentation-conventions-errors), [Contexts](https://google.github.io/styleguide/go/best-practices#documentation-conventions-contexts)).

### 5.3. Linter defaults

No Go linter in this table requires a comment for each parameter.

| Tool | Default |
| - | - |
| `golint` | Deprecated and frozen ([README](https://github.com/golang/lint)). |
| Staticcheck | The comment checks ST1000, ST1020, ST1021, and ST1022 are off ([options](https://staticcheck.dev/docs/configuration/options/#checks)). |
| golangci-lint | The standard group is `errcheck`, `govet`, `ineffassign`, `staticcheck`, and `unused` ([source](https://github.com/golangci/golangci-lint/blob/main/pkg/lint/lintersdb/builder_linter.go)). Its Staticcheck default also turns off the 4 comment checks ([reference](https://github.com/golangci/golangci-lint/blob/main/.golangci.reference.yml)). |
| `revive` | The rules `exported` and `package-comments` are on, as warnings ([`defaults.toml`](https://github.com/mgechev/revive/blob/master/defaults.toml)). |
| `godoclint` | Checks the form of existing doc comments. `require-doc` is off ([README](https://github.com/godoc-lint/godoc-lint)). |

### 5.4. TODO and FIXME

- Go has an official form for notes: `MARKER(uid): body`. The marker has 2 or more uppercase letters. The uid is "usually a username", and the `:` is optional. An example is `// TODO(user1): refactor to use standard library context` ([Notes](https://go.dev/doc/comment#notes)).
- The parser collects a note only when it has a uid in parentheses ([`go/doc/reader.go`](https://github.com/golang/go/blob/master/src/go/doc/reader.go)). The standard library also has `// TODO:` with no uid ([`net/http/server.go`](https://github.com/golang/go/blob/master/src/net/http/server.go)).
- The linter `godox` reports `TODO`, `BUG`, and `FIXME`. It is not in the standard group of golangci-lint ([reference](https://github.com/golangci/golangci-lint/blob/main/.golangci.reference.yml)).

## 6. Status of each standard

| Standard | Status on 2026-12-27 | Source |
| - | - | - |
| PSR-5, PHPDoc Standard | Draft. Last change of the file: March 2024. | [PSR index](https://www.php-fig.org/psr/), [history](https://github.com/php-fig/fig-standards/commits/master/proposed/phpdoc.md) |
| PSR-19, PHPDoc tags | Draft. Last change of the file: July 2024. | [PSR index](https://www.php-fig.org/psr/), [history](https://github.com/php-fig/fig-standards/commits/master/proposed/phpdoc-tags.md) |
| PSR-12 | Accepted. PER "extends, expands and replaces" it. | [PSR index](https://www.php-fig.org/psr/), [PER](https://www.php-fig.org/per/coding-style/) |
| PER Coding Style | Current version: 3.1. | [PER](https://www.php-fig.org/per/coding-style/) |
| phpDocumentor | Maintained. Version 3.10.0 is from May 2026. | [Release](https://github.com/phpDocumentor/phpDocumentor/releases) |
| JSDoc | Maintained tool. Version 4.0.4 is from October 2024, and the repository has commits from December 2026. TSDoc says that the JSDoc grammar "is not rigorously specified". | [Releases](https://github.com/jsdoc/jsdoc/releases), [TSDoc](https://tsdoc.org/) |
| TSDoc | "A proposal". The parser is at version 0.17.1. | [TSDoc](https://tsdoc.org/), [npm](https://www.npmjs.com/package/@microsoft/tsdoc) |
| Google JavaScript guide | No longer updated. | [Guide](https://google.github.io/styleguide/jsguide.html) |
| Google TypeScript and Go guides | Published company guides, not language standards. | [TypeScript](https://google.github.io/styleguide/tsguide.html), [Go](https://google.github.io/styleguide/go/) |
| Go Doc Comments | Official document of the Go project. | [Go Doc Comments](https://go.dev/doc/comment) |

## 7. Facts for the map

### 7.1. When parameter comments are good practice

- PHP: useful when native types are insufficient, for example for the items of an array, or when the description adds a fact. The sources do not agree on a tag for each parameter: PSR-19 recommends it, but Symfony does not.
- JavaScript: useful for types, because the language has no type syntax.
- TypeScript: useful for a fact that the name and the type do not give. Never write the type.
- Go: no parameter section. Write a sentence about a parameter only when it is not obvious.

### 7.2. Language style and project style

- Only Go has one official style that its formatter also applies.
- PHP has a shared syntax (PHPDoc), but its standards are drafts, and frameworks disagree on when to write a docblock. Symfony and WordPress are examples.
- TypeScript has 2 styles that differ in small details: TSDoc writes `@param x - text` and `@returns`, and Google writes `@param x text` and `@return`.
- The configuration of a linter can show the project style, for example `phpcs.xml`, the PHP-CS-Fixer rule set, or the `eslint-plugin-jsdoc` configuration.

## 8. Not verified

- I did not run the linters. Their defaults come from their source code and their documentation.
- I did not find a source that gives the default markers of phpDocumentor when the configuration has none.
- I did not examine the usage of these styles in public projects. "Usual form" in this file means the form in official documents and tools.
- I did not find an official difference in meaning between TODO and FIXME for these 4 languages.
