# New unit-testing Policy and new Settings

## Before you use this file

When "When you read the unit-testing Policy" in `SKILL.md` of this skill tells you to read this file, read it. If `SKILL.md` of this skill is not in your context window, read it before you use this file. The section "When you read the unit-testing Policy" in `SKILL.md` gives the Setting table and the default unit-testing Policy.

## When you ask a question in this file

- Ask only one question in each tool call, because one answer can change the next question.
- Give the default value as the first option. Tell the Operator that the default value is the recommended option.
- When the Operator does not answer a question of this file, read step 6 of "When the Operator asks for a test of a state that the public interface cannot produce" in `SKILL.md`. That step gives the situations in which the Operator cannot answer. Then do the step for the situation in which the Operator cannot answer. This step is in the section of this file that gives the question.

## When the unit-testing Policy is not there

1. Scan the project files. Record each test runner that the scan finds. Also record a different test runner that the tests of the task use, for example `mocha`.
2. If you record no test runner, stop. Do not change a file. In the report, tell that the project has no test runner. Also tell that this skill does not set up a test runner.
3. Find the answers for the new unit-testing Policy in the prompt. The prompt can tell you to "use the default unit testing policy". The prompt can also give a value for each name in the table.
4. If the prompt gives one of these answers, go to step 8. Do not ask a question, because the prompt gives the answers.
5. Make a code block of the default unit-testing Policy. Use the test runners of step 1 as the scan result. Do not write a file in this step.
6. Ask the Operator one question with the options `Use defaults` and `Choose each setting`. Put the code block of step 5 in the text of the question, before the options. Then the Operator can examine the default values before the answer. Give `Use defaults` as the first option. Tell the Operator that `Use defaults` is the recommended option.

   When the Operator cannot answer in steps 6 to 8, do not write the unit-testing Policy. Only the Operator confirms the values of a new unit-testing Policy. Do the task with the default value of each Setting: the test runners of step 1 and `on`. In the report, give the code block of step 5 as the proposed unit-testing Policy. Tell the Operator to confirm it, or to say "use the default unit testing policy".
7. When the Operator answers `Choose each setting`, ask one question for each name in the table, in the sequence of the table. For `Test runners`, give the test runners of step 1 as the first option. The Operator can also give a different list as text. For `Convert existing proposal`, give the options `on` and `off`.
8. Make sure that each name in the table has a value from the Values column. The answer `Use defaults` and the words "use the default unit testing policy" give the default values. If a name has no value, or its value is not in that column, ask the question of step 7 for that name.
9. If the folder `docs/agents/` is not there, make the folder.
10. When the Operator or the prompt gave the values of step 8, write the unit-testing Policy. Write the title `# Unit testing policy`, a blank line, and one Setting for each name in the sequence of the table. Use the values of step 8.
11. In the report, give the path of the new unit-testing Policy. Then do the task with the new unit-testing Policy.

## When a Setting is not in the unit-testing Policy

When the unit-testing Policy has no incorrect line and a name in the table has no Setting, do these steps:

1. For each name that has no Setting, ask the Operator one question. For `Test runners`, scan the project files first. Then give the test runners that the scan finds as the first option. For `Convert existing proposal`, give the options `on` and `off`.
2. When the Operator cannot answer, do not change the unit-testing Policy. Do the task with the default value. The default value of `Convert existing proposal` is `on`. In the report, give each Setting that you propose to add.
3. Add one Setting for each answer to the unit-testing Policy, in the sequence of the table. Do not change the other lines, because the Operator wrote them.
4. In the report, give each Setting that you added. Then do the task with the changed unit-testing Policy.

## When the Test runners Setting does not name the test runner of the task

1. Scan the project files. Record each test runner that the scan finds and that the `Test runners` Setting does not name.
2. Ask the Operator one question with the options `Add to the Setting` and `Keep the Setting`. In the text of the question, give the `Test runners` Setting with the test runners of step 1 at its end. Give `Add to the Setting` as the first option. Tell the Operator that `Add to the Setting` is the recommended option.
3. When the Operator answers `Add to the Setting`, change only the `Test runners` Setting. Add the test runners of step 1 at its end. In the report, give the changed Setting.
4. When the Operator answers `Keep the Setting`, do not change the unit-testing Policy.
5. When the Operator cannot answer, do not change the unit-testing Policy. In the report, give the changed Setting of step 2 as a proposal.
6. Do the task with the test runner of the test files of the task.
