# <Runner> reference

<!-- cspell:ignore phpunit pytest -->

<!-- PROTOTYPE. The comments in this file give the purpose of each section. They are not a part of a runner file. -->

Read this file when the tests of the task use <runner>. The facts in this file apply to <runner> <major version>. <Runner> calls a data-driven test a "<runner term>".

## When you scan the project files

<!-- For the scan of the `Test runners` Setting. A list of files, and the text in each file that shows the runner. -->

## When you write a data-driven test

<!-- The one form for a new data-driven test, in a code block. Then one bullet for each other form of the runner: "keep it in existing tests" or "do not write it", with a cause. -->

## When you name a row

<!-- Where the row name goes, and how the name shows in the test output. The case of a row with 1 field and the case of a row with 2 or more fields. -->

## When 2 tests use the same rows

<!-- How 2 tests in one test class or `describe` block use one row source. If the runner accepts a generator, and what to write when it does not. -->

## When you give the rows a type

<!-- What the runner or the language checks, and what the agent writes to keep that check. -->

## When a row fails

<!-- The command that runs only the failed row, by its row name. -->

## When the project uses an older version

<!-- Optional. Write this section only when a version fact changes the code that the agent writes. Example: pytest 9.1 deprecates generator rows. -->
