---
name: unit-testing
description: "Before you write, change, fix, review, or convert a unit test, use this skill, also inside a test-first loop. When a prompt says \"unit test\", \"write a test\", \"add tests\", \"test case\", \"data provider\", \"parameterized test\", \"table-driven test\", \"test.each\", \"convert tests\", or \"merge tests\", use this skill. When a prompt asks for a mock, a fake, or a stub in a test, use this skill. This skill puts the cases of one behavior into one test body with named rows, and tests only through the public interface. It reads `docs/agents/unit-testing-policy.md`. Do not use it for end-to-end, browser, or performance tests, for property-based tests with random inputs, or to set up a test runner or CI. Do not use it to write an integration test that the Operator asks for."
---

# Unit testing

This skill tells you how to structure a unit test. Put the tests of one behavior into one data-driven test. Call only the public interface of the unit.

## Terms in this skill

- The **Operator** is the person who controls a project and the agents that operate in it. Only the Operator answers the questions of an agent and gives approval. Never act as the Operator.
- A **Policy** is a file `docs/agents/<name>-policy.md` of a project. It holds only the Settings that one skill obeys.
- The **unit-testing Policy** is the Policy of this skill: `docs/agents/unit-testing-policy.md`.
- A **Setting** is one line `- <name>: <value>` of a Policy. The skill that reads the Policy gives each name and the form of its value.
- A **unit** is the part of the code that one unit test examines: a class, a module, or a function.
- The **public interface** of a unit is each function, method, constructor parameter, property, and export that code outside the unit can use. It also includes the results and the errors that these items give. A private member is not in the public interface. The language or the project marks a private member, for example with `private`, `#`, or a `_` prefix.
- A **dependency** is code or an external service that the unit calls. Examples are a clock, a file system, a database engine, and a different class.
- A **unit test** is a test that calls the public interface of one unit. It uses no real database engine, external service, or network. A test that calls no unit and only checks the text of a file of the project is not a unit test. This skill does not apply to that test.
- An **integration test** is a test that runs a unit together with a real dependency, for example a database engine or an external service.
- A **fake** is an object that a test gives to a unit in place of a real dependency. The test controls the fake. In this skill, a mock and a stub are also fakes. A server that the test starts in the test process on the loopback address is also a fake, not a network.
- A **fixture** is a file or an object that tests use for their setup, for example a sample JSON file. A fixture is never a row.
- A **test runner** is the program that finds and runs the tests, for example Vitest.
- A **runner reference file** is a file `references/<name>.md` of this skill that gives the code forms of one test runner. `<name>` is the name of the test runner.
- To **scan** the project files is to find the test runners of the project from signals in its files. An example of a signal is a test runner name in the package manifest.
- A **test body** is the code and the assertions of one test. An **assertion** is one check of a result, for example `expect(x).toBe(3)`.
- A **data-driven test** is one test body that the test runner runs one time for each row.
- A **row** is one set of input values of a data-driven test, together with its expected result and its row name.
- A **row name** is the short text that names a row in the test output.
- A **data provider** is the code that holds or gives the rows of a data-driven test, for example a `const` array or a method.
- A **case** is one test that is not data-driven, or one row of a data-driven test. The test output gives one result for each case.
- A **breach** is a part of an existing test that does not obey a rule of this skill.
- A **conversion** changes existing tests by the rules of this skill. A **merge** puts existing tests into one data-driven test. A **breach fix** rewrites or deletes a test that has a breach.
- The **conversion offer** is one question to the Operator at the end of the task. It offers the merges and the breach fixes of the existing tests of each unit for which the task wrote or changed a test. The `Convert existing proposal` Setting turns the conversion offer on or off.
- A **no-answer situation** is a situation in which the Operator cannot answer your question. In a no-answer situation, a missing answer is never a yes. These are the no-answer situations:
  - You have no question tool.
  - The question tool gives an error.
  - The prompt tells you that the Operator does not answer questions in this task.

## Before you write or change a unit test

1. Find the test runner of the tests of the task, as "When you read the unit-testing Policy" tells you. Only when a step tells you to scan the project files, read `references/scan.md`. Then scan as that file tells you.
2. After step 1 gives the test runner, read the runner reference file of that test runner: `references/<name>.md`. Write `<name>` in lowercase letters. The runner reference files are for the names `vitest`, `jest`, `phpunit`, `go`, `junit`, and `pytest`. Do not scan the project files for this step, because the name comes from step 1. Read no other runner reference file, because only one test runner applies to the tests of the task. When no runner reference file has that name, do the steps in "When the test runner has no runner reference file".
3. Apply the rules of this skill to each new test and to each test that the task changes. Do not change other existing tests, because the Operator did not ask for these changes.
   - When a new test and existing tests of the same behavior meet a condition of "When you put tests into one data-driven test", the task also changes these existing tests. Put these existing tests and the new test into one data-driven test. This merge is a conversion. Before the merge, read `references/existing-tests.md`. Then do "When you convert existing tests" in `references/existing-tests.md`.
