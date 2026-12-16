# Changelog

## [1.0.0] - 2026-12-16

### Changed

- **Breaking:** Install each Skill alone from the repository root with `npx skills add a1exk-dev/agent-context --skill <name>`, and stop finding Skills at the source `a1exk-dev/agent-context/skills` ([`059ea1a`](https://github.com/a1exk-dev/agent-context/commit/059ea1a)) ([#486](https://github.com/a1exk-dev/agent-context/pull/486)) (Aliaksandr Katkou)
- Take the notes of a GitHub release from the `CHANGELOG.md` entry of its version, and let GitHub generate the notes when that entry is missing ([`4f05423`](https://github.com/a1exk-dev/agent-context/commit/4f05423)) ([#151](https://github.com/a1exk-dev/agent-context/pull/151)) (Aliaksandr Katkou)
- Take the Git Flow rules of this repository from the `semver` Skill and `docs/agents/semver-policy.md`, and remove the Branches, Merging, and Back-merges lines from `AGENTS.md` ([`f3868af`](https://github.com/a1exk-dev/agent-context/commit/f3868af)) ([#187](https://github.com/a1exk-dev/agent-context/pull/187)) (Aliaksandr Katkou)

### Added

- Add the `common-changelog` Skill, which creates `CHANGELOG.md` in the Common Changelog format, adds items and release entries, and reviews the file ([`4f05423`](https://github.com/a1exk-dev/agent-context/commit/4f05423)) ([#151](https://github.com/a1exk-dev/agent-context/pull/151)) (Aliaksandr Katkou)
- Add the `semver` Skill, which picks and checks versions and starts and finishes Git Flow branches by the Semver policy of the project ([`f3868af`](https://github.com/a1exk-dev/agent-context/commit/f3868af)) ([#187](https://github.com/a1exk-dev/agent-context/pull/187)) (Aliaksandr Katkou)
- Add `agents/openai.yaml` to each Skill, so that Codex shows its display name, short description, and default prompt, and make `bun run check` fail for a Skill without this file ([`a3fb0a8`](https://github.com/a1exk-dev/agent-context/commit/a3fb0a8)) ([#241](https://github.com/a1exk-dev/agent-context/pull/241)) (Aliaksandr Katkou)
- Add the MIT License in `LICENSE`, and add a License section to `README.md` ([`a8fac3b`](https://github.com/a1exk-dev/agent-context/commit/a8fac3b)) ([#242](https://github.com/a1exk-dev/agent-context/pull/242)) (Aliaksandr Katkou)

### Fixed

- Show the Commit review of the `git-commit` Skill in the text of the approval question, with one stat line for each staged file in place of the full diff ([`21cd69b`](https://github.com/a1exk-dev/agent-context/commit/21cd69b)) ([#243](https://github.com/a1exk-dev/agent-context/pull/243)) (Aliaksandr Katkou)
- Make the main agent load the `git-commit` Skill and show the Commit review of a subagent word for word in the approval question, and show the default Commit policy in the text of its setup question ([`e2833dc`](https://github.com/a1exk-dev/agent-context/commit/e2833dc)) ([#244](https://github.com/a1exk-dev/agent-context/pull/244)) (Aliaksandr Katkou)
- Ask for the Commit review of a `git-commit` merge before its commit step, find the commit before a revert, and add a caution before `gh pr merge` ([`74569da`](https://github.com/a1exk-dev/agent-context/commit/74569da)) ([#245](https://github.com/a1exk-dev/agent-context/pull/245)) (Aliaksandr Katkou)
- Make the `wtf` Skill give one term for each decision in the context line, the open decision and the past decision, give the recommended answer one time directly before the question, and remove the rule about the length of the rewrite ([`9d864b0`](https://github.com/a1exk-dev/agent-context/commit/9d864b0)) ([#452](https://github.com/a1exk-dev/agent-context/pull/452)) (Aliaksandr Katkou)

[1.0.0]: https://github.com/a1exk-dev/agent-context/releases/tag/v1.0.0
