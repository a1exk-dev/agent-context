# Existing tests

## Before you use this file

When "Before you write or change a unit test" in `SKILL.md` of this skill tells you to read this file, read it. If `SKILL.md` of this skill is not in your context window, read it before you use this file. `SKILL.md` defines the terms of this file.

## When the task ends

After the tests of the task pass, do these steps:

1. Read the `Convert existing proposal` Setting, as "When you read the unit-testing Policy" in `SKILL.md` tells you. If its value is `off`, say nothing about the existing tests, and stop these steps.
2. Find each unit that the tests of the task call. Find all existing tests of each of these units, in each test file. Do not include the tests that the task wrote or changed.
3. In these existing tests, find the merges and the breach fixes that the rules of this skill make necessary:
   - For each merge, record the group of tests that a rule of "When you put tests into one data-driven test" in `SKILL.md` puts into one data-driven test.
   - For each breach, record the test, the rule that the test does not obey, and the breach fix. The breach fix rewrites the test, or deletes the test when no valid test of the behavior stays. An example of a delete is a test of fixed text.
4. If you find no merge and no breach fix, say nothing about the existing tests.
5. Ask the Operator one question that gives all items of step 3 as one list. Give each merge and each breach fix a number. Tell the Operator to select one or more numbers, or none.
6. Until the Operator answers, do not change an existing test, because the Operator did not ask for these changes.
7. When the Operator selects numbers, do "When you convert existing tests" for these items only.
8. When the Operator cannot answer, change no existing test, because only the Operator selects the conversions. Give the list of step 5 in your report. Step 6 of "When the Operator asks for a test of a state that the public interface cannot produce" in `SKILL.md` gives the situations in which the Operator cannot answer.

## When you convert existing tests

Do these steps for the items that the Operator selects in "When the task ends". When the Operator tells you to convert or merge existing tests, also do these steps. When the Operator tells you to "convert all tests of this project", find each merge and each breach fix in all tests of the project. Find them as step 3 of "When the task ends" tells you. Then do these steps for all merges and breach fixes that you find.

1. Run the tests of each test file that you will change. Record the number of cases that pass in each of these test files.
2. If a test fails, stop. Do not change a test. In the report, give each test that fails. A conversion starts from tests that pass. Then a failure after the conversion shows an error of the conversion.
3. For each merge, write one data-driven test with one row for each existing test of the merge. Give each row a row name, as "When you name a row" in `SKILL.md` tells you. Then delete the existing tests of the merge.
4. For each breach fix, rewrite or delete the test, as you recorded for that breach fix in step 3 of "When the task ends".
5. Run the tests again. Make sure that all tests pass. For each test file that has only merges, make sure that the number of cases that pass is the same as in step 1. If the number is different, correct the merge.
6. In the report, give each merge with its existing tests, its new data-driven test, and the number of cases before and after the merge. For each breach fix, give each case that you rewrote and each case that you deleted.
