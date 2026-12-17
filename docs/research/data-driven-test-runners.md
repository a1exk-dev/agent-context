# Research: data-driven tests in Vitest, Jest, PHPUnit, Go, JUnit, and pytest

<!-- cspell:ignore parametrize parametrized parametrization metafunc Metafunc argvalues argnames pytestmark timedistance idfn Skipf Goexit testflag TestDox -->

Question (issue #492): For Vitest, Jest, PHPUnit, Go `testing`, JUnit, and pytest, what does each runner offer for data-driven tests? For each runner, the question asks for:

- The feature and its syntax: one test body, one row for each input set.
- Named rows, and how the name shows in the test output.
- A reusable row source: one data provider for 2 or more tests, and a provider that yields rows (a generator).
- Type checks of the rows against the test body.
- How to skip or select one row.

Use: the reference file of each runner in the `unit-testing` Skill (map #491).

Sources, read on 2026-12-17. Each source is the official documentation of the current major version. Where the docs do not answer, this file reads the source code of the runner at the given commit and says so.

| Runner | Current version | Main sources |
| - | - | - |
| Vitest | 5.1.2 (npm `latest`) | [vitest.dev/api/test](https://vitest.dev/api/test), [vitest.dev/api/describe](https://vitest.dev/api/describe), [vitest.dev/guide/cli](https://vitest.dev/guide/cli), [test context guide](https://vitest.dev/guide/test-context), source `packages/vitest/src/runtime/runner/types.ts` at `main` commit `5859d37` |
| Jest | 30.5.2 (npm `latest`, docs 30.5) | [jestjs.io/docs/api](https://jestjs.io/docs/api), [jestjs.io/docs/cli](https://jestjs.io/docs/cli), source `packages/jest-each/src/validation.ts` at `main` commit `a47fa64` |
| PHPUnit | 13.5.4 (Packagist, docs 13.5) | [Writing tests](https://docs.phpunit.de/en/13.5/writing-tests-for-phpunit.html), [Attributes](https://docs.phpunit.de/en/13.5/attributes.html), [Command-line test runner](https://docs.phpunit.de/en/13.5/textui.html), source `src/Framework/TestCase.php` at branch `13.5` |
| Go `testing` | go1.27.5 | [pkg.go.dev/testing](https://pkg.go.dev/testing), [go help testflag](https://pkg.go.dev/cmd/go#hdr-Testing_flags), [TableDrivenTests wiki](https://go.dev/wiki/TableDrivenTests), source `src/testing/match.go` at `master` |
| JUnit | 6.1.3 (Jupiter) | [Parameterized classes and tests](https://docs.junit.org/current/writing-tests/parameterized-classes-and-tests.html), [Assumptions](https://docs.junit.org/current/writing-tests/assumptions.html), [Console launcher](https://docs.junit.org/current/running-tests/console-launcher.html), source `junit-jupiter-params` at `main` commit `b6b046c` |
| pytest | 9.2.0 (PyPI), docs "stable" 9.x | [How to parametrize](https://docs.pytest.org/en/stable/how-to/parametrize.html), [Parametrizing tests examples](https://docs.pytest.org/en/stable/example/parametrize.html), [API reference](https://docs.pytest.org/en/stable/reference/reference.html), [Deprecations](https://docs.pytest.org/en/stable/deprecations.html), [Skipping](https://docs.pytest.org/en/stable/how-to/skipping.html), [Usage](https://docs.pytest.org/en/stable/how-to/usage.html) |

The issue names JUnit 5. The current major version is JUnit 6: the user guide says "JUnit 6.1.3 = JUnit Platform + JUnit Jupiter + JUnit Vintage" ([user guide](https://docs.junit.org/current/user-guide/)). This file describes JUnit 6. The `@ParameterizedTest` API is the same family as in JUnit 5. One change that the docs name: "As of JUnit Jupiter 6.0, text-based arguments in display names for parameterized tests are quoted by default."

## Summary

| | Vitest | Jest | PHPUnit | Go | JUnit | pytest |
| - | - | - | - | - | - | - |
| Feature | `test.each`, `test.for` | `test.each` | Data provider | Table-driven test with `t.Run` | `@ParameterizedTest` | `@pytest.mark.parametrize` |
| Row name | Title template (`%s`, `$a`) | Title template (`%s`, `$a`) | String key of the data set | First argument of `t.Run` | `name` pattern, `argumentSet(name, ...)` | `ids=`, `pytest.param(..., id=)` |
| Default name | The template with values | The template with values | `#0`, `#1`, ... | You give it | `[1] a = "x"` | `a0-b0-expected0` or values |
| Shared source for 2+ tests | A table variable | A table variable | `#[DataProvider]` names a method, `#[DataProviderExternal]` | A table variable or function | `@MethodSource`, `@FieldSource`, `@ArgumentsSource` | A list variable, or the mark on a class or module |
| Generator rows | No (array or template only) | No (array or template only) | Yes (`iterable`, so a `Generator`) | Yes, with `iter.Seq` and `for range` | Yes (`Stream`, `Iterator`, `Iterable`) | Deprecated since 9.1, use a list |
| Type check of rows | TypeScript, inferred from array rows | TypeScript, inferred from array rows | At call time, strict (`TypeError`) | At compile time (struct fields) | At run time (conversion) | No |
| Skip one row | `skip()` in the context of `test.for` | Not offered | Not offered (filter instead) | `t.Skip` in the subtest | `assumeTrue` in the body | `pytest.param(..., marks=pytest.mark.skip)` |
| Select one row | `-t <regex>` | `-t <regex>` | `--filter 'testAdd@name'` or `#2` | `-run 'TestX/name'` | `--select-iteration ...[n]` | Node ID `test_x[id]`, or `-k` |

The main result: all 6 runners have one body for many rows. They differ most in 3 points:

1. Only PHPUnit, JUnit, and Go accept a lazy row source. pytest now deprecates generators, and Vitest and Jest accept only arrays and template literals.
2. Only Go checks rows at compile time for each field. Vitest and Jest check rows with TypeScript only when the rows are array or object literals, not template literals. PHPUnit and JUnit check rows when the test runs. pytest does not check row types.
3. Only pytest marks one row as skipped in the row itself. In Vitest, Go, and JUnit, the test body skips the row. Jest and PHPUnit have no skip for one row.

## 1. Vitest 5

### Syntax

`test.each` spreads each array row into the parameters of the body ([vitest.dev/api/test](https://vitest.dev/api/test), "test.each"):

```ts
test.each([
  [1, 1, 2],
  [1, 2, 3],
])('add(%i, %i) -> %i', (a, b, expected) => {
  expect(a + b).toBe(expected)
})
```

- Rows can also be objects (`{ a: 1, b: 1, expected: 2 }`) or a template literal with a header row `a | b | expected` and rows `${1} | ${1} | ${2}` (same section).
- `test.for` does not spread array rows. The body gets the row as one argument and the `TestContext` as the second argument: "`each` spreads arrays", "`for` doesn't spread arrays" ([vitest.dev/api/test](https://vitest.dev/api/test), "test.for"). The page says that `test.each` "is provided for Jest compatibility" and that `test.for` integrates the `TestContext`.
- `describe.each` and `describe.for` do the same for a suite ([vitest.dev/api/describe](https://vitest.dev/api/describe)).

### Named rows

- The title is a template. The placeholders are `%s`, `%d`, `%i`, `%f`, `%j`, `%o`, `%#` (0-based index), `%$` (1-based index), and `%%`. `$a`, `$a.val`, and `$0` read object properties and array elements ([vitest.dev/api/test](https://vitest.dev/api/test), "test.each").
- The output shows one line for each row with the values in the title, for example `✓ add(1, 1) -> 2` (same section).

### Reusable row sources

- The docs show only inline tables. A table is a plain value, so 2 tests can share one table variable. This is a property of JavaScript, not a documented feature.
- The type of the table is `ReadonlyArray<T>` for `each` and `for`. A generator or other iterable is not in the type (`packages/vitest/src/runtime/runner/types.ts`, `TestEachFunction` and `TestForFunction`, commit `5859d37`). The docs do not mention generators.

### Type checks

- For array and object rows, `TestEachFunction` infers the parameter types of the body from the row type `T`. For a template literal, the body gets `any[]` (`TestEachFunction`, overload `(...args: [TemplateStringsArray, ...any]): EachFunctionReturn<any[]>`). `test.for` also types a template-literal row as `any` (`TestForFunction`).
- The docs give no typing guide. The describe page only says that `describe.for` "simplifies argument types" ([vitest.dev/api/describe](https://vitest.dev/api/describe)).

### Skip or select one row

- `test.skip.each`, `test.only.each`, `test.concurrent.each`, and the same chains with `for` exist in the types. `ChainableTestAPI` chains `concurrent`, `only`, `skip`, `todo`, and `fails` with `each` and `for` (`types.ts`, `ChainableTestAPI`). These modifiers apply to the full table, not to one row.
- To skip one row, the body of `test.for` can call `skip(condition, note)` from its `TestContext`. "Since Vitest 3.1, it accepts a boolean parameter to skip the test conditionally" ([test context guide](https://vitest.dev/guide/test-context), "skip"). `test.each` does not get the context.
- To select one row, `-t, --testNamePattern <pattern>` will "Run tests with full names matching the specified regexp pattern" ([vitest.dev/guide/cli](https://vitest.dev/guide/cli)). The row name includes the values, so a unique title template lets the pattern select one row.
- `vitest file.test.ts:10` selects a test by line ([vitest.dev/guide/cli](https://vitest.dev/guide/cli)). The docs do not say if a line selects one row of a table.

## 2. Jest 30

### Syntax

`test.each(table)(name, fn)` spreads each array row into the body. A tagged template literal gives a header row with column names and rows with `${value}` ([jestjs.io/docs/api](https://jestjs.io/docs/api), "test.each"):

```js
test.each([
  [1, 1, 2],
  [1, 2, 3],
])('.add(%i, %i)', (a, b, expected) => {
  expect(a + b).toBe(expected);
});
```

- "If you pass in a 1D array of primitives, internally it will be mapped to a table i.e. `[1, 2, 3] -> [[1], [2], [3]]`" (same section).
- `describe.each` and `test.concurrent.each` use the same tables (same page).

### Named rows

- Placeholders: `%p` (pretty-format), `%s`, `%d`, `%i`, `%f`, `%j`, `%o`, `%#` (index), `%$` (number of the test case), `%%`. For object rows, `$variable`, `$variable.path.to.value`, and `$#`. "You cannot use `$variable` with the `printf` formatting except for `%%`" ([jestjs.io/docs/api](https://jestjs.io/docs/api), "test.each").

### Reusable row sources

- The docs show a table in a separate variable (`const table: Array<[number, number, string, boolean?]> = [...]`), so 2 tests can share one table ([jestjs.io/docs/api](https://jestjs.io/docs/api), TypeScript usage of `.each`).
- Jest accepts only an array or a tagged template literal. `validateArrayTable` throws "`.each` must be called with an Array or Tagged Template Literal." when `Array.isArray(table)` is false (`packages/jest-each/src/validation.ts`, commit `a47fa64`). So a generator is not a valid table. An empty array is also an error: "`.each` called with an empty Array of table data." (same file).

### Type checks

From [jestjs.io/docs/api](https://jestjs.io/docs/api), TypeScript usage of `.each`, with `import {expect, jest, test} from '@jest/globals'`:

- "The array of objects API is most verbose, but it makes the type inference a painless task."
- A table in a separate variable needs tuple types "for correct type inference (this is not needed only if all elements of a row are of the same type)".
- For a template literal with mixed types, the arguments get a union type. An explicit generic, `test.each<{a: number; expected: string}>`, types the body. CAUTION in the docs: "Keep in mind the variables inside the template literal are not type checked".

### Skip or select one row

- `test.skip.each` stops "a collection of data driven tests". `test.only.each` runs "only ... specific tests with different test data" ([jestjs.io/docs/api](https://jestjs.io/docs/api)). These modifiers apply to the full table. The docs give no skip for one row.
- To select one row: `--testNamePattern=<regex>`, alias `-t`. "The regex is matched against the full name, which is a combination of the test name and all its surrounding describe blocks" ([jestjs.io/docs/cli](https://jestjs.io/docs/cli)).

## 3. PHPUnit 13

### Syntax

A data provider is a method that returns the rows. The `#[DataProvider]` attribute connects it to the test method ([Writing tests](https://docs.phpunit.de/en/13.5/writing-tests-for-phpunit.html), "Data Providers"):

```php
#[DataProvider('additionProvider')]
public function testAdd(int $a, int $b, int $expected): void
{
    $this->assertSame($expected, $a + $b);
}

public static function additionProvider(): Generator
{
    yield 'one plus one' => [1, 1, 2];
    yield 'one plus two' => [1, 2, 3];
}
```

- "A data provider method must be `public` and `static` and its name must not start with `test`." It "must return a value that is iterable, either an array or an object that implements the `Traversable` interface. In each iteration step, it must yield an array" (same section).
- "The parameters of the test method receive the values of a data set, in order" (same section). The docs do not say that string keys inside a row map to named parameters.
- Inline alternatives ([Attributes](https://docs.phpunit.de/en/13.5/attributes.html)): `#[TestWith(array $data[, string $name])]` and `#[TestWithJson(string $json[, string $name])]` give one row for each attribute. `#[DataProviderClosure(Closure $closure, bool $validateArgumentCount = true)]` gives the provider as a static closure.
- The example above uses a `Generator`. The PHPUnit docs show no `Generator` example. A `Generator` is valid because PHP's `Generator` class implements `Iterator`, which is `Traversable` ([php.net Generator](https://www.php.net/manual/en/class.generator.php)).

### Named rows

- "The name of a data set is the key that the data provider used for it, and PHPUnit uses this key verbatim. A data set with an integer key is identified by its number, for instance `testAdd#0`, while a data set with a string key is identified by its name, for instance `testAdd@one plus one`" ([Writing tests](https://docs.phpunit.de/en/13.5/writing-tests-for-phpunit.html)).
- Failure output: `1) NamedDataSetsTest::testAdd@one plus one with data (1, 1, 3)` (same page).
- `#[TestWith]` and `#[TestWithJson]`: "The optional second argument names the data set" ([Attributes](https://docs.phpunit.de/en/13.5/attributes.html)).
- In TestDox output, `$_dataName` gives the name of the data set ([Writing tests](https://docs.phpunit.de/en/13.5/writing-tests-for-phpunit.html)).

### Reusable row sources

- `#[DataProvider(string $methodName, bool $validateArgumentCount = true, bool $skipWhenEmpty = false)]` names a static method of the same class. `#[DataProviderExternal(string $className, string $methodName, ...)]` names "a static method that is declared in another class" ([Attributes](https://docs.phpunit.de/en/13.5/attributes.html)). The attributes refer to a method by name, so 2 or more tests can name the same provider. The docs do not state this case.
- The attributes are repeatable, so one test can use 2 or more providers ([Attributes](https://docs.phpunit.de/en/13.5/attributes.html)).
- A provider runs early: "All data providers are executed before both the call to a before-class method such as `setUpBeforeClass()`" and "the first call to a before-test method such as `setUp()`." So the provider "cannot access any properties of the actual test case object", and "Mock objects cannot be created in a data provider method" ([Writing tests](https://docs.phpunit.de/en/13.5/writing-tests-for-phpunit.html)).
- "By default, PHPUnit reports an error when a data provider returns no data sets." `skipWhenEmpty: true` skips the test instead ([Attributes](https://docs.phpunit.de/en/13.5/attributes.html)).

### Type checks

- PHPUnit checks the number of values: "By default, PHPUnit warns when a data set provides more arguments than the test method accepts." `validateArgumentCount: false` turns this off ([Attributes](https://docs.phpunit.de/en/13.5/attributes.html), `DataProviderClosure`).
- PHP checks the types at call time. A typed parameter gets "the specified type at call time, otherwise a TypeError is thrown". In a file with `declare(strict_types=1)`, "only a value corresponding exactly to the type declaration will be accepted", except int for float. Strict typing "applies to function calls made from within the file" ([php.net type declarations](https://www.php.net/manual/en/language.types.declarations.php)).
- PHPUnit calls the test method from `TestCase.php`, and that file starts with `<?php declare(strict_types=1);`. The call is `return $this->{$methodName}(...$testArguments);` (`src/Framework/TestCase.php`, line 1170, branch `13.5`). So a row with a wrong scalar type gives a `TypeError` for that data set. This conclusion comes from the source, not from the docs.

### Skip or select one row

- The docs give no attribute to skip one data set.
- To select one row, `--filter` takes these forms ([Command-line test runner](https://docs.phpunit.de/en/13.5/textui.html)):
  - `testMethodName#3`: "Selects the test method together with data set #3 (a numeric data set key)."
  - `testMethodName#1-3` and `#1-3`: a range of numeric data sets.
  - `testMethodName@one plus one`: "Selects the test method together with the named data set". Quote the argument for the shell.
  - `testMethodName@one.*`: a regular expression on the name.
  - `testMethodName#one plus one` is also valid, so that `--list-test-ids` output can go to `--filter`.
  - "When the shortcut form is used, matching is case-insensitive."

## 4. Go `testing` (go1.27)

### Syntax

Go has no data-driven API. The convention is a table-driven test: a slice of structs or a map, and one `t.Run` subtest for each row ([TableDrivenTests wiki](https://go.dev/wiki/TableDrivenTests)):

```go
func TestAdd(t *testing.T) {
    tests := []struct {
        name     string
        a, b     int
        expected int
    }{
        {"one plus one", 1, 1, 2},
        {"one plus two", 1, 2, 3},
    }
    for _, tt := range tests {
        t.Run(tt.name, func(t *testing.T) {
            if got := tt.a + tt.b; got != tt.expected {
                t.Errorf("got %d, want %d", got, tt.expected)
            }
        })
    }
}
```

- `func (t *T) Run(name string, f func(t *T)) bool` "runs f as a subtest of t called name" ([pkg.go.dev/testing](https://pkg.go.dev/testing)).
- With a map, "the 'name' of each test can simply be the map index". The wiki also notes that "map iteration order isn't specified" ([TableDrivenTests wiki](https://go.dev/wiki/TableDrivenTests)).
- For parallel rows, the subtest calls `t.Parallel()`. Before Go 1.22, the loop variable needed a copy (`test := test`) ([TableDrivenTests wiki](https://go.dev/wiki/TableDrivenTests)).

### Named rows

- The full name of a subtest is "the combination of the name of the top-level test and the sequence of names passed to Run, separated by slashes", "with an optional trailing sequence number for disambiguation" ([pkg.go.dev/testing](https://pkg.go.dev/testing), "Subtests and Sub-benchmarks"). Two siblings with the same name get a suffix ([pkg.go.dev/testing](https://pkg.go.dev/testing), `T.Name`).
- The docs do not say how Go changes spaces. The source does: `rewrite` gives "only printable characters and no white space", and each space becomes `_` (`src/testing/match.go`, `rewrite`). So `"one plus one"` shows as `TestAdd/one_plus_one`.

### Reusable row sources

- A table is a normal Go value. A package-level variable or a function that returns the slice can serve 2 or more tests. This is a property of the language. The `testing` docs give no special API.
- A lazy source is possible with an iterator. "An iterator is a function that passes successive elements of a sequence to a callback function, conventionally named yield" ([pkg.go.dev/iter](https://pkg.go.dev/iter)). A test can range over an `iter.Seq` of rows and call `t.Run` for each row. The `testing` docs do not show this.

### Type checks

- The compiler checks each row against the struct type of the table. A row with a wrong field type does not compile. This is a property of Go, not of `testing`.

### Skip or select one row

- In the subtest, `t.Skip` "is equivalent to Log followed by SkipNow". `SkipNow` "marks the test as having been skipped and stops its execution". "If a test fails ... and is then skipped, it is still considered to have failed" ([pkg.go.dev/testing](https://pkg.go.dev/testing)). A row can hold a field that tells the body to call `t.Skip`.
- To select one row: `-run regexp`. "For tests, the regular expression is split by unbracketed slash (/) characters into a sequence of regular expressions, and each part of a test's identifier must match the corresponding element in the sequence". The parent test also runs ([go help testflag](https://pkg.go.dev/cmd/go#hdr-Testing_flags)). Example: `go test -run 'TestAdd/one_plus_one'`.
- To exclude one row: `-skip regexp`, with the same slash rule (same source).

## 5. JUnit 6 (Jupiter)

### Syntax

`@ParameterizedTest` with one or more sources ([Parameterized classes and tests](https://docs.junit.org/current/writing-tests/parameterized-classes-and-tests.html)):

```java
@ParameterizedTest
@MethodSource("stringIntAndListProvider")
void testWithMultiArgMethodSource(String str, int num, List<String> list) { ... }

static Stream<Arguments> stringIntAndListProvider() {
    return Stream.of(
        arguments("apple", 1, Arrays.asList("a", "b")),
        arguments("lemon", 2, Arrays.asList("x", "y"))
    );
}
```

- Inline sources: `@ValueSource` (one value for each row) and `@CsvSource` (CSV lines, for example `"apple, 1"`) (same page).
- "Parameterized classes" run all tests of a class for each row. "Parameterized classes are currently an experimental feature" (same page, `@ParameterizedClass`).

### Named rows

- "Use the `Named` API to provide a custom name for an individual argument." "Use the `ArgumentSet` API to provide a custom name for the entire set of arguments", with `argumentSet(String, Object...)` (same page). Example: `argumentSet("Important files", new File("path1"), new File("path2"))`.
- The `name` attribute of `@ParameterizedTest` is a `MessageFormat` pattern. Placeholders: `{displayName}`, `{index}` (1-based), `{arguments}`, `{argumentsWithNames}`, `{argumentSetName}`, `{argumentSetNameOrArgumentsWithNames}`, `{0}`, `{1}`, ... (same page).
- The default pattern is `"[" + INDEX_PLACEHOLDER + "] " + ARGUMENT_SET_NAME_OR_ARGUMENTS_WITH_NAMES_PLACEHOLDER` (`ParameterizedInvocationNameFormatter.java`, commit `b6b046c`). The docs show the output `[1] candidate = "racecar" ✔` and `[1] Important files ✔`.
- `junit.jupiter.params.displayname.default` in `junit-platform.properties` changes the default pattern (same page).

### Reusable row sources

- `@MethodSource` refers to "one or more factory methods of the test class or external classes". An external factory uses its fully qualified name, for example `example.StringsProviders#tinyStrings`. Factories in external classes "must always be static". With no name, JUnit searches "for a factory method with the same name" as the test method (same page). The annotation names a method, so 2 or more tests can name the same factory.
- Factory return types: "`Stream`, `DoubleStream`, `LongStream`, `IntStream`, `Collection`, `Iterator`, `Iterable`", or "an array of objects or primitives". "If the return type is `Stream` or one of the primitive streams, JUnit will properly close it" (same page).
- `@FieldSource` reads rows from a field. A field "cannot be an instance of `Stream`, ... or `Iterator`" unless a `Supplier` wraps it (same page).
- `@ArgumentsSource` names "a custom, reusable `ArgumentsProvider`" class (same page).
- The docs do not say that JUnit reads a `Stream` lazily. The source maps the provider stream to invocations with `flatMap` and `map`, one invocation for each element (`ParameterizedInvocationContextProvider.java`, `provideInvocationContexts`, commit `b6b046c`). With no rows, JUnit fails: "Configuration error: You must configure at least one set of arguments for this @..." (same file).

### Type checks

- The compiler does not check rows against the parameters, because a row is `Arguments` (`Object...`). JUnit converts each value at run time. The docs list "built-in implicit type converters", a fallback from `String` with a factory method or a constructor, and explicit `@ConvertWith` (same page).
- When no converter fits, `DefaultArgumentConverter` throws `ArgumentConversionException` "No built-in converter for source type ... and target type ..." (`converter/DefaultArgumentConverter.java`, commit `b6b046c`). The docs document only the `null`-to-primitive case.
- Extra values: "By default, when an arguments source provides more arguments than the test method needs, those additional arguments are ignored". With `argumentCountValidation` set to strict, "any additional arguments will cause an error instead" (same page).

### Skip or select one row

- The docs give no skip for one row. The body can call `assumeTrue(...)`. A failed assumption "throws an exception of type `org.opentest4j.TestAbortedException`", so the test is "aborted instead of marked as a failure" ([Assumptions](https://docs.junit.org/current/writing-tests/assumptions.html)).
- To select one row: `-i, --select-iteration=PREFIX:VALUE[INDEX(..INDEX)?(,INDEX(..INDEX)?)*]`. Example: "`method:com.acme.Foo#m()[1..2]` selects the first and second iteration of the m() method" ([Console launcher](https://docs.junit.org/current/running-tests/console-launcher.html)). `--select-unique-id` also selects a test by its unique ID (same page).

## 6. pytest 9

### Syntax

```python
@pytest.mark.parametrize("test_input,expected", [("3+5", 8), ("2+4", 6), ("6*9", 42)])
def test_eval(test_input, expected):
    assert eval(test_input) == expected
```

- The test "will run three times using them in turn". Stacked decorators give each combination ([How to parametrize](https://docs.pytest.org/en/stable/how-to/parametrize.html)).
- "Parameter values are passed as-is to tests (no copy whatsoever)" (same page).
- `indirect=True` passes each value to a fixture as `request.param`, for setup at test time ([API reference](https://docs.pytest.org/en/stable/reference/reference.html), `Metafunc.parametrize`).

### Named rows

- `ids` is a "Sequence of (or generator for) ids for argvalues, or a callable to return part of the id for each argvalue". `None` means "use the auto-generated id" ([API reference](https://docs.pytest.org/en/stable/reference/reference.html), `Metafunc.parametrize`).
- `pytest.param(*values, id=..., marks=...)` names one row ([API reference](https://docs.pytest.org/en/stable/reference/reference.html), `pytest.param`).
- "Numbers, strings, booleans and None will have their usual string representation used in the test ID. For other objects, pytest will make a string based on the argument name" ([Parametrizing tests examples](https://docs.pytest.org/en/stable/example/parametrize.html), "Different options for test IDs"). The page shows the IDs `test_timedistance_v0[a0-b0-expected0]` and `test_timedistance_v3[forward]`.

### Reusable row sources

- A list of rows in a variable can serve 2 or more tests. The examples page passes one `testdata` list to 4 tests ([Parametrizing tests examples](https://docs.pytest.org/en/stable/example/parametrize.html)).
- "you could also use the parametrize marker on a class or a module". `pytestmark` parametrizes all tests in a module ([How to parametrize](https://docs.pytest.org/en/stable/how-to/parametrize.html)).
- `pytest_generate_tests` with `metafunc.parametrize()` builds rows in code (same page).
- Generators are deprecated. "Using non-Collection iterables (such as generators, iterators, or custom iterable objects) for the argvalues parameter in @pytest.mark.parametrize and metafunc.parametrize is deprecated. These iterables get exhausted after the first iteration, leading to tests getting unexpectedly skipped". The fix is `list(data_generator())`. "range objects are Collection and are not affected" ([Deprecations](https://docs.pytest.org/en/stable/deprecations.html), deprecated since 9.1).

### Type checks

- pytest does not check the types of the values. It checks the names and the count at collection. A wrong name gives "In {nodeid}: function uses no {name} '{arg}'" (`src/_pytest/python.py`, commit `d5cef25`). A wrong count gives "the number of names ... must be equal to the number of values" (`src/_pytest/mark/structures.py`, same commit).

### Skip or select one row

- To skip one row: "It is possible to apply markers like skip and xfail to individual test instances when using parametrize", for example `pytest.param(1, 0, marks=pytest.mark.xfail)` and `marks=pytest.mark.skipif(...)` ([Skipping](https://docs.pytest.org/en/stable/how-to/skipping.html), "Skip/xfail with parametrize").
- To select one row: a node ID with "parameters from parameterization enclosed in `[]`", for example `pytest tests/test_mod.py::test_func[x1,y2]` ([Usage](https://docs.pytest.org/en/stable/how-to/usage.html)). The test IDs "can be used with -k to select specific cases to run". `pytest --collect-only` shows the IDs ([Parametrizing tests examples](https://docs.pytest.org/en/stable/example/parametrize.html)).

## Notes for the `unit-testing` Skill

- The term for the feature differs: `test.each` (Vitest, Jest), data provider (PHPUnit), table-driven test (Go), parameterized test (JUnit), parametrize (pytest). A runner reference file can name the runner term and map it to the core term "row".
- A named row is possible in each runner. The form differs: a title template, a key, a `t.Run` name, `argumentSet`, or an `id`. The row name is also the handle that selects the row on the command line in each runner.
- A generator provider, as in PHPUnit, is the model only where the runner accepts it: PHPUnit, JUnit, and Go. In pytest a generator is deprecated. In Vitest and Jest a generator is not a valid table. A reference file for these runners can give a shared array or list instead.
- For TypeScript runners, array or object rows keep type checks, and template-literal rows lose them.
