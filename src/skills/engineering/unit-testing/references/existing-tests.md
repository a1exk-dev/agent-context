# Existing tests

## Before you use this file

When "Before you write or change a unit test" in `SKILL.md` of this skill tells you to read this file, read it. If `SKILL.md` of this skill is not in your context window, read it before you use this file. `SKILL.md` defines the terms of this file.

## When the task ends

After the tests of the task pass, do these steps:

1. Read the `Convert existing proposal` Setting, as "When you read the unit-testing Policy" in `SKILL.md` tells you. If its value is `off`, make no conversion offer, and stop these steps.
2. Find each unit for which the task wrote or changed a test. Do not include a unit that a test of the task only calls as a dependency. Find all existing tests of each of these units, in each test file. Do not include the tests that the task wrote or changed.
3. In these existing tests, find the merges and the breach fixes that the rules of this skill make necessary:
   - For each merge, record the group of tests that a rule of "When you put tests into one data-driven test" in `SKILL.md` puts into one data-driven test.
   - For each breach, record the test, the rule that the test does not obey, and the breach fix. The breach fix rewrites the test. When no valid test of the behavior stays, the breach fix deletes the test. An example of a delete is a test of fixed text.
4. If you find no merge and no breach fix, make no conversion offer.
5. Make the conversion offer: ask the Operator one question that gives all items of step 3 as one list. Give each merge and each breach fix a number. Tell the Operator to select one or more numbers, or none.
6. Until the Operator answers, do not change an existing test, because the Operator did not ask for these changes.
7. When the Operator selects numbers, do "When you convert existing tests" for these items only.
8. In a no-answer situation, change no existing test, because only the Operator selects the conversions. Give the list of step 5 in your report.

## When you convert existing tests

Do these steps for the items that the Operator selects in "When the task ends". When the Operator tells you to convert or merge existing tests, also do these steps. When the task puts existing tests and a new test into one data-driven test, also do these steps. When the Operator tells you to "convert all tests of this project", find each merge and each breach fix in all tests of the project. Find these merges and breach fixes as step 3 of "When the task ends" tells you. Then do these steps for all merges and breach fixes that you find.

1. Run the tests of each test file that you will change. Record the number of cases that pass in each of these test files.
2. If a test fails, stop. Do not change a test. In the report, give each test that fails. A conversion starts from tests that pass. Then a failure after the conversion shows an error of the conversion.
3. For each merge, write one data-driven test with one row for each existing test of the merge. When the merge includes a new test of the task, also add the rows of the new test. Give each row a row name, as "When you name a row" in `SKILL.md` tells you. Then delete the existing tests of the merge.
4. For each breach fix, rewrite or delete the test, as you recorded for that breach fix in step 3 of "When the task ends".
5. Run the tests again. Make sure that all tests pass. Examine each test file in which you did merges and no breach fix. Count the cases that pass in each of these test files. The expected count of a test file is the number of cases of step 1 in that test file. When a merge includes a new test of the task, add the number of rows of that new test. Also add the number of extra rows of each merge. Make sure that each count is the expected count. A merge makes extra rows when it splits one existing test into 2 or more rows. Give the extra rows of each merge in the report of step 6. If a count is different from the expected count, correct the merges of that test file.
6. In the report, give each merge with its existing tests and its new data-driven test. Also give the number of cases before and after the merge, for example 3 → 4. For each breach fix, give each test that you rewrote and each test that you deleted.
