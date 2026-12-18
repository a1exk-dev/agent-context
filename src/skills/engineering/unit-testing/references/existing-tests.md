# Existing tests

Read this file when "Before you write or change a unit test" in `SKILL.md` of this skill tells you to read it.

## Before you use this file

If `SKILL.md` of this skill is not in your context window, read it before you use this file. `SKILL.md` defines the terms of this file.

## When the task ends

Do these steps after the tests of the task pass:

1. Read the `Convert existing proposal` Setting, as "When you read the unit-testing Policy" in `SKILL.md` tells you. If its value is `off`, say nothing about the existing tests, and stop these steps.
2. Find each unit that the tests of the task call. Find all existing tests of each of these units, in each test file. Do not include the tests that the task wrote or changed.
3. In these existing tests, find the merges and the breach fixes that the rules of this skill make necessary:
   - For each merge, record the group of tests that a rule of "When you put tests into one data-driven test" in `SKILL.md` puts into one data-driven test.
   - For each breach, record the test, the rule that the test does not obey, and the fix. The fix is a rewrite, or a delete when no valid test of the behavior stays. An example of a delete is a test of fixed text.
4. If you find no merge and no breach fix, say nothing about the existing tests.
5. Ask the Operator one question that gives all items of step 3 as one list. Give each merge and each breach fix a number. Tell the Operator to select one or more numbers, or none.
6. Do not change an existing test before the Operator answers, because the Operator did not ask for these changes.
7. When the Operator selects numbers, do "When you convert existing tests" for these items only.
8. When the Operator cannot answer, change no existing test, because only the Operator selects the conversions. Give the list of step 5 in your report. Step 6 of "When the Operator asks for a test of a state that the public interface cannot produce" in `SKILL.md` gives the cases in which the Operator cannot answer.

## When you convert existing tests

Do these steps for the items that the Operator selects in "When the task ends". Also do these steps when the Operator tells you to convert or merge existing tests. When the Operator tells you to "convert all tests of this project", find each merge and each breach fix in all tests of the project. Find them as step 3 of "When the task ends" tells you. Then do these steps for all of them.

1. Run the tests of each test file that you will change. Record the number of cases that pass in each of these test files.
2. If a test fails, stop. Do not change a test. In the report, give each test that fails. A conversion starts from tests that pass. Then a failure after the conversion shows an error of the conversion.
3. For each merge, write one data-driven test with one row for each old test. Give each row a row name, as "When you name a row" in `SKILL.md` tells you. Then delete the old tests.
4. For each breach fix, rewrite or delete the test, as the fix of the item tells you.
5. Run the tests again. Make sure that all tests pass. For each test file that has only merges, make sure that the number of cases that pass is the same as in step 1. If the number is different, correct the merge.
6. In the report, give each merge with its old tests, its new data-driven test, and the number of cases before and after the merge. For each breach fix, give each case that you rewrote and each case that you deleted.
