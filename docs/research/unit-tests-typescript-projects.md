# Research: unit tests in well-known TypeScript projects

Question ([issue #501](https://github.com/a1exk-dev/agent-context/issues/501)): What do the unit tests of well-known TypeScript projects show about test structure? Which rules of the `unit-testing` map do they confirm, contradict, or add?

Use: the rules of the planned `unit-testing` Skill. The decided rules are in [issue #493](https://github.com/a1exk-dev/agent-context/issues/493) (data-driven tests) and [issue #494](https://github.com/a1exk-dev/agent-context/issues/494) (which behavior a unit test checks).

Sources, read on 2026-12-17. Each source is a shallow clone at one commit. The research only read and searched the clones.

| Repository | Commit | Runner | Scope of the scan |
| - | - | - | - |
| [microsoft/vscode](https://github.com/microsoft/vscode) | `3ee08a1400c505258a5c2d06afb0d4d5da09e181` | Mocha (`suite`/`test`), sinon | 1,193 `*.test.ts` files in `src/vs/base`, `src/vs/editor`, `src/vs/platform` |
| [angular/angular](https://github.com/angular/angular) | `c2a3c037abe9d18b07ab440381206740be69e6de` | Jasmine | 321 spec files in `core`, `common`, `forms`, `router` |
| [nestjs/nest](https://github.com/nestjs/nest) | `a68d0a05bb10203cd145a9c565df0afa69397a52` | Vitest 5.1.2 | 368 `packages/**/*.spec.ts` files |

In the links, `V/` is `https://github.com/microsoft/vscode/blob/3ee08a1400c505258a5c2d06afb0d4d5da09e181/`, `A/` is `https://github.com/angular/angular/blob/c2a3c037abe9d18b07ab440381206740be69e6de/`, and `N/` is `https://github.com/nestjs/nest/blob/a68d0a05bb10203cd145a9c565df0afa69397a52/`. All counts come from `grep` and scripts, so they are approximate. In VS Code, `src/vs/platform/agentHost` holds 613 of the 1,193 files and most of the newer patterns.

## Summary

| Topic | VS Code | Angular | NestJS |
| - | - | - | - |
| Data-driven forms | Loop with `test()` (about 1,400 loops), helper `assertX(input, expected)`, one `deepStrictEqual` over mapped cases | About 33 loops with `it()`, local helpers | 402 `it.each`/`describe.each` blocks (about 6% of tests) |
| Row names | `name` field or the value in a template title | The value in a template title | `%s` with the value, or `$name` from a `name` field |
| Row tables outside the `describe` | Never. 2 files copy one table | Never | Never |
| Test body branches on a row field | Yes, for example `if (scenario.succeeds)` | Yes, for example `if (settlement === 'resolve')` | 15 of 402 blocks |
| Access to private members | 1,257 bracket accesses in 29 files, mostly in legacy `agentHost` tests | 347 `as any)` casts, 1,327 `ɵ` symbols | 334 `(x as any).member`, 258 calls to `obj['method'](` |
| Written rule against private access | Yes: a lint rule and the Copilot instructions | Only for app authors | No |
| Dependency failures through fakes | Common | Common | Common |
| Unit and integration split | File suffix `*.integrationTest.ts` | Folders, one runner | Folders and separate Vitest configs |

## Data-driven tests

- **VS Code** has 3 forms:
  - A loop over rows that calls `test()`. Rows have a `name` field: `V/src/vs/platform/url/test/common/urlPathNormalization.test.ts#L15-L22`, used at `#L147-L148`.
  - A helper that one test calls many times, with no row names. `filterOk` has 91 calls: `V/src/vs/base/test/common/filters.test.ts#L9-L19`.
  - One `assert.deepStrictEqual` over the mapped cases, 672 occurrences in 232 files: `V/src/vs/platform/url/test/common/urlPathNormalization.test.ts#L24-L39`. The written guideline prefers it: "Prefer one snapshot-style `assert.deepStrictEqual`" (`V/.github/copilot-instructions.md#L178`).
- **Angular** has no `.each` in Jasmine. It loops over an inline array and names each test with the value: `A/packages/core/test/sanitization/url_sanitizer_spec.ts#L31-L53`. The invalid-URL table copies the title "valid" by mistake (`#L70-L71`). A name made from the input can be wrong, and no tool catches it.
- **NestJS** uses `it.each`. When a row has 2 or more fields, it gives the row a `name` field and puts `$name` in the title: `N/packages/platform-node/test/body-parser/body-parser.spec.ts#L287`.
- **Whole-suite parameters:** Angular runs its full router integration suite for each browser API: `A/packages/router/test/integration/integration.spec.ts#L70-L71`.

## Where row tables live

All 3 projects keep each row table in its `describe` or `suite` block. VS Code copies the `traversalCases` table into 2 files instead of sharing it:

- `V/src/vs/platform/url/test/common/urlPathNormalization.test.ts#L15`
- `V/src/vs/platform/url/test/common/urlApprovalPaths.test.ts#L16`

Shared test files hold fakes, fixtures, and builders, not row tables. Examples:

- `N/packages/core/test/utils/noop-adapter.ts#L5`
- `A/packages/router/test/integration/integration_helpers.ts#L29`

## Branches on a row field

- **VS Code:** rows with `succeeds` and `expectedError` fields, and `if (scenario.succeeds) … else assert.rejects(…)`: `V/src/vs/platform/agentHost/test/node/copilotAgent.test.ts#L2797-L2860`. The opposite form is also present, an error table with its own loop: `V/src/vs/platform/remote/test/electron-browser/electronRemoteResourceLoader.test.ts#L202-L212`.
- **Angular:** a loop over `['resolve','reject']` with `if (settlement === 'resolve')`: `A/packages/core/test/resource/resource_spec.ts#L494-L523`. An assertion runs for one row only: `A/packages/router/test/integration/navigation.spec.ts#L400-L402`.
- **NestJS:** a 3-way branch with different assertions in each arm: `N/packages/microservices/test/client/client-tcp-tls.spec.ts#L166-L210`. A ternary in the expected value: `N/packages/platform-node/test/body-parser/body-parser.spec.ts#L294`.
- **NestJS also splits value rows and negative rows** into 2 tables: `N/packages/platform-node/test/router/utils.spec.ts#L52-L73`.

## Public interface and impossible states

- **VS Code forbids private access with lint:**
  - `local/code-no-bracket-notation-for-identifiers` blocks `obj['_private']`: `V/.eslint-plugin-local/code-no-bracket-notation-for-identifiers.ts#L10`. Its legacy allowlist says "DO NOT ADD NEW ENTRIES": `V/.eslint-allowed-bracket-notation-files#L6`.
  - `local/code-no-any-casts` warns on each cast to `any`: `V/eslint.config.js#L112`.
  - "Do not … use `any` casts to install fakes in tests. Instead, make the dependency injectable": `V/.github/copilot-instructions.md#L179`.
- **Angular** tests its internals directly, for example the private `_sanitizeUrl` (`A/packages/core/test/sanitization/url_sanitizer_spec.ts#L9`). For app authors, its guide says the opposite: "When testing a component, only the service's public API should matter" (`A/adev/src/content/guide/testing/components-scenarios.md#L309`).
- **States that only a private write can make:**
  - `(errorHandler as any)._console = logger`: `A/packages/core/test/error_handler_spec.ts#L29`. Injection of `Console` is the clean form.
  - A `private readonly Map` replaced by an array: `N/packages/websockets/test/container.spec.ts#L42`.
  - `agent['_activated'] = true`: `V/src/vs/platform/agentHost/test/node/codex/codexPrewarmEviction.test.ts#L331`.
- **A private write that the public interface can do:** `client['noAssert'] = false` (`N/packages/microservices/test/client/client-rmq.spec.ts#L757`), where the constructor option `noAssert` sets the same field.

## Real dependency failures

All 3 projects use fakes that send the failures of the real dependency:

- A file system subclass that throws `NoPermissions`: `V/src/vs/platform/windows/test/electron-main/folderLocationsMainService.test.ts#L18-L22`.
- An XHR fake with timeout, error, and abort events: `A/packages/common/http/test/xhr_mock.ts#L131-L150`, used at `A/packages/common/http/test/xhr_spec.ts#L200-L211`.
- HTTP 500 through `HttpTestingController`: `A/packages/common/http/test/client_spec.ts#L388-L393`.
- A socket that emits `read ECONNRESET`: `N/packages/platform-ws/test/ws-adapter.spec.ts#L847`.
- Virtual time for timeouts: VS Code `runWithFakedTimers` in 115 files, NestJS `vi.useFakeTimers` in 12 files.

## Other practices

- **Leak check:** VS Code calls `ensureNoDisposablesAreLeakedInTestSuite()` in 1,191 of 1,193 files. A lint rule with an autofix requires it: `V/eslint.config.js#L902-L910`.
- **Test names:** Angular writes "a sentence, often of the form 'it should…'" (`A/contributing-docs/coding-standards.md#L257-L282`). 92% of NestJS titles and 84% of Angular titles start with "should". VS Code titles are behavior phrases, for example "rejects" and "keeps".
- **Global flags:** Angular tests change `ngDevMode` and restore it by hand: `A/packages/core/test/linker/security_integration_spec.ts#L176-L209`.

## Unit tests and integration tests

| Project | How it separates them |
| - | - |
| VS Code | `*.test.ts` for unit tests, `*.integrationTest.ts` for tests with real external APIs (`V/.github/instructions/writing-tests.instructions.md#L12-L16`) |
| Angular | Folders, for example `core/test/render3` for internals and `core/test/acceptance` for behavior through TestBed. One runner for all |
| NestJS | `packages/*/test` for unit tests, `integration/<feature>/e2e` with Docker, and 2 Vitest configs (`N/vitest.config.mts#L50`, `N/vitest.config.integration.mts#L50`) |

## Rule candidates

| Candidate | Effect on a decided rule | Evidence |
| - | - | - |
| Value rows and error rows are 2 tests | Confirms #493 rule 2 | NestJS `utils.spec.ts`, VS Code `electronRemoteResourceLoader.test.ts`. The counter-examples (`if (scenario.succeeds)`) are the anti-pattern |
| Each row has a short name from a separate `name` field, not only from the input | Sharpens #493 rule 3 | NestJS `$name`, Angular "valid" copy error |
| Allow one assertion over a mapped case list when the cases need no separate names | Contradicts #493 rule 3 | VS Code guideline and 232 files |
| A row table stays in its `describe` block | Confirms #493 rule 5 | All 3 projects. VS Code copies a table instead of sharing it |
| Shared files can hold fakes and fixtures, never rows | Adds detail to #493 rule 5 | All 3 projects |
| Allow a branch in setup for a whole-suite parameter, never in an assertion | Exception to #493 rule 2 | Angular `browserAPI` |
| Make a dependency injectable instead of writing a private field | Adds the positive form to #494 rule 1 | VS Code guideline, Angular `_console` |
| Set a state through the public input when the public interface can make it | Adds detail to #494 rule 1 | NestJS `noAssert` |
| Fakes send each failure of the real dependency, with fake time for timeouts | Confirms #494 rule 3 | All 3 projects |
| Separate unit tests and integration tests by file suffix or folder | New, relevant to [issue #495](https://github.com/a1exk-dev/agent-context/issues/495) | All 3 projects |
| Check that a suite disposes what it creates | New, runner-specific | VS Code leak check |
