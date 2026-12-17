# Research: unit tests in well-known PHP projects

Question ([issue #500](https://github.com/a1exk-dev/agent-context/issues/500)): What do the unit tests of well-known PHP projects show about test structure? Which rules of the `unit-testing` map do they confirm, contradict, or add?

Use: the rules of the planned `unit-testing` Skill. The decided rules are in [issue #493](https://github.com/a1exk-dev/agent-context/issues/493) (data-driven tests) and [issue #494](https://github.com/a1exk-dev/agent-context/issues/494) (which behavior a unit test checks).

Sources, read on 2026-12-17. Each source is a shallow clone at one commit. The research only read and searched the clones.

| Repository | Commit | `*Test.php` files |
| - | - | - |
| [symfony/symfony](https://github.com/symfony/symfony) | `d2db6e06fb3380ab73a7f79deced886a75171a61` | 3,156 |
| [laravel/framework](https://github.com/laravel/framework) | `3add6c500f8620159d74c6b0132cbdf32b832685` | 1,029 |
| [doctrine/orm](https://github.com/doctrine/orm) | `2153ccb10d3891fb2d8c25fab5c625b7621717bb` | 584 |

In the links, `S/` is `https://github.com/symfony/symfony/blob/d2db6e06fb3380ab73a7f79deced886a75171a61/src/Symfony/`, `L/` is `https://github.com/laravel/framework/blob/3add6c500f8620159d74c6b0132cbdf32b832685/`, and `D/` is `https://github.com/doctrine/orm/blob/2153ccb10d3891fb2d8c25fab5c625b7621717bb/`. All counts come from `grep` and scripts, so they are approximate.

## Summary

| Topic | Symfony | Laravel | Doctrine ORM |
| - | - | - | - |
| Test files with a data provider | about 37% | 116 of 1,029 (11%) | 60 of 584 (10%) |
| Provider form | `yield` 2,217, `return` 983 | `return` 142, `yield` 45 | `return` 47, `yield` 37 |
| Named rows (string keys) | about 50% | 96 of 187 (51%) | about 35 of 84 (42%) |
| Provider serves 2+ tests | 10% | 30 of 187 | 25 of 72 |
| Provider outside the test class | Abstract `*TestCase`, traits, `DataProviderExternal` (3), YAML fixtures | 1 trait, 1 abstract base | Never |
| Test body branches on a row field | 287 of 3,793 (7.6%) | 19 of 645 (3%) | about 10 of 154 |
| Separate value and error providers | Dominant (227 `Valid…`, 267 `Invalid…`) | Dominant | Dominant |
| Private access through reflection | About 150 lines in about 3,000 files | 31 files call protected methods | 9 files call protected methods, 13 read private state |
| Dependency failures through test doubles | 252 `willThrowException` | Common (`failedConnection`, `PDOException`) | Present (`commit` throws) |
| Written test rules | Almost none | None | Almost none |

None of the 3 projects has a written rule about data providers, branches in tests, or private access.

## Data-driven tests

- **Symfony** uses providers the most. `yield 'name' => [...]` is the most common form, for example `S/Component/TypeInfo/Tests/TypeResolver/PhpDocAwareReflectionTypeResolverTest.php#L77`.
- **Laravel** puts 375 of its 649 provider attributes in one file, `SupportCollectionTest.php`. Its `collectionClassProvider` supplies the class under test (`Collection` and `LazyCollection`), not input data: `L/tests/Support/SupportCollectionTest.php#L6605`.
- **Doctrine ORM** keeps every provider in the class of its tests. When 2 classes need the same rows, it copies the provider: compare `D/tests/Tests/ORM/Functional/PaginationTest.php#L980` and `D/tests/Tests/ORM/Functional/PaginatorRegressionTest.php#L173`.
- **Unnamed rows are about half of all rows in all 3 projects.** A failure in a list row reports only "data set #3". Example: `D/tests/Tests/ORM/Hydration/ObjectHydratorTest.php#L46`.

## Shared providers

- **Symfony** shares providers in 4 ways:
  - Abstract contract tests: the base class declares an abstract provider, and each implementation fills it. Example: `S/Component/Validator/Tests/Constraints/AbstractComparisonValidatorTestCase.php#L136` and `S/Component/Notifier/Test/TransportTestCase.php#L36`.
  - Traits, for example `S/Component/Validator/Tests/Constraints/ValidComparisonToValueTrait.php`.
  - `#[DataProviderExternal]`, 3 uses: `S/Component/Serializer/Tests/NameConverter/SnakeCaseToCamelCaseNameConverterTest.php#L32`.
  - Rows from fixture files: `S/Component/Yaml/Tests/ParserTest.php#L3396`.
- **Laravel** shares 2 providers. Both hold infrastructure variants, not domain data:
  - A trait: `redisDriverProvider` at `L/src/Illuminate/Foundation/Testing/Concerns/InteractsWithRedis.php#L129`.
  - An abstract base class: `L/tests/Integration/Mail/MailableTestCase.php#L48`.
- **Doctrine ORM** shares no provider.

## Branches on a row field

All 3 projects have a minority of tests that branch on a row flag. The flag usually selects the expectation:

- `if ($mustThrow) { $this->expectException(...) }`: `S/Component/HttpClient/Tests/NoPrivateNetworkHttpClientTest.php#L111`.
- `$expectedToFail ? $job->assertFailed() : $job->assertNotFailed()`: `L/tests/Integration/Queue/FailOnExceptionMiddlewareTest.php#L73`.
- `if ($expectDeprecation) { … } else { … }`: `D/tests/Tests/ORM/Mapping/OneToOneOwningSideMappingTest.php#L54`.

The dominant form in all 3 projects is 2 providers and 2 tests:

- `getValidEmails` and `getInvalidEmails`: `S/Component/Validator/Tests/Constraints/EmailValidatorTest.php#L63` and `#L125`.
- `validUuidList` and `invalidUuidList`: `L/tests/Support/SupportStrTest.php#L736` and `#L742`.
- `validResultSetProvider` and `invalidResultSetProvider`: `D/tests/Tests/ORM/Hydration/SingleScalarHydratorTest.php#L17` and `#L83`.

One branch is hard to avoid: a runner that reads an external compliance data set. Example: `S/Component/JsonPath/Tests/JsonPathComplianceTestSuiteTest.php#L32`.

## Public interface and impossible states

- **Calls to private or protected methods:**
  - `XmlValidator::hasMarkupDeclarations`: `S/Component/Validator/Tests/Constraints/XmlValidatorTest.php#L113`.
  - `baseVariables`: `L/tests/Database/DatabasePostgresSchemaStateTest.php#L17`.
  - `getInsertSQL`: `D/tests/Tests/ORM/Persisters/BasicEntityPersisterTypeValueSqlTest.php#L48`.
- **A test of a private method signature,** which tests the implementation, not the behavior: `L/tests/Foundation/FoundationViteFontsTest.php#L1015`.
- **A subclass of the class under test that exposes protected state:** `D/tests/Tests/Mocks/UnitOfWorkMock.php#L43-L59`, with 23 uses.
- **States that only reflection can make:** `S/Component/Tui/Tests/Terminal/TerminalTest.php#L413` sets the private `started` field and calls private methods.
- **Legitimate reflection, 2 cases:**
  - Reflection is the subject of the test. Example: the reflection-based TypeInfo, VarDumper, and Doctrine `ReflectionEmbeddedPropertyTest` tests.
  - The public interface includes a serialization format. `newInstanceWithoutConstructor()` plus `__unserialize($hostile)` reproduces a state that `unserialize()` can produce from untrusted input: `S/Component/Semaphore/Tests/KeyTest.php#L50`.

## Real dependency failures

All 3 projects test real dependency failures with test doubles:

- `TransportException('Connection refused.')`: `S/Component/Security/Http/Tests/Authenticator/Oidc/OidcClientTest.php#L173`.
- `PDOException('server has gone away')`: `L/tests/Database/DatabaseConnectionTest.php#L554`.
- `Connection::commit` and `rollBack` throw, and the test checks that the first exception stays as `getPrevious()`: `D/tests/Tests/ORM/UnitOfWorkTest.php#L675`.

Symfony documents `ClockMock` and `DnsMock` against "transient tests" ([PHPUnit Bridge docs](https://symfony.com/doc/current/components/phpunit_bridge.html)).

## Unit tests and integration tests

| Project | How it separates them |
| - | - |
| Symfony | One `Tests/` folder per package. `#[Group('integration')]`, `functional`, `time-sensitive`, `network` mark the kinds. An integration test skips itself when its service is absent (`S/Component/Cache/Tests/Adapter/RedisAdapterTest.php#L57`). |
| Laravel | `tests/Integration/` with Orchestra Testbench. Unit tests extend the plain PHPUnit `TestCase`. |
| Doctrine ORM | `tests/Tests/ORM/Functional/` (438 of 584 files) with `OrmFunctionalTestCase` and a real SQLite database. One test file per bug ticket in `Functional/Ticket`. |

## Rule candidates

| Candidate | Effect on a decided rule | Evidence |
| - | - | - |
| Value rows and error rows are 2 tests | Confirms #493 rule 2 | Dominant form in all 3 projects |
| Each row has a short name | Confirms #493 rule 3. The projects do it in only half of the providers, and unnamed rows give "data set #3" | All 3 projects |
| A provider stays in its class | Confirms #493 rule 5 for domain data. Contradicted for contract tests and infrastructure variants | Symfony `*TestCase`, Laravel `redisDriverProvider` |
| Allow a provider that supplies implementations of one interface | New | Laravel `collectionClassProvider`, Symfony contract tests |
| Name the forbidden forms of private access: reflection calls, reflection reads, a subclass that exposes internals | Adds detail to #494 rule 1 | Doctrine `UnitOfWorkMock`, Laravel `FoundationViteFontsTest` |
| Allow reflection when reflection or a serialization format is the public behavior | Adds an exception to #494 rules 1 and 2 | Symfony `KeyTest`, Doctrine `ReflectionEmbeddedPropertyTest` |
| Test real dependency failures with doubles that throw the real exception type | Confirms #494 rule 3 | All 3 projects |
| Split unit tests and integration tests by folder or group | New, relevant to [issue #495](https://github.com/a1exk-dev/agent-context/issues/495) | All 3 projects |
