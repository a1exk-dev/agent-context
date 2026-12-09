# Research: can the test engine run with `node` and only `node:` built-ins?

Question (issue #376, map #375): Can the test engine of `tests/skills/` run with `node` and only `node:` built-ins, as the `MEMORY.md` entry "A Skill can ship a script for countable checks" requires? Find each Bun API use and each import that is not `node:` and not a relative file. Give a `node:` replacement for Node.js 22.18 or later. Find each TypeScript form that Node.js type stripping does not run. Give the line count of the engine without the tests.

Use: the decision to move the test process into the agent-instructions Skill (#375).

Scope: the test engine is `tests/skills/platform/*.ts`, `tests/skills/run-matrix.ts`, and the `run-evals.ts`, `run-load-test.ts`, and `eval-lib.ts` files of each test set. A second table gives the other non-test `.ts` files of each test set, because a later decision can put them in the engine. No count includes a `*.test.ts` file.

Sources, read on 2026-12-09:

- Code: `develop` at commit `829b189`. Each `file:line` below is relative to `tests/skills/`.
- Node.js docs (v26.15.0, with the history of each API): [Modules: TypeScript](https://nodejs.org/api/typescript.html), [ECMAScript modules](https://nodejs.org/api/esm.html) (`import.meta`), [Child process](https://nodejs.org/api/child_process.html), [File system](https://nodejs.org/api/fs.html), [Util](https://nodejs.org/api/util.html) (`parseArgs`), [Timers](https://nodejs.org/api/timers.html) (Timers Promises API), [Net](https://nodejs.org/api/net.html), [Stream](https://nodejs.org/api/stream.html) (`Readable.toWeb`), [SQLite](https://nodejs.org/api/sqlite.html), [Deprecations](https://nodejs.org/api/deprecations.html) (DEP0210).
- Local runs on Linux x64: Node 22.18.0 (official binary from `nodejs.org/dist`), Bun 1.4.4.

## Result

Yes, with 23 replacements in 7 files. 21 of them are run-time Bun calls or imports. 2 are type-only imports from `"bun"`. Each replacement has a `node:` built-in in Node.js 22.18.

- The engine has 7,485 lines in 30 files, without the tests.
- No engine file uses a TypeScript form that type stripping refuses. Node.js 22.18.0 loads each of the 45 files after one change: `bun:sqlite` to `node:sqlite`.
- `import.meta.main` exists in Node.js 22.18.0. So the main guard of each runner needs no change.
- The 15 other non-test files (5,447 lines) use no Bun API. The engine already imports 8 of them.
- The replacements also run on Bun 1.4.4. So `bun --bun vitest` in the check container can keep the same files.

## 1. Bun APIs and imports that are not `node:` in the engine

Each line below is a run-time use, except the 2 type-only imports. "Replacement" names the Node.js API. Section 3 gives the source of each replacement.

| File:line | Bun use | What the code does | Replacement in Node.js 22.18 |
| - | - | - | - |
| `platform/lib.ts:8` | `import type { SpawnOptions } from "bun"` | Types of `spawnTimed` | `import type { SpawnOptions } from "node:child_process"`. Type stripping erases the line now, so the line runs. Only `tsc` needs the change. |
| `platform/lib.ts:105` | `Bun.spawn(cmd, options)` in `spawnTimed` | Starts the agent CLI with pipes and a timeout | `spawn(cmd[0], cmd.slice(1), { cwd, env, stdio })` from `node:child_process`. Replace `proc.exited` (`lib.ts:111`) with `once(proc, "exit")` from `node:events`. `proc.kill()` and `proc.exitCode` keep their names. |
| `platform/lib.ts:120` | ``Bun.$`git ${args}`.cwd(cwd).quiet().text()`` | Runs Git and gives stdout. Throws on a non-zero exit. | `promisify(execFile)("git", args, { cwd, maxBuffer })` and `.stdout`. The promise rejects on a non-zero exit. Set `maxBuffer`, because the default is 1 MiB. |
| `run-matrix.ts:401` | `Bun.spawn([process.execPath, ...step.args], { stdout: log, stderr: log })` | Runs each runner of the matrix, with the output in a log file | `spawn(process.execPath, step.args, { stdio: ["ignore", log, log] })`. An integer in `stdio` is an open file descriptor. Replace `proc.exited` (`:406`) with `once(proc, "exit")`. |
| `platform/claude.ts:275` | `Bun.spawnSync(["security", ...])` | Reads the macOS keychain login | `spawnSync("security", [...])`. Read `.status`, not `.exitCode`. |
| `platform/claude.ts:340` | `Bun.spawnSync(["claude", "auth", "status"], ...)` | Checks the Claude login | `spawnSync("claude", ["auth", "status"], { env, cwd, stdio: ["ignore", "pipe", "pipe"] })` |
| `platform/codex.ts:629` | `Bun.spawnSync(["codex", "login", "status"], ...)` | Checks the Codex login | `spawnSync("codex", ["login", "status"], ...)`. Read `.status`. |
| `platform/opencode.ts:12` | `import { Database } from "bun:sqlite"` | Reads the model of a session from the OpenCode database (`:306-330`) | `import { DatabaseSync } from "node:sqlite"`. Write `new DatabaseSync(path, { readOnly: true })` and `db.prepare(sql).get(id)` in place of `db.query(sql).get(id)`. |
| `platform/opencode.ts:17` | `import type { Subprocess } from "bun"` | Type of `Server.proc` | `import type { ChildProcess } from "node:child_process"`. Only `tsc` needs the change. |
| `platform/opencode.ts:455` | `Bun.spawnSync(["opencode", "auth", "export"], ...)` | Exports the OpenCode logins | `spawnSync("opencode", ["auth", "export"], ...)`. Read `.status`. |
| `platform/opencode.ts:493` | `Bun.serve({ port: 0, ... })` | Finds a free TCP port | `createServer().listen(0, "127.0.0.1")` from `node:net`, then `server.address().port`. `freePort` becomes `async`, because `listen` is asynchronous. |
| `platform/opencode.ts:508` | `Bun.file(log)` as `stdout` and `stderr` | Writes the server output to a log file | `openSync(log, "w")` from `node:fs`, and the descriptor in `stdio` |
| `platform/opencode.ts:509` | `Bun.spawn(["opencode", "serve", ...])` | Starts the OpenCode server | `spawn("opencode", ["serve", ...], { cwd, env, stdio })`. Replace `server.proc.exited` (`:561`) with `once(proc, "exit")`. |
| `platform/opencode.ts:541`, `:631`, `:737` | `Bun.sleep(ms)` (3 uses) | Waits between polls | `setTimeout(ms)` from `node:timers/promises` |
| `platform/opencode.ts:549` | `Bun.spawnSync([...], { stdin: Buffer.from(text) })` | Imports the logins | `spawnSync("opencode", [...], { env, input: text })`. Read `.status`. |
| `engineering/common-changelog/eval-lib.ts:180` | ``Bun.$`git ${args} -m ${message}`.cwd(work).env({...}).quiet()`` | Makes a commit with a fixed author and date | `promisify(execFile)("git", [...args, "-m", message], { cwd: work, env: {...} })` |
| `engineering/common-changelog/eval-lib.ts:199`, `:283` | ``Bun.$`sh -c ${step}` `` (2 uses) | Runs a setup step of a test case | `promisify(execFile)("sh", ["-c", step], { cwd: work, env })` |
| `engineering/git-commit/eval-lib.ts:113` | ``Bun.$`git commit -q -m start` `` | Makes the start commit | `promisify(execFile)("git", ["commit", "-q", "-m", "start"], { cwd: work, env: gitEnv() })` |
| `engineering/git-commit/eval-lib.ts:121` | ``Bun.$`sh -c ${step}` `` | Runs a setup step | `promisify(execFile)("sh", ["-c", step], { cwd: work, env: gitEnv() })` |
| `engineering/git-commit/eval-lib.ts:148` | `Bun.file(policy).text()` | Reads the Commit policy, or `(missing)` | `readFile(policy, "utf8")` from `node:fs/promises`, with the same `.catch` |

The engine has no other import that is not `node:` and not a relative file. `writing/human-communication/run-load-test.ts:37` holds the text `"bun:test"`, but that text is a test file that a setup step writes into a test project. The engine does not import it.

### Changes that the replacements cause in the callers

`Bun.spawn` gives web streams and accepts a `Blob` as stdin. `child_process.spawn` gives Node.js streams. So these lines change with `spawnTimed`, but they use no Bun API:

- `platform/claude.ts:503` and `platform/codex.ts:796`: `new Response(proc.stderr).text()`. Wrap the stream: `new Response(Readable.toWeb(proc.stderr)).text()`.
- `platform/claude.ts:507` and `platform/codex.ts:799`: `streamLines(proc.stdout)`. `lines` (`platform/lib.ts:143`) reads a web `ReadableStream`. Pass `Readable.toWeb(proc.stdout)`, and `lines` stays the same.
- `platform/claude.ts:485`, `:565` and `platform/codex.ts:780`: `stdin: "ignore" | Blob`. Change the type to `"ignore" | string`. When the value is a string, spawn with `stdin: "pipe"` and call `proc.stdin.end(text)`.

A local run on Node.js 22.18.0 and Bun 1.4.4 confirmed this pattern. The run used `spawn` with a string on stdin, `Readable.toWeb` with the unchanged `lines`, `new Response(...).text()` for stderr, `once(proc, "exit")`, and a free port from `net`.

### The usage text

The `USAGE` text of 12 runners tells the reader to run `bun run-evals.ts` or `bun run-load-test.ts`. Examples are `engineering/git-commit/run-evals.ts:40` and `writing/wtf/run-load-test.ts:26`. This text does not stop a run on Node.js, but it names the wrong command.

## 2. TypeScript forms that type stripping refuses

None. The Node.js docs list the forms that need a transform: `enum`, `namespace` with run-time code, parameter properties, and import aliases (`import x = require()`). Decorators also fail ([Modules: TypeScript](https://nodejs.org/api/typescript.html), "TypeScript features"). A type import needs the `type` keyword (same page, "Importing types without `type` keyword"). A relative import needs its file extension, for example `./file.ts` (same page, "Determining module system").

The evidence:

- A search of the 45 files found no `enum`, no `namespace`, no `import ... = require`, no parameter property, and no decorator.
- `tsconfig.json:10-12` already sets `erasableSyntaxOnly`, `verbatimModuleSyntax`, and `allowImportingTsExtensions`. The `typecheck` script runs `tsc` on `tests/` (`tsconfig.json:14`). So `tsc` refuses these forms and type imports without `type` before a merge. The Node.js docs recommend the first 2 options for type stripping.
- Node.js 22.18.0 imported each of the 45 files with no syntax error. The only error was `ERR_UNSUPPORTED_ESM_URL_SCHEME` for `bun:`. With `bun:sqlite` changed to `node:sqlite` in a copy, all 45 files loaded.
- All relative imports already end in `.ts`. Node.js ignores `tsconfig.json`, so no import depends on `paths` or on extension rewriting.
- `package.json:4` sets `"type": "module"`, so Node.js loads each `.ts` file as an ES module. The top-level `await` in `run-matrix.ts:501` and in the runners needs ES modules.

## 3. The Node.js APIs of the replacements

| API | Since | Source |
| - | - | - |
| Type stripping on by default, with no experimental warning | 22.18.0 | [Modules: TypeScript](https://nodejs.org/api/typescript.html), history table |
| `import.meta.main` | 22.18.0, 24.2.0. Stability 1.0, early development. | [ECMAScript modules](https://nodejs.org/api/esm.html), `import.meta.main` |
| `import.meta.dirname` (used at `platform/claude.ts:404`, `run-matrix.ts:357`) | 20.11.0. Not experimental from 22.16.0. | Same page, `import.meta.dirname` |
| `child_process.spawn`, `spawnSync` with `input` and `status`, `execFile` with `util.promisify` | Before 22 | [Child process](https://nodejs.org/api/child_process.html): `spawn`, `spawnSync`, `execFile`. The `stdio` list accepts an integer as a file descriptor of the parent. The `maxBuffer` default is `1024 * 1024`. |
| `stream.Readable.toWeb` | 17.0.0. Stable from 22.17.0. | [Stream](https://nodejs.org/api/stream.html), `stream.Readable.toWeb` |
| `timersPromises.setTimeout` | 15.0.0 | [Timers](https://nodejs.org/api/timers.html), Timers Promises API |
| `net.Server.listen` with port 0 | Before 22 | [Net](https://nodejs.org/api/net.html), `server.listen`: "If `port` is omitted or is 0, the operating system will assign an arbitrary unused port" |
| `fsPromises.readFile`, `fs.openSync` | Before 22 | [File system](https://nodejs.org/api/fs.html) |
| `util.parseArgs` (already used at `platform/lib.ts:7`) | 18.3.0 | [Util](https://nodejs.org/api/util.html), `util.parseArgs` |
| `node:sqlite` with `DatabaseSync` and `readOnly` | Added 22.5.0. No flag from 22.13.0. | [SQLite](https://nodejs.org/api/sqlite.html) |

Notes on `node:sqlite`:

- Node.js 22.18.0 prints `ExperimentalWarning: SQLite is an experimental feature` on stderr when a file imports `node:sqlite` (local run). The current docs mark the module "1.2 - Release candidate".
- Use the name `DatabaseSync`. Node.js 22.18.0 and Bun 1.4.4 export only `DatabaseSync`. Node.js 26.11.0 renamed the class to `Database` and keeps `DatabaseSync` as an alias, with a documentation-only deprecation ([DEP0210](https://nodejs.org/api/deprecations.html)).
- `node:sqlite` is the only replacement that is not stable in Node.js 22.18. Only `readOpenCodeSession` (`platform/opencode.ts:300`) uses it, for the model and effort of an OpenCode run.

`import.meta.main` needs no replacement, because Node.js 22.18.0 has it. A local run on Node.js 22.18.0 printed `true` for the entry file. If the engine must support a Node.js older than 22.18, the replacement is `process.argv[1] === fileURLToPath(import.meta.url)`. These versions also have no type stripping without a flag, so this case does not occur.

## 4. Line count and Bun uses of the engine

"Bun uses" counts the run-time uses and type-only imports of section 1. "Loads on Node.js 22.18 now" means that `import()` of the file gave no error.

| File | Lines | Bun uses | Loads on Node.js 22.18 now |
| - | -: | -: | - |
| `platform/adapter.ts` | 88 | 0 | Yes |
| `platform/claude-questions.ts` | 165 | 0 | Yes |
| `platform/claude.ts` | 616 | 2 | Yes. The Bun calls fail only when they run. |
| `platform/codex.ts` | 962 | 1 | Yes. Same as above. |
| `platform/detect.ts` | 64 | 0 | Yes |
| `platform/grading.ts` | 243 | 0 | Yes |
| `platform/lib.ts` | 185 | 3 | Yes. Same as above. |
| `platform/loops.ts` | 451 | 0 | No, through `opencode.ts` |
| `platform/opencode.ts` | 966 | 10 | No, `bun:sqlite` |
| `platform/run-record.ts` | 136 | 0 | Yes |
| `platform/values.ts` | 93 | 0 | Yes |
| `run-matrix.ts` | 501 | 1 | No, through `platform/loops.ts` |
| `engineering/common-changelog/eval-lib.ts` | 749 | 3 | No, through `platform/loops.ts` |
| `engineering/common-changelog/run-evals.ts` | 89 | 0 | No, through `eval-lib.ts` |
| `engineering/common-changelog/run-load-test.ts` | 57 | 0 | No, through `eval-lib.ts` |
| `engineering/git-commit/eval-lib.ts` | 255 | 3 | No, through `platform/loops.ts` |
| `engineering/git-commit/run-evals.ts` | 99 | 0 | No, through `eval-lib.ts` |
| `engineering/git-commit/run-load-test.ts` | 65 | 0 | No, through `eval-lib.ts` |
| `engineering/semver/eval-lib.ts` | 416 | 0 | No, through `platform/loops.ts` |
| `engineering/semver/run-evals.ts` | 94 | 0 | No, through `eval-lib.ts` |
| `engineering/semver/run-load-test.ts` | 85 | 0 | No, through `eval-lib.ts` |
| `writing/agent-instructions/eval-lib.ts` | 268 | 0 | Yes |
| `writing/agent-instructions/run-evals.ts` | 97 | 0 | No, through `platform/loops.ts` |
| `writing/agent-instructions/run-load-test.ts` | 50 | 0 | No, through `platform/loops.ts` |
| `writing/human-communication/eval-lib.ts` | 214 | 0 | No, through `platform/loops.ts` |
| `writing/human-communication/run-evals.ts` | 112 | 0 | No, through `eval-lib.ts` |
| `writing/human-communication/run-load-test.ts` | 86 | 0 | No, through `eval-lib.ts` |
| `writing/wtf/eval-lib.ts` | 51 | 0 | No, through `platform/loops.ts` |
| `writing/wtf/run-evals.ts` | 162 | 0 | No, through `eval-lib.ts` |
| `writing/wtf/run-load-test.ts` | 66 | 0 | No, through `eval-lib.ts` |
| **Total** | **7,485** | **23** | |

`platform/` has 3,969 lines, `run-matrix.ts` has 501 lines, and the 18 runner files of the test sets have 3,015 lines. The 23 Bun uses are in 7 files: `platform/lib.ts`, `platform/claude.ts`, `platform/codex.ts`, `platform/opencode.ts`, `run-matrix.ts`, and the `eval-lib.ts` files of common-changelog and git-commit.

## 5. The other non-test files of the test sets

These files use no Bun API and no import that is not `node:` and not relative. They run Git and the check script with `spawnSync` from `node:child_process`. Examples are `engineering/semver/git-state.ts:197` and `writing/agent-instructions/grade.ts:304`.

| File | Lines | Bun uses | Loads on Node.js 22.18 now | Engine files that import it |
| - | -: | -: | - | - |
| `engineering/semver/assertions.ts` | 767 | 0 | No, through `eval-lib.ts` | None |
| `engineering/semver/fake-gh.ts` | 357 | 0 | Yes | `engineering/semver/eval-lib.ts:30` |
| `engineering/semver/git-state.ts` | 241 | 0 | Yes | `engineering/semver/run-evals.ts:29` |
| `engineering/semver/grade.ts` | 184 | 0 | No, through `assertions.ts` | `engineering/semver/run-evals.ts:30` |
| `writing/agent-instructions/assertions.ts` | 614 | 0 | Yes | None |
| `writing/agent-instructions/grade.ts` | 535 | 0 | Yes | `writing/agent-instructions/run-evals.ts:34` |
| `writing/agent-instructions/process.ts` | 1,371 | 0 | Yes | None |
| `writing/human-communication/assertions.ts` | 556 | 0 | Yes | None |
| `writing/human-communication/git-state.ts` | 104 | 0 | Yes | `writing/human-communication/run-evals.ts:38`, `writing/wtf/run-evals.ts:40` |
| `writing/human-communication/grade.ts` | 234 | 0 | Yes | `writing/human-communication/run-evals.ts:39` |
| `writing/human-communication/human-text.ts` | 209 | 0 | Yes | None |
| `writing/human-communication/load-decision.ts` | 16 | 0 | No, through `platform/loops.ts` | `writing/human-communication/run-load-test.ts:23` |
| `writing/wtf/assertions.ts` | 99 | 0 | Yes | None |
| `writing/wtf/grade.ts` | 136 | 0 | Yes | `writing/wtf/run-evals.ts:50` |
| `writing/wtf/load-decision.ts` | 24 | 0 | Yes | `writing/wtf/run-load-test.ts:21` |
| **Total** | **5,447** | **0** | | |

All 15 files loaded on Node.js 22.18.0 after the `bun:sqlite` change. The engine imports 8 of these files, so the engine cannot run without them. The engine and these files together have 12,932 lines.

These files and the engine already start child processes with `process.execPath` (`run-matrix.ts:401`, `platform/claude.ts:422`, `engineering/semver/eval-lib.ts:409`, `writing/agent-instructions/grade.ts:305`). On Node.js, `process.execPath` is the `node` binary. So the child runners, the question host, the fake `gh`, and `scripts/check.ts` also run on `node` with no other change.

## Open points

- I did not run a full output test or load test on Node.js. The evidence is the import of each file, the review of each Bun use, and a run of the replacement pattern.
- `tsconfig.json:6` loads the `bun` types for all of `tests/`. While these types stay, `tsc` does not report a new `Bun.*` call in the engine. A Skill script that must run on `node` needs a `tsc` run with only the `node` types.
- Node.js 22.18 prints an `ExperimentalWarning` for `node:sqlite`. Two other ways avoid the module: read the model from the OpenCode server API, or remove `readOpenCodeSession`. I did not examine these ways.
- I did not run Windows or macOS. The macOS keychain call (`platform/claude.ts:275`) runs only on macOS.
