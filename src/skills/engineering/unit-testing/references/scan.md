# Scan of the project files

When `SKILL.md` of this skill tells you to scan the project files, read this file. The scan is necessary in 2 situations. The unit-testing Policy has no `Test runners` Setting, or that Setting does not name the test runner of the task. If `SKILL.md` of this skill is not in your context window, read it before you use this file.

## When you scan the project files

1. Examine the project files for the signals in the Signals column of the runner table. One signal is sufficient.
2. Record the name in the Name column of each test runner that has a signal.

This is the runner table:

| Name | Signals | Runner reference file |
|---|---|---|
| `vitest` | `vitest` in `package.json`, a `vitest.config.*` file, a `vite.config.*` file with a `test` key, or an import from `vitest` | `references/vitest.md` |
| `jest` | `jest` in `package.json`, a `jest.config.*` file, or an import from `@jest/globals` | `references/jest.md` |
| `phpunit` | `phpunit/phpunit` in `composer.json`, a `phpunit.xml` or `phpunit.xml.dist` file, or a class that extends `PHPUnit\Framework\TestCase` | `references/phpunit.md` |
| `go` | A `go.mod` file, or a `_test.go` file that imports `testing` | `references/go.md` |
| `junit` | `org.junit.jupiter` or `junit-bom` in `pom.xml`, `build.gradle`, or `build.gradle.kts`, or an import from `org.junit.jupiter` | `references/junit.md` |
| `pytest` | `pytest` in `pyproject.toml`, `requirements.txt`, or `setup.cfg`, a `pytest.ini` or `conftest.py` file, or an import of `pytest` | `references/pytest.md` |

When the runner table does not give the test runner, examine the package manifest, the runner configuration file, and the imports of the existing tests. Read no runner reference file. Do the steps in "When the test runner has no runner reference file" in `SKILL.md`.
