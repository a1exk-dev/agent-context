# Research: integration tests in popular CMS and CRM projects

Question ([issue #502](https://github.com/a1exk-dev/agent-context/issues/502)): How do popular open-source CMS and CRM projects use integration tests, and which database do these tests use?

Use: the situations in which the agent of the planned `unit-testing` Skill asks the Operator about an integration test ([issue #495](https://github.com/a1exk-dev/agent-context/issues/495)).

Sources, read on 2026-12-17. Each source is a shallow clone at one commit. The research only read and searched the clones.

| Repository | Kind | Branch | Commit |
| - | - | - | - |
| [WordPress/wordpress-develop](https://github.com/WordPress/wordpress-develop) | CMS | `trunk` | `6574d5fa5510134a5d11b44bba66d8aa6d9498fb` |
| [drupal/drupal](https://github.com/drupal/drupal) | CMS | `main` | `6d60e692d4311b95d6b89eb9732de010b20267bb` |
| [strapi/strapi](https://github.com/strapi/strapi) | CMS | `develop` | `466726f5ce1a19d7d3c9f2dc81c3597cf5552ea9` |
| [twentyhq/twenty](https://github.com/twentyhq/twenty) | CRM | `main` | `cd35e15880e33b6ec11aa30d2b15c0a3628b72d2` |
| [espocrm/espocrm](https://github.com/espocrm/espocrm) | CRM | `master` | `a8cc77773e0f963c72c85888eebbf82730bde92d` |
| [salesagility/SuiteCRM-Core](https://github.com/salesagility/SuiteCRM-Core) | CRM | `hotfix` | `7c7a930bc69ed27bb5fe60992092fc5676cf83d0` |

The EspoCRM test guide is in a separate repository: [espocrm/documentation](https://github.com/espocrm/documentation) at commit `de9b8baf35863ce8241af7072323a40c47768f2d`.

In the links, each prefix stands for `https://github.com/<repository>/blob/<commit>/` of the table above:

- `W/` is WordPress, `D/` is Drupal, `S/` is Strapi.
- `T/` is Twenty, `E/` is EspoCRM, `C/` is SuiteCRM-Core.
- `ED/` is `https://github.com/espocrm/documentation/blob/de9b8baf35863ce8241af7072323a40c47768f2d/`.

All counts come from `find` and `grep`, so they are approximate.

## Summary

| Topic | WordPress | Drupal | Strapi | Twenty | EspoCRM | SuiteCRM-Core |
| - | - | - | - | - | - | - |
| Split | None: all PHPUnit tests use the database | 5 suites: unit, kernel, functional, functional-javascript, build | `__tests__/` unit tests, `tests-next/` API, CLI, and UI suites | `*.spec.ts` and `*.integration-spec.ts` | `tests/unit` and `tests/integration` | Codeception suites: unit, api, acceptance, functional |
| Test files | 1,682 files, all on the database | 879 unit, 1,448 kernel, 1,323 functional, 227 JavaScript, 16 build | About 1,541 unit, 383 API, 12 CLI, 137 UI | 2,303 unit, 1,283 integration | 246 unit, 137 integration | 60 unit, 2 API, 1 acceptance |
| Database | MySQL or MariaDB server | MySQL by default. SQLite, PostgreSQL, MariaDB as options | SQLite by default. PostgreSQL and MySQL as options | PostgreSQL 18, Redis, ClickHouse | MySQL 8.4 or PostgreSQL 17 | MySQL (in `.env.test`) |
| Reset between tests | Transaction rollback, temporary tables | New table prefix per test, tables dropped after it | New database per test file | One reset per run, tests clean up after themselves | Transaction rollback, full reinstall after a test that opts out | No reset in the repository |
| CI on each pull request | Yes, reduced matrix | Yes, MySQL 8.4. Other databases are manual jobs | Yes, on SQLite, PostgreSQL, and MySQL | Yes, 24 shards | No: daily schedule only | No CI workflow in the repository |
| Database absent | Run stops with an error | Test throws an exception | Run fails | Run fails | Test throws an exception | Not stated |
| Other service absent | `external-http` group excluded by default | Driver-specific tests skip | Database-specific tests skip | Suites without their service or secret are left out | Not stated | Not stated |

## The split of unit tests and integration tests

- **WordPress** has no split. No test class extends the plain PHPUnit `TestCase`. Each test extends `WP_UnitTestCase`, and its `set_up` starts a database transaction: `W/tests/phpunit/includes/abstract-testcase.php#L282`.
- **Drupal** has 5 PHPUnit suites, which `D/core/phpunit.xml.dist#L104` and the lines after it declare. Unit tests are about 23% of the PHPUnit test files.
  - `UnitTestCase` is the base for unit tests: `D/core/tests/Drupal/Tests/UnitTestCase.php#L21`.
  - `KernelTestBase` calls itself the "Base class for functional integration tests": `D/core/tests/Drupal/KernelTests/KernelTestBase.php#L52`.
- **Strapi** keeps unit tests in `__tests__/` folders of each package. The integration suites are in `tests-next/`, with the suffixes `*.api-test.ts`, `*.cli-test.ts`, and `*.ui-test.ts`: `S/AGENTS.md#L127` and `S/AGENTS.md#L154`.
- **Twenty** keeps unit tests next to the code as `*.spec.ts`. The integration tests are in `packages/twenty-server/test/integration/`, and Jest selects them by the suffix `*.integration-spec.ts`: `T/packages/twenty-server/jest-integration.config.ts#L42`.
- **EspoCRM** has 2 PHPUnit suites, and `unit` is the default suite: `E/phpunit.xml#L3`. Integration tests extend `BaseTestCase`: `E/tests/integration/Core/BaseTestCase.php#L67`.
- **SuiteCRM-Core** has a Codeception suite named `unit`. The configuration says that the suite is "for unit or integration tests": `C/tests/unit.suite.dist.yml#L3`.
  - 47 of its 60 test files read the legacy application in `public/legacy`. `LegacyHandler::init` loads `include/entryPoint.php` from that application: `C/core/backend/Engine/LegacyHandler/LegacyHandler.php#L149`.
  - The `functional` folder has no tests. The 2 API tests send requests to a running instance with credentials from the suite configuration: `C/tests/api.suite.dist.yml`.

## What an integration test checks

| Project | Behavior that the integration test checks and the unit test does not check |
| - | - |
| WordPress | All behavior goes through the real MySQL database, because the project has no other kind of PHPUnit test. |
| Drupal | Integrations with "many dependencies on parts of Drupal which can't or shouldn't be mocked": services, hooks, and the database. `D/core/tests/Drupal/KernelTests/KernelTestBase.php#L62-L72` |
| Strapi | The behavior of a real Strapi server through HTTP or the CLI. "Drive Strapi from outside" and "No in-process Strapi in a test": `S/.ai/skills/test-suites/SKILL.md#L21`. |
| Twenty | GraphQL and REST requests against a running server and a seeded workspace. Real PostgreSQL error codes, for example `T/packages/twenty-server/test/integration/twenty-orm/transient-database-error-mapping.integration-spec.ts`. |
| EspoCRM | The ORM, record services, and schema changes on a real database, for example `E/tests/integration/Espo/ORM/TransactionManagerTest.php`. |
| SuiteCRM-Core | Record creation through the V4 and V8 APIs of a running instance: `C/tests/api/v8/V8ApiAccountsCest.php`. |

Some behavior is different on each database engine. The Strapi guide says: "SQLite serializes queries, not requests, so a race test that passes on SQLite says nothing about Postgres or MySQL": `S/tests-next/api/README.md#L277`.

## The test database

### Engine and location

- **WordPress** uses a MySQL or MariaDB server. The local Docker environment starts the server image `${LOCAL_DB_TYPE-mysql}`: `W/docker-compose.yml#L90`.
- **Drupal** reads the database URL from `SIMPLETEST_DB`: `D/core/tests/README.md#L31`. CI uses MySQL 8.4 by default: `D/.gitlab-ci.yml#L80`. SQLite 3 and PostgreSQL 18 jobs also exist: `D/.gitlab-ci.yml#L530-L537`.
- **Strapi** uses a SQLite file by default. `TESTS_DATABASE=postgres` or `mysql` uses a database server, which `docker-compose.dev.yml` starts: `S/tests-next/README.md#L38`.
- **Twenty** uses PostgreSQL and Redis: `T/packages/twenty-server/.env.test#L1`. CI adds ClickHouse: `T/.github/workflows/ci-server-integration-test.yaml#L89-L105`.
- **EspoCRM** uses MySQL by default, and `TEST_DATABASE_PLATFORM` selects PostgreSQL: `E/tests/integration/config-env.php#L32`.
- **SuiteCRM-Core** gives a MySQL URL in `C/.env.test`.

None of the 6 projects uses an in-memory database by default.

### Reset between tests

- **WordPress** rolls back a transaction after each test: `W/tests/phpunit/includes/abstract-testcase.php#L353`. A filter changes `CREATE TABLE` into `CREATE TEMPORARY TABLE` during a test: `W/tests/phpunit/includes/abstract-testcase.php#L785`. The installer drops all tables once before the run: `W/tests/phpunit/includes/install.php#L68`.
- **Drupal** gives each test a new table prefix: `D/core/tests/Drupal/KernelTests/KernelTestBase.php#L338`. After the test, Drupal drops all tables with that prefix: `D/core/tests/Drupal/KernelTests/KernelTestBase.php#L900`.
- **Strapi** starts "one instance per file on an empty database": `S/tests-next/README.md#L47`. `resetDatabase` deletes the SQLite file, or drops and creates the server database: `S/tests-next/shared/src/db/database.ts#L128`.
- **Twenty** resets and seeds the database once before the run: `T/packages/twenty-server/project.json#L45`. Each test file cleans up its own records. A hook waits for all queued jobs after each test: `T/packages/twenty-server/test/integration/utils/setup-wait-for-all-jobs-between-tests.ts#L12`.
- **EspoCRM** rolls back a transaction after each test: `E/tests/integration/Core/BaseTestCase.php#L308`.
  - A test that changes the schema opts out with `#[NoTransaction]`: `E/tests/integration/Core/NoTransaction.php#L35`. 19 test files use it.
  - After such a test, the next test drops all tables and installs EspoCRM again: `E/tests/integration/Core/Tester.php#L393`.

## How a contributor runs the tests, and what CI runs

| Project | Local command | CI on each pull request |
| - | - | - |
| WordPress | `npm run test:php` in the Docker environment: `W/package.json#L151` | Yes: `W/.github/workflows/phpunit-tests.yml#L10`. A reduced MySQL and MariaDB matrix. The label `Full PHPUnit Matrix` adds all versions: `W/tests/phpunit/README.md#L15` |
| Drupal | `./vendor/bin/phpunit -c <file> --testsuite kernel`, with `SIMPLETEST_DB` set: `D/core/tests/README.md#L69` | Yes, kernel and functional on MySQL 8.4: `D/.gitlab-ci.yml#L220-L224` and `D/.gitlab-ci.yml#L331`. Other databases are manual jobs: `D/.gitlab-ci.yml#L274-L279` |
| Strapi | `yarn build`, then `yarn workspace @strapi/tests-api test`: `S/CONTRIBUTING.md#L151` | Yes, on SQLite, PostgreSQL, and MySQL: `S/.github/workflows/tests.yml#L557-L568`. Enterprise tests run only for pull requests from the repository, because they need the license secret: `S/.github/workflows/tests.yml#L567` |
| Twenty | `npx nx run twenty-server:test:integration:with-db-reset`: `T/AGENTS.md#L42` | Yes, in 24 shards: `T/.github/workflows/ci-server.yaml#L293` and `T/.github/workflows/ci-server-integration-test.yaml#L86` |
| EspoCRM | Create a database and `tests/integration/config.php`, run `npm run build-test`, then `vendor/bin/phpunit tests/integration`: `ED/docs/development/tests.md` | No. Pull requests run only the unit tests: `E/.github/workflows/test.yml#L57`. Integration tests run daily on MySQL and PostgreSQL: `E/.github/workflows/test-integration.yml#L5` and `E/.github/workflows/test-integration-pg.yml#L5` |
| SuiteCRM-Core | `tests/runtests.sh` runs `codecept`: `C/tests/runtests.sh` | No CI workflow in the repository |

## When the database or a different service is absent

The 6 projects stop a run with an error when the database is absent. They skip only tests for a different engine or an optional service.

- **The database is absent.** The run fails:
  - WordPress: "wp-tests-config.php is missing!", then exit 1: `W/tests/phpunit/includes/bootstrap.php#L26`.
  - Drupal: "There is no database connection so no tests can be run": `D/core/tests/Drupal/KernelTests/KernelTestBase.php#L582`.
  - EspoCRM: "Espo build is not found. Run `npm run build-test`.": `E/tests/integration/Core/Tester.php#L281`.
  - Strapi: "A test that needs one the instance doesn't have **fails**, it doesn't skip": `S/tests-next/README.md#L146`.
- **The test needs a different database engine.** The test skips:
  - Drupal: `DriverSpecificKernelTestBase` skips on a different driver: `D/core/tests/Drupal/KernelTests/Core/Database/DriverSpecificKernelTestBase.php#L45`.
  - Strapi: `describe.skipIf(databaseFromEnv().client !== 'postgres')`: `S/tests-next/api/README.md#L253`.
- **The test needs an optional service or a secret.** The configuration leaves the test out:
  - Twenty leaves out the billing, audit, and SSO folders when their service or secret is absent: `T/packages/twenty-server/jest-integration.config.ts#L35-L41`. In CI, a missing SSO secret fails "loudly", except on fork pull requests: `T/packages/twenty-server/jest-integration.config.ts#L17`.
  - WordPress skips the HTTP transport tests when the host prohibits a local port and `WP_TESTS_SKIP_HTTP_LOOPBACK=1` is set: `W/tests/phpunit/README.md#L11`.
- **The test calls an external network.** The projects block the call unless the test opts in:
  - WordPress excludes the group `external-http` by default: `W/tests/phpunit/includes/bootstrap.php#L440`. A test outside that group fails when it makes an external HTTP request: `W/tests/phpunit/includes/abstract-testcase.php#L1010`.
  - Twenty fails each unmocked HTTP request: `T/packages/twenty-server/test/integration/utils/http-mock.util.ts#L40`.

## Comparison with issue #495

Issue #495 lists a real file system, a database, a network call, and a child process as example situations. The 6 projects confirm a database and a network call. Strapi also runs the CLI as a child process: `S/.ai/skills/test-suites/SKILL.md#L21`. No project treats a real file system alone as a reason for an integration test.

Strapi gives its agents a rule for a test that the harness cannot support: "a ui spec that needs one stops there, tell the user": `S/.ai/skills/test-suites/SKILL.md#L23`. The Strapi migration checklist also tells the author to "say which ones only CI ran": `S/tests-next/api/README.md#L326`.

## Candidates: when the agent asks the Operator

| Candidate situation | What the agent asks | Evidence |
| - | - | - |
| The behavior depends on the database engine: SQL dialect, transactions, schema changes, races, or engine error codes | Write an integration test on the real engine, or keep only the unit test with a test double? | Drupal `DriverSpecificKernelTestBase`, Strapi race note, Twenty `transient-database-error-mapping`, EspoCRM `#[NoTransaction]` |
| The test needs a service that the machine of the agent can lack: a database server, Redis, ClickHouse, a license, or an identity provider | Start the service and run the test here, or write the test and let CI run it? | Twenty `testPathIgnorePatterns`, Strapi license secret, WordPress `WP_TESTS_SKIP_HTTP_LOOPBACK` |
| The test changes state that the reset of the project does not undo: the schema, files, or a global cache | Accept a slower test with a full reset? | EspoCRM `#[NoTransaction]` and reinstall, Strapi "A restore only resets the database" (`S/tests-next/README.md#L60`) |
| The test calls an external network | Put the test in the opt-in group, or replace the call with a mock? | WordPress `external-http`, Twenty `onUnhandledRequest: 'error'` |
| The project has no integration suite, or CI does not run the suite on pull requests | Add a suite, or accept a test that only a manual or scheduled run executes? | SuiteCRM-Core (no CI, empty `functional` folder), EspoCRM (daily only), Drupal (manual jobs for other databases) |
| The harness of the project cannot support the test | Stop and tell the Operator, as Strapi tells its agents | `S/.ai/skills/test-suites/SKILL.md#L23` |

Candidate for no question: the project instructions already give the place and the form of each integration test. Strapi says "Every new API or E2E test goes in `tests-next/`" (`S/AGENTS.md#L125`). The Twenty agent instructions give the integration command (`T/AGENTS.md#L42`).
