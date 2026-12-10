# Research: how does each platform file run one case headless and answer the question tool?

<!-- cspell:ignore anomalyco noninteractive rollout rollouts CLAUDECODE CCR collab -->

Question (issue #382, after #379 and #381): How does each platform file in `scripts/platforms/` of the agent-instructions Skill run one case headless and give the answers of the case to the question tool, with only `node:` built-ins and the harness CLI of the session? Find, for each platform: (1) the command and flags for one prompt in a project folder, with a model and an effort, and a machine-readable record; (2) how the run gives answers in sequence to the question tool and records each call; (3) how the run loads the Skill from the project copy, and how the load test reads whether the Skill loaded; (4) which login the run uses, and if it needs an isolated home folder.

Use: the platform files `claude.ts`, `codex.ts`, and `opencode.ts` of the engine `scripts/run-tests.ts` (#381). A case uses no `tmux`, no fake tool, and no network other than the calls of the harness CLI (#379).

Sources, read on 2026-12-10:

- Current practice: the harness of this repo, `tests/skills/platform/` on `develop` at commit `829b189`. Each `file:line` below without another root is relative to `tests/skills/platform/`. These files run on Bun today (see `docs/research/test-engine-on-node.md` on `research/test-engine-on-node`), and `docs/research/question-tools.md` already describes each question tool.
- Claude Code: `claude --help` of the installed 2.1.341. Docs fetched as Markdown from code.claude.com: [CLI reference](https://code.claude.com/docs/en/cli-reference), [Headless](https://code.claude.com/docs/en/headless), [Hooks](https://code.claude.com/docs/en/hooks), [Skills](https://code.claude.com/docs/en/skills), [Tools reference](https://code.claude.com/docs/en/tools-reference), [Authentication](https://code.claude.com/docs/en/authentication), [Environment variables](https://code.claude.com/docs/en/env-vars), [Permission modes](https://code.claude.com/docs/en/permission-modes).
- Codex: `codex exec --help` and `codex exec resume --help` of `@openai/codex` 0.176.0 (npm `latest`), installed in `/tmp`. Source: [openai/codex](https://github.com/openai/codex) `main` at `cb4c038` (2026-12-10). The newest tag is `rust-v0.179.0-alpha.1`, so the source can be newer than 0.176.0. Docs: [Non-interactive mode](https://learn.chatgpt.com/docs/non-interactive-mode), [Hooks](https://learn.chatgpt.com/docs/hooks), [Build skills](https://learn.chatgpt.com/docs/build-skills), [Authentication](https://learn.chatgpt.com/docs/auth). `developers.openai.com/codex/*` redirects to these pages.
- OpenCode 2: `--help` of `@opencode/cli` 2.5.1 (npm), installed in `/tmp`. Source: [anomalyco/opencode](https://github.com/anomalyco/opencode) `dev` at `0648721` (2026-12-10, after tag `v2.5.1`). Docs source: `services/site/src/docs/content/` in that repo (`cli/commands.mdx`, `skills.mdx`, `troubleshooting.mdx`). The npm package `opencode-ai` is still 1.19.6; OpenCode 2 ships as `@opencode/cli` (`cli/commands.mdx`, CI example).

In this file, Codex source paths are relative to `codex-rs/`, and OpenCode source paths are relative to `packages/`. No run made a model call. No run logged in.

## Result

All 3 platforms can run one case headless with only `node:` built-ins and the harness CLI. The harness of this repo already does each step. Only Claude Code and OpenCode can answer the question tool itself. Codex cannot, so its platform file answers with a new turn.

| Point | Claude Code (`claude -p`, 2.1.341) | Codex (`codex exec`, 0.176.0) | OpenCode 2 (`opencode serve`, 2.5.1) |
| - | - | - | - |
| 1. Command and record | `claude -p <prompt> --output-format stream-json --verbose --model <m> --effort <e> --permission-mode bypassPermissions`, in the project copy. Record: the stream-json lines. | `codex exec --json --dangerously-bypass-approvals-and-sandbox --skip-git-repo-check -m <m> -c model_reasoning_effort=<e> <prompt>`, in the project copy. Record: the JSONL events and the rollout files in `CODEX_HOME`. | `opencode serve` in the project copy, then `POST /api/session` with the model and its variant, `POST /api/session/:id/prompt`, wait, and `GET /api/experimental/session/:id/export`. Record: the export JSON. |
| 2. Answers to the question tool | A `PreToolUse` hook on `AskUserQuestion` returns `allow` with `updatedInput.answers` and logs the call. A local stdio MCP server, given with `--permission-prompt-tool`, is the permission host, so that `-p` offers the tool. Both are one `node` script. | No way. `codex exec` runs in Default mode, where `request_user_input` fails, and exec rejects the request. The model asks in plain text and the turn ends. The platform file sends the next answer with `codex exec resume <thread> <answer>`. | The `question` tool opens a form. The platform file polls `GET /api/session/:id/form` for the root and each child session, and replies with `POST .../form/:formID/reply`. `opencode run` cannot do this: it cancels each question. |
| 3. Skill load | Copy to `<copy>/.claude/skills/<name>/`. Loaded: a `Skill` tool call with `input.skill == <name>`, or a `Read` of `<name>/SKILL.md`. | Copy to `<copy>/.agents/skills/<name>/`. No Skill tool. Loaded: a shell command that reads `<name>/SKILL.md`. | Copy to `<copy>/.opencode/skills/<name>/`. Loaded: a `skill` tool call with `input.id == <name>`. |
| 4. Login and home | The login of the session: `.credentials.json` copied into a temporary home (or the macOS Keychain item), or `ANTHROPIC_API_KEY` / `CLAUDE_CODE_OAUTH_TOKEN`. Isolated home: yes. | The login of the session: `auth.json` copied into a temporary `CODEX_HOME`, or `CODEX_API_KEY`. A keyring login does not copy. Isolated home: yes. | The login of the session: `opencode auth export` from the real install, `opencode auth import --server <url>` into the temporary server. Or a provider variable such as `ANTHROPIC_API_KEY`. Isolated home and XDG folders: yes. |

## 1. Claude Code

Version: Claude Code 2.1.341 (`claude --version`). Docs read on 2026-12-10.

### Command and record

- One prompt: `claude -p <prompt>` in the project copy (`cwd`). `-p` "Print response and exit" (`claude --help`). Verified: help, docs.
- Record: `--output-format stream-json` gives "newline-delimited JSON for real-time streaming" ([Headless](https://code.claude.com/docs/en/headless), "Get structured output"). The harness adds `--verbose` (`claude.ts:381-383`), as the docs examples do. The `system/init` event gives the model and the tools. The last `result` event gives the last message, `usage`, and `total_cost_usd` (`claude.ts:141-143`, `:192-216`). Verified: docs, source of the harness.
- Model: `--model <model>`. Effort: `--effort <level>` with `low`, `medium`, `high`, `xhigh`, `max` (`claude --help`); the docs also list `ultracode` ([CLI reference](https://code.claude.com/docs/en/cli-reference)). The harness leaves out `--effort` for the effort `default` (`claude.ts:398-399`). Verified: help, docs.
- Permissions: the harness gives `--permission-mode bypassPermissions` (`claude.ts:384-385`). Claude Code refuses this mode "when running as root or under `sudo`" on Linux and macOS, except in a recognized sandbox ([Permission modes](https://code.claude.com/docs/en/permission-modes), "Skip all checks"). Since 2.1.302, a `-p` run with no mode starts in Manual mode and denies calls that need approval ([Headless](https://code.claude.com/docs/en/headless)). Verified: docs.
- Do not use `--bare`. Bare mode skips hooks, also hooks from `--settings`, and uses only `ANTHROPIC_API_KEY` or `apiKeyHelper`, not the claude.ai login ([Headless](https://code.claude.com/docs/en/headless), "Start faster with bare mode"). Verified: docs.

### Answers to `AskUserQuestion`

- A plain `-p` run has no `AskUserQuestion`. "In non-interactive mode with the `-p` flag, Claude Code offers them only when the run has a permission host to receive the prompt" ([Hooks](https://code.claude.com/docs/en/hooks), "Tools that require user interaction"). An MCP tool given with `--permission-prompt-tool` is such a host (same page, "Defer a tool call for later"; [Headless](https://code.claude.com/docs/en/headless), "Turn off permission prompts in unattended runs"). Verified: docs.
- A `PreToolUse` hook gives the answers. It returns `permissionDecision: "allow"` with `updatedInput` that holds the original `questions` and an `answers` object, which "Maps question text to the selected option label. Multi-select answers join labels with commas" ([Hooks](https://code.claude.com/docs/en/hooks), "AskUserQuestion" and "Tools that require user interaction"). "Returning `"allow"` alone is not sufficient" (same page). Verified: docs.
- Current practice (`claude-questions.ts`, `claude.ts:409-447`): one script with 2 entry points.
  - `hook <dir>` (`claude-questions.ts:42-79`): reads the hook input on stdin, appends each call to `<dir>/questions.jsonl`, and gives each question the next answer of `<dir>/answers.json`. After the last answer, it gives the first option. This log is the record of each call and its answer.
  - `mcp` (`claude-questions.ts:92-150`): a stdio JSON-RPC MCP server with one tool `prompt`. It allows each call with its input unchanged (`:124-131`), so the answers of the hook stay in the input.
  - The run gets `--settings <dir>/settings.json` (the hook, matcher `AskUserQuestion`), `--mcp-config <dir>/mcp.json` (the server, `command: process.execPath`), and `--permission-prompt-tool mcp__question-host__prompt` (`claude.ts:388-396`, `:425-445`). The host folder sits outside the project copy, so it is not in the Git state (`claude.ts:406-408`).
  - The script imports only `node:fs`, `node:path`, and `node:readline` (`claude-questions.ts:18-20`). It uses `import.meta.main`, which Node.js 22.18 has. So it runs as is with `node`.
- `--permission-prompt-tool` is not in the option list of `claude --help` 2.1.341. Only the text of `--permission-prompts` names it. The CLI reference documents it. Verified: help, docs.
- `--permission-prompts none` removes `AskUserQuestion` ([Headless](https://code.claude.com/docs/en/headless)). The engine must not pass it. Verified: docs.
- The stream-json `tool_use` block of `AskUserQuestion` and its `tool_result` also record the call (`claude.ts:75`, `:151-179`). Verified: source of the harness.

### Skill load

- The platform file copies the Skill to `<copy>/.claude/skills/<name>/` (`claude.ts:608-612`). "Project: `.claude/skills/<skill-name>/SKILL.md`". Claude Code loads project skills from the start folder "and in every parent directory up to the repository root" ([Skills](https://code.claude.com/docs/en/skills), "Where skills live"). Verified: docs.
- `-p` runs a user-invoked skill when the prompt starts with `/skill-name` ([Headless](https://code.claude.com/docs/en/headless)). The harness forces a Skill in this way (`claude.ts:374-376`). Verified: docs.
- Load test: the `Skill` tool "Executes a skill within the main conversation" ([Tools reference](https://code.claude.com/docs/en/tools-reference)). The harness counts a `Skill` call with `input.skill == <name>`, or a `Read` of a path that ends in `/<name>/SKILL.md`, as a `skill-load` step (`claude.ts:78-89`). A load run stops at the first `skill-load` step that has its result, or after 8 tool calls (`loops.ts:230-243`). Verified: source of the harness.

### Login and home

- Login of the session: on Linux and Windows, Claude Code keeps the login in `~/.claude/.credentials.json`; on macOS, in the Keychain; `CLAUDE_CONFIG_DIR` moves both ([Authentication](https://code.claude.com/docs/en/authentication), "Credential management"). `ANTHROPIC_API_KEY` is "always used when present" in `-p`, and `CLAUDE_CODE_OAUTH_TOKEN` is a long-lived token ("Authentication precedence"). Verified: docs.
- Current practice: the platform file makes a temporary home and copies only the login file, or on macOS the Keychain item `Claude Code-credentials` (`claude.ts:266-287`). It sets `HOME` and the 4 XDG folders, and drops each `CLAUDE*` and `CCR_*` variable except the login and provider variables (`claude.ts:291-322`). It checks the login with `claude auth status` (`claude.ts:337-355`). Verified: source of the harness.
- Isolated home: yes. Without it, `claude -p` loads "anything configured in the working directory or `~/.claude`", for example personal skills and hooks ([Headless](https://code.claude.com/docs/en/headless)). Verified: docs.
- A copied claude.ai login still syncs the account skills into `~/.claude/skills/synced/` of the temporary home. A session started "with a `--setting-sources` list that omits `user`" does not sync ([Skills](https://code.claude.com/docs/en/skills), "Where synced skills load"). So `--setting-sources project,local` can keep account skills out of a load test. Verified: docs. Not run.

## 2. Codex

Version: `codex-cli 0.176.0` (`codex --version`). Source at `main` `cb4c038`.

### Command and record

- One prompt: `codex exec [OPTIONS] [PROMPT]`. With no prompt or `-`, it reads the prompt from stdin (`codex exec --help`). The working folder is the `cwd`, or `-C, --cd <DIR>` (same). Verified: help.
- Record: `--json` "Print events to stdout as JSONL" (same). Event types are `thread.started`, `turn.started`, `turn.completed`, `turn.failed`, `item.started`, `item.updated`, `item.completed`, and `error` (`exec/src/exec_events.rs:14-36`; [Non-interactive mode](https://learn.chatgpt.com/docs/non-interactive-mode)). The rollout files in `$CODEX_HOME/sessions/` give the model, the effort, and the child threads (`codex.ts:1-5`, `:547-580`). `-o, --output-last-message <FILE>` writes the last message (help). Verified: help, source, docs.
- Model: `-m, --model <MODEL>` (help). Effort: no flag. `-c model_reasoning_effort=<e>` sets it (`codex.ts:645-652`; `exec/src/lib.rs:1027`). The help marks `-c` "Deprecated" and says "Prefer a dedicated flag", but 0.176.0 has no effort flag. Verified: help, source.
- Sandbox: the harness gives `--dangerously-bypass-approvals-and-sandbox`, because `workspace-write` keeps `.git` read-only (`codex.ts:672-684`). `--skip-git-repo-check` allows a project copy that is not a Git repository (help). Verified: help, source of the harness.
- Do not give `--ephemeral`. It runs "without persisting session files", and `codex exec resume` needs them (help). Verified: help.

### Answers to `request_user_input`

- `codex exec` cannot answer the question tool. Each turn starts with `collaboration_mode: None`, so it runs in Default mode (`exec/src/lib.rs:1472`). Only Plan mode allows `request_user_input` (`protocol/src/config_types.rs:715-717`). In Default mode the call fails with a message to the model (`core/src/tools/handlers/request_user_input.rs:68-71`). If a request reaches the exec client, it answers "request_user_input is not supported in exec mode" (`exec/src/lib.rs:2714-2720`). Verified: source.
- The feature `default_mode_request_user_input` is "UnderDevelopment" and off (`features/src/lib.rs:2399-2404`). The exec client rejects the request also then. Verified: source.
- Plan mode is not a way out. The Plan mode prompt forbids "Editing or writing files" (`collaboration-mode-templates/templates/plan.md:30-34`). A case such as "commit it" needs edits. Verified: source.
- Current practice (`codex.ts:816-861`): the model asks in plain text and the turn ends. When the turn ends with `completed` and answers are left, the platform file sends the next answer with `codex exec resume <thread> <answer>`. The thread id comes from `thread.started` (`codex.ts:851-855`). The resume command needs the sandbox flag before `resume` (`codex.ts:723-742`). The record of each question is the last `agent_message` of the turn before the answer. Verified: help (`codex exec resume [SESSION_ID] [PROMPT]`), source of the harness.
- A hook can record a stray call. Codex runs `PreToolUse` hooks for "other local function tools" ([Hooks](https://learn.chatgpt.com/docs/hooks)). In source, the default hook payload covers each function tool, and `request_user_input` does not change it (`core/src/tools/registry.rs:158-167`, `core/src/tools/handlers/request_user_input.rs:104-108`). The hook runs before the handler, and a `deny` reason goes to the model (`core/src/tools/registry.rs:916-937`). A hook in `$CODEX_HOME/hooks.json` must be trusted, or the run needs `--dangerously-bypass-hook-trust` (docs; help). Hooks are on by default (`features/src/lib.rs:1726-1730`). Verified: docs, source. Not run. A deny reason that carries the answer would be a workaround, not an answer of the tool.
- The rollout files also record each `request_user_input` call and its error (`codex.ts:396-400`). Verified: source of the harness.

### Skill load

- The platform file copies the Skill to `<copy>/.agents/skills/<name>/` (`codex.ts:954-958`). Codex "scans `.agents/skills` in every directory from your current working directory up to the repository root". Other places are `$HOME/.agents/skills`, `/etc/codex/skills`, and the bundled system skills ([Build skills](https://learn.chatgpt.com/docs/build-skills)). Verified: docs.
- Codex lists each skill with its name, description, and file path, and the model reads `SKILL.md` "when they decide to use that skill" (same page). Codex has no Skill tool: `core/src/tools/handlers/` has no skill handler. Verified: docs, source.
- A forced Skill: the harness puts the Markdown link `[$<name>](<abs path>/SKILL.md)` in the prompt (`codex.ts:657-670`). The docs name `$` mentions as explicit invocation. Verified: docs, source of the harness.
- Load test: a `command_execution` item, or a shell call in a rollout file, whose command reads `<name>/SKILL.md` is a `skill-load` step (`codex.ts:144-151`, `:160-167`, `:421-434`). Verified: source of the harness.

### Login and home

- Login of the session: the default credential store is `File`, "Persist credentials in CODEX_HOME/auth.json" (`config/src/types.rs:154-164`). `keyring` uses the OS store, `auto` uses it when it exists, `ephemeral` keeps the login in memory ([Authentication](https://learn.chatgpt.com/docs/auth)). `codex exec` "reuses saved CLI authentication by default", and `CODEX_API_KEY` sets a key for one run ([Non-interactive mode](https://learn.chatgpt.com/docs/non-interactive-mode)). Verified: source, docs.
- Current practice: the platform file makes a temporary home with `CODEX_HOME=<home>/.codex` and copies only `auth.json` (`codex.ts:608-616`). It sets `HOME` and the XDG folders, and drops each `CODEX_*` variable except `CODEX_API_KEY` (`codex.ts:582-606`). A keyring login does not copy (`codex.ts:618-623`). It checks the login with `codex login status` (`codex.ts:625-638`). Verified: source of the harness.
- Isolated home: yes, for `CODEX_HOME` (config, hooks, sessions) and for `$HOME/.agents/skills`. Verified: docs.
- 0.176.0 prints a warning when `CODEX_HOME` is under the system temporary folder: "Cannot create Codex helper binaries because CODEX_HOME resolves to ... under the system temporary directory". It then proceeds (local run of `codex exec --help`). Verified: local run. Whether a full run needs these helper binaries was not tested.

## 3. OpenCode 2

Version: `opencode v2.5.1` (`opencode --version`). Source at `dev` `0648721`. The harness was written for v2.4.5 (`opencode.ts:1-6`).

### Command and record

- `opencode run` exists: `--model, -m string` "in the format provider/model#variant", `--format json`, `--auto`, `--agent`, `--session` (`opencode run --help`). The variant is the effort. Verified: help.
- But `opencode run` cannot answer questions. It cancels each form with "This non-interactive run cannot ask the user questions, so the question was cancelled" (`cli/src/run/noninteractive.ts:54-55`; see `question-tools.md`, section 3). It also "uses the background service when it is already up" (`cli/src/commands/handlers/run.ts:9`). `--standalone` runs "with a private server instead of the background service" (help). Verified: help, source.
- So the platform file uses `opencode serve` and its HTTP API, as the harness does (`opencode.ts:499-544`, `:790-881`):
  1. Start `opencode serve --port <port>` in the project copy, with `OPENCODE_SERVER_PASSWORD` set, and send `authorization: Basic opencode:<password>` (`opencode.ts:339-353`, `:516-519`). The server reads this variable (`cli/src/env.ts:11`).
  2. `POST /api/session` with `location.directory`, `model: { providerID, id, variant }`, and `permissions` (`opencode.ts:360-380`; `protocol/src/groups/session.ts:195-216`).
  3. `POST /api/session/:id/prompt` with `text`. It "Returns once the message is queued" (`session.ts:383`, `:411`).
  4. Wait with `POST /api/experimental/session/:id/wait` for the root and each child (`session.ts:531`; `opencode.ts:600-633`).
  5. Record: `GET /api/experimental/session/:id/export` for the root and each child found with `GET /api/session?parentID=<id>` (`session.ts:248-261`; `opencode.ts:565-595`).
  Verified: source of OpenCode and of the harness.
- `opencode serve --stdio` prints `{"url": ...}` as JSON on stdout and stops when stdin closes (`cli/src/server-process.ts:87-90`, `:227-233`). This can replace the free-port probe of the harness (`opencode.ts:490-497`). Verified: source. Not run.
- The `wait`, `export`, and `log` endpoints are under `/api/experimental/`, so a later release can change them (`opencode.ts:4-6`). Node.js has a global `fetch`, so the HTTP calls need no import.

### Answers to `question`

- The `question` tool checks the `question` permission, then opens a form with one field `q<n>` for each question and waits (`core/src/tool/plugin/question.ts:64-90`). A reply gives `answers` to the model. A cancel with a message gives that message to the model as a tool error (`question.ts:91-110`). Verified: source.
- The form API: `GET /api/session/:sessionID/form` lists pending forms, `POST /api/session/:sessionID/form/:formID/reply` "Submit an answer to a pending form", and `DELETE /api/session/:sessionID/form/:formID` cancels it with an optional message (`protocol/src/groups/session.ts:853-930`). Verified: source.
- Current practice (`opencode.ts:415-439`, `:688-746`): a loop polls the forms of the root and each child session every second. It answers each new form with the next answers, one for each field, and the first option after the last answer. With no answers, it cancels the form with "No human answers questions in this run.", so that a run never waits. The `question` tool parts in the export record each call and its answers (`opencode.ts:87-97`). Verified: source of the harness.

### Skill load

- The platform file copies the Skill to `<copy>/.opencode/skills/<name>/` (`opencode.ts:958-961`). OpenCode also reads `.claude/skills` and `.agents/skills` in the project, and `~/.config/opencode/skills`, `~/.claude/skills`, and `~/.agents/skills` globally. "For project sources, OpenCode searches from the current directory to the filesystem root" (`skills.mdx`, "Discovery"). Verified: docs.
- "The model loads a skill by calling the `skill` tool with its exact ID", with input `{ "id": "<name>" }`. A prompt loads it with `@skill-id` (`skills.mdx`, "Loading"). The harness forces a Skill with `skills: [{ id }]` in the prompt body (`opencode.ts:396-405`). Verified: docs, source of the harness.
- Load test: a `skill` call with `input.id == <name>`, or a `read` of `<name>/SKILL.md`, is a `skill-load` step. A Skill attached to the user message also counts (`opencode.ts:99-108`, `:141-160`). For an early stop, the harness follows `GET /api/experimental/session/:id/log?follow=true` and exports after each tool event (`opencode.ts:648-686`). Verified: source of the harness.

### Login and home

- Login of the session: OpenCode 2 keeps logins in its database, normally `~/.local/share/opencode/opencode.db`, and `OPENCODE_DB` moves it (`troubleshooting.mdx`). `opencode auth export` prints "stored credentials, including secrets, as JSON", and `opencode auth import` reads them from a file or stdin (help; `cli/commands.mdx`, "auth"). A provider variable such as `ANTHROPIC_API_KEY` also works (`cli/commands.mdx`, "CI"). Verified: help, docs.
- Current practice: the platform file runs `opencode auth export` once with the real environment, then `opencode auth import --server <url>` into each temporary server (`opencode.ts:448-475`, `:546-556`). It checks the login with `GET /api/credential` (`opencode.ts:931-952`). Verified: source of the harness.
- Isolated home: yes. Set `HOME` and the 4 XDG folders, and drop each `OPENCODE*` variable of the parent session (`opencode.ts:334-353`). This keeps out the global skills, the configuration, and the database of the user. It also keeps `opencode run` from the background service of the user, if the engine ever uses `run`. Verified: docs, source.
- Because the project search goes to the filesystem root, the temporary folder of a case must not sit below a folder with `.opencode/skills`, `.claude/skills`, or `.agents/skills`. #379 already puts it outside the project. Verified: docs.

## Gaps

- No case ran on any platform, and no run made a model call. Each claim comes from help output, docs, or source.
- Claude Code: the docs do not say if the `PreToolUse` hook alone, with no `--permission-prompt-tool`, makes `-p` offer `AskUserQuestion`. The harness gives both. `--permission-prompt-tool` is missing from the option list of `claude --help` 2.1.341.
- Claude Code: `--setting-sources project,local` to stop the account skill sync was read in docs only.
- Codex: the source is `main` `cb4c038`, newer than the npm release 0.176.0. The Codex docs do not document `request_user_input`, and do not say if `codex exec` runs hooks.
- Codex: a `PreToolUse` hook on `request_user_input` was read in source only. It can record a call, but it cannot give an answer through the tool. Only the next turn can.
- Codex: a ChatGPT login refreshes its tokens "automatically during use" ([Authentication](https://learn.chatgpt.com/docs/auth)). A refresh in the copied `auth.json` can change the tokens. This file did not find whether the original copy stays valid.
- Codex: the effect of the helper-binary warning for a `CODEX_HOME` under `/tmp` on a full run was not tested.
- OpenCode: the harness was written for v2.4.5. The endpoints it uses exist at `dev` after v2.5.1, but `wait`, `export`, and `log` are experimental. `serve --stdio` was read in source only.
- OpenCode: `opencode auth export` and `import` were not run, because no login was made.
- All 3 harness platform files use Bun APIs today. `docs/research/test-engine-on-node.md` lists their `node:` replacements.
