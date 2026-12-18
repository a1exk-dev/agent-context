# Real dependencies

## Before you use this file

When "Before you write a test of a behavior that needs a real dependency" in `SKILL.md` of this skill tells you to read this file, read this file. If `SKILL.md` of this skill is not in your context window, read it before you use this file. `SKILL.md` defines the terms of this file.

## Before you write a test of a behavior that needs a real dependency

In these situations, only a real dependency shows the behavior. A unit test with a fake does not check that part of the behavior:

- The behavior depends on the database engine, for example its SQL dialect, its transactions, its schema changes, or its error codes.
- The behavior needs an external service that the machine of the agent can lack, for example a database server, Redis, or an identity provider.
- The behavior calls an external network.
- The behavior makes a state that the reset of the project between tests does not undo, for example a schema change or a global cache.

A real file system or a child process alone is not one of these situations. A unit test can use a real file system and a child process, so ask no question for them.

Before you write the tests of a behavior in one of these situations, do these steps:

1. If the project instructions tell when and where to write an integration test, obey these instructions. Do not do the next steps.
2. Find the existing integration tests of the project. Record their folder and their form, for example their base class, their file suffix, and their command.
3. Ask the Operator one question for all these behaviors of the task. In the question, name each behavior and its situation. Ask if you can write an integration test for the part that depends on the situation.
   - If the project has no integration tests, tell the Operator in the question. Also ask for the folder of the integration tests and for the service that they use. Write these items in the text of the question, not only in an answer option.
4. When the Operator says yes, write an integration test for the part that depends on the situation. Use the folder and the form of the existing integration tests, or the folder and the service that the Operator gave. Write unit tests with fakes for the other parts of the behavior.
5. When the Operator says no, write a unit test with a fake. In your report, name the part that no test checks, for example the SQL of an upsert.
6. In a no-answer situation, write unit tests with fakes for the parts of these behaviors that do not depend on the situation. Write no test for the part that depends on the situation. Do the other parts of the task. Give the question of step 3 in your report.
