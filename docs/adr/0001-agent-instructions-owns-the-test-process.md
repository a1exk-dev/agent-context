# The agent-instructions Skill owns the test process

The agent-instructions Skill writes temporary test cases for each edit, runs them with its own engine, and deletes them. A project keeps no test data for a Skill, and this repository keeps only unit tests of code. We chose this because the full matrix ran each stored test set for about 30 minutes after a change to one Skill, and because the test process works only while a project installs agent-instructions.

## Considered Options

- Stored test sets for each Skill, with a matrix that runs only the changed Skills: rejected, because the project still keeps the harness and the test data.