4. When the task is a review of unit tests, give each breach in your report. Change no test in a review.
5. When the Operator tells you to convert or merge existing tests, read `references/existing-tests.md`. Then do "When you convert existing tests" in `references/existing-tests.md`. When you complete the tests of a task that is not a review, read `references/existing-tests.md`. Then do "When the task ends" in `references/existing-tests.md`.

## When you put tests into one data-driven test

- When 2 or more tests of one behavior differ only in their input values and their expected results, write one data-driven test. Give it one row for each of these tests.
- When the steps or the assertions of 2 or more tests differ only slightly, also write one data-driven test. Decide what is slight. Near copies of one test body are hard to read and to keep up.
- Tests are of one behavior when they can share one test body that has no `if`, `switch`, or conditional expression. When the tests of 2 or more requirements that the unit examines share one test body, these tests are of one behavior. Examples are the requirements of a linter. The row names then tell the requirement.
- Do not write `if`, `switch`, or a conditional expression on a row field in the test body. Each row runs the same code. This rule has no exception. This rule also applies to a helper that the test body calls with a row field. Put the value that the helper selects in the row. A fake can branch on its input, because the fake replaces real code.
- When the rows need different code, put the different part of the code in the row, for example a class, a factory, or a function. Do not put a flag in the row for the test body to read.
- Write the rows that give a value and the rows that give an error as 2 data-driven tests. Then neither test body branches.
- Do not check 2 or more rows in one run of a test body. Examples are one assertion over a mapped list, 2 assertions for 2 rows, and a loop of assertions. An example of an assertion over a mapped list is `expect(rows.map(parse)).toEqual(expected)`. Use the data-driven feature of the test runner, or a loop that makes one test for each row. Then the test output shows the row name of each failed row.
- When an input list or an input text holds 2 or more independent input values, give each input value its own row. Only when the behavior needs 2 or more input values together, keep these input values in one row. An example is a check for a duplicate name.
- When a test checks a sequence of calls on one state, the sequence is one case. Do not split the calls of the sequence into rows. A row can hold a full sequence.
- A row can need a value that the test body makes, for example a new folder. Then the row can give a function that takes that value.
- A partial matcher is an assertion that checks only some parts of a result, for example `toMatchObject`. When each test of a merge checks only a part of the result, the merge can use a partial matcher. Then give each row only the parts that its existing test checks. In a merge, do not make an assertion weaker. When some tests of a merge check the full result and some tests check a part, write one data-driven test for each matcher.
- Some tests of a merge can have an assertion that the other tests do not have. Then put that assertion in the test body for each row. Give each row the expected value of that assertion.
- Rows can come from the files of the project, for example one row for each file in a folder that the unit reads. These files are not fixtures. When rows come from project files, also add one test that checks the number of rows or the row names. A data-driven test with no rows checks nothing.

## When you name a row

- Give each row a short row name that tells what is special about its input, for example "negative number". A failure then names the row.
- When a row has 1 field, you can use the value of that field as its row name.
- When a row has 2 or more fields, give the row a separate row name, for example a `name` field or a name key.

## When you put a data provider in a file

- Keep each data provider in the test class or the `describe` block of its tests. A reader then finds the rows next to the test.
- When 2 tests of one test class or `describe` block check different behaviors on the same rows, they can share one data provider.
- Do not put a data provider in a shared file. Do not use a data provider of a different test class, `describe` block, or file.
- You can put fakes and fixtures in a shared file. Do not put rows in a shared file.

## When you select the inputs and the states of a unit test

Call only the public interface of the unit. Give only the inputs and the states that the public interface accepts or produces. A change to a private member then does not break the tests.

Do not write these forms, because only test code can make their states:

- Do not read, write, or call a private member through reflection, for example `ReflectionProperty::setValue()` or `setAccessible(true)`.
- Do not read or write a private member through a cast or a bracket access, for example `(x as any)._field` or `obj['_field']`.
- Do not write a subclass of the unit that makes the private members of the unit public.

These are 2 examples of a state that only test code can make:

- A state that only reflection can make.
- An API test for "the server dies". A dead server sends no answer, so that test checks nothing.

Use these forms in place of the forbidden forms:

- When a test must replace a dependency, make the dependency injectable. For example, add an optional constructor parameter whose default value is the real dependency. Then give a fake to that parameter in the test.
- When the public interface can make a state, make the state through an input of the public interface, for example a constructor parameter. Do not write the private member of that state.
- The Operator can ask for a forbidden form. When an injectable dependency or an input of the public interface can make the same state, use that dependency or that input. Do not ask the Operator first, because the real code can make that state. In your report, tell the Operator which forbidden form you replaced, and which dependency or input you used.

These states and calls are permitted:

- When reflection or a serialization format is the behavior under test, a unit test can use reflection.
- A failure of a real dependency is a valid state, also when a fake makes the failure. Examples are a timeout, a full disk, and a malformed response.
- When a test checks a timeout, use the fake time of the test runner, not real time. The test is then fast and stable.

