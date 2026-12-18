# JUnit reference

When the tests of the task use JUnit Jupiter, read this file. The facts in this file apply to JUnit 6. JUnit calls a data-driven test a "parameterized test", and a data provider a "factory method".

## When you scan the project files

Each of these items shows that the project uses JUnit Jupiter. One item is sufficient:

- An entry with the group `org.junit.jupiter` or the artifact `junit-bom` in `pom.xml`, `build.gradle`, or `build.gradle.kts`.
- A test file that imports from `org.junit.jupiter.api` or `org.junit.jupiter.params`.

## When you write a data-driven test

Write `@ParameterizedTest` with `@MethodSource`. Give each row a name with `argumentSet`, as this example shows:

```java
import static org.junit.jupiter.params.provider.Arguments.argumentSet;

@ParameterizedTest(argumentCountValidation = ArgumentCountValidationMode.STRICT)
@MethodSource("sums")
void add(int a, int b, int expected) {
    assertEquals(expected, Calculator.add(a, b));
}

static Stream<Arguments> sums() {
    return Stream.of(
        argumentSet("two positives", 1, 2, 3),
        argumentSet("negative and positive", -1, 2, 1)
    );
}
```

- Put the data provider directly below its test method, in the same test class. Make the data provider `static`.
- In an existing test, keep `@CsvSource`, `@FieldSource`, and `arguments(...)` rows. In a new test, do not write `@CsvSource`, because a CSV line holds only text, not an object such as a class or a function.
- In a new test, do not write `arguments(...)`, because a row from `arguments(...)` has no row name.
- Do not write `@ArgumentsSource` or a `@MethodSource` that names a method of a different class, for example `"example.Rows#sums"`. The rows are then not in the test class.
- Do not write `@ParameterizedClass`. JUnit 6 marks parameterized classes as experimental.

## When you name a row

- When a row has 1 field, write `@ValueSource`, for example `@ValueSource(strings = {"", " "})`. JUnit uses the value as the row name.
- When a row has 2 or more fields, write `argumentSet` with the row name as its first argument.
- The test output shows the row number and the row name, for example `[1] two positives`. JUnit shows a text value of a 1-field row in quotation marks, for example `[1] " "`.

## When 2 tests use the same rows

Give the name of one data provider to the `@MethodSource` of each of the 2 tests. Put the data provider in the test class of the 2 tests.

## When you give the rows a type

The compiler does not compare the rows with the parameters of the test method. JUnit converts each value when the test runs.

- Write each value with the type of its parameter, for example `1` for an `int` parameter, not `"1"`. JUnit then converts no value.
- Write `argumentCountValidation = ArgumentCountValidationMode.STRICT` in `@ParameterizedTest`, as the example shows. A row with more values than parameters then fails.

## When a row fails

JUnit, Maven, and Gradle cannot select a row by its row name. Find the row number in the test output, for example `2` in `[2] negative and positive`. When the project has the console launcher `junit-platform-console-standalone.jar`, run only the failed row again. Give its row number to `--select-unique-id`, as this command shows:

```sh
java -jar junit-platform-console-standalone.jar execute --class-path target/test-classes:target/classes --select-unique-id '[engine:junit-jupiter]/[class:com.acme.CalculatorTest]/[test-template:add(int, int, int)]/[test-template-invocation:#2]'
```

- Give the parameter types of the test method in the parentheses.
- Do not give the row number to `--select-iteration`. `--select-iteration` counts the rows from 0, so `[2]` selects the row that the test output shows as `[3]`.
- When the project has no console launcher, run all rows of the test method with the build tool. For Maven, run `mvn test -Dtest='CalculatorTest#add'`. For Gradle, run `gradle test --tests 'com.acme.CalculatorTest.add'`.