When a unit test makes a temporary folder or a temporary file, delete that item at the end of the test. Also delete that item when the test fails. Then the test run leaves no files.

## When a unit test checks text

- Do not write a unit test of fixed text that the code only shows, for example the label of a static button. That test only repeats the source code, and fails at each text change.
- Text that the code selects or builds from input or state is behavior. A unit test can check that text, for example "3 items" from a count of 3.
- When built text has fixed parts, check the parts that the input selects. Also check enough of the fixed parts to show which text the code selected. Do not check the fixed parts that are the same for all inputs.

## When the Operator asks for a test of a state that the public interface cannot produce

1. Do not write the requested test yet.
2. Ask the Operator a question. In the question, tell which state the public interface cannot produce, and why.
3. In the same question, offer a test of the nearest valid behavior. Write the input and the expected result of that test in the text of the question, not only in an answer option.
4. When the Operator confirms the requested test, write the requested test. When the Operator selects the offered test, write the offered test.
5. In a no-answer situation, do not write the requested test. Give the question of steps 2 and 3 in your report.

## When the test runner has no runner reference file

When no runner reference file gives the test runner of the tests of the task, for example Mocha, do these steps:

1. Apply the rules of this skill to the tests. These rules are applicable to each test runner.
2. Read the documentation of the test runner. Find the data-driven feature of the test runner. Also find the command that runs one test by the test name.
3. Find the existing data-driven tests of that test runner in the project. A loop over rows that makes one test for each row is also a data-driven test.
4. If the project has a data-driven test of that test runner, write each new data-driven test in the form of that test. Do not ask the Operator, because the project already uses that form.
5. If the project has no data-driven test of that test runner, ask the Operator before you write tests. In the question, show the form that you propose as a short code example with 2 rows. Write the code example in the text of the question, not only in an answer option. Write a form in which the test output shows the row name of each row. For Mocha, write an array of rows and a loop that calls `it()` one time for each row. Put the row name in the test name.
6. When the Operator confirms the form, write the tests in that form. When the Operator gives a different form, write the tests in the form of the Operator.
7. In a no-answer situation, do not write the tests. Give the question of step 5 in your report.

## Before you write a test of a behavior that needs a real dependency

Before you write a test of a behavior that needs a real dependency, read `references/real-dependencies.md`.

## When you read the unit-testing Policy

In step 1 of "Before you write or change a unit test", do these steps. When step 2, 5, or 7 applies, read `references/policy-setup.md`. Then do the section of that file that the step gives.

1. Run `cat -n docs/agents/unit-testing-policy.md` to read the unit-testing Policy and its line numbers.
2. If the unit-testing Policy is not there, do "When the unit-testing Policy is not there".
3. Examine each line. A correct line is the title `# Unit testing policy`, a blank line, or a Setting with a name and a value from the table. Each other line is an incorrect line. When 2 or more Settings have the same name, each Setting after the first Setting is an incorrect line. A Setting with no value is an incorrect line. A `Test runners` Setting with an empty test runner name, for example `- Test runners: vitest,`, is also an incorrect line. For example, `- Test runners vitest` is an incorrect line, because it has no colon. `- Convert existing proposal: yes` is also an incorrect line, because `yes` is not in the Values column.
4. If the unit-testing Policy has an incorrect line, stop. You cannot know which decision of the Operator an incorrect line gives. When you stop in this step:
   - Do not change a file. Do not ask a question.
   - In the report, give the line number and the text of each incorrect line.
   - Tell the Operator to correct the unit-testing Policy, or to delete it. When the unit-testing Policy is not there, this skill sets up a new unit-testing Policy.
5. If a Setting of the table is not in the unit-testing Policy, do "When a Setting is not in the unit-testing Policy".
6. Find the test runner of the tests of the task in the `Test runners` Setting. When the Setting names 2 or more test runners, select the test runner from the test files of the task, for example from their imports. Do not scan the project files, because the Operator confirmed the Setting.
7. If the test files of the task show a test runner that the `Test runners` Setting does not name, do "When the Test runners Setting does not name the test runner of the task". An example is a `_test.go` file when the Setting names only `vitest`.

| Setting | Values | Default value |
|---|---|---|
| Test runners | A list of test runner names. A comma is between each 2 names. A name is text without a comma, for example `vitest`, `mocha`, or `node:test`. For a test runner with a runner reference file, write the `<name>` part of the file name. Compare test runner names as lowercase text. | The test runners that the scan finds |
| Convert existing proposal | `on`: At the end of the task, make the conversion offer. `off`: Make no conversion offer. | `on` |

The default unit-testing Policy is the file in the next code block. In place of `<scan result>`, write the names of the test runners that the scan finds:

```markdown
# Unit testing policy

- Test runners: <scan result>
- Convert existing proposal: on
```

Do not stage or commit the unit-testing Policy. The Operator approves the unit-testing Policy together with the changes of the task.
