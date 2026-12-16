# Contributing to agent-context

This file is for a person who changes this repository. To install the Skills in another project, read [README.md](README.md).

## Layout

| Path | Content |
|---|---|
| `src/skills/<category>/<name>/` | Our own Skills. The Publish manifest decides which of these Skills this repository publishes. Each Skill folder holds a `SKILL.md` file and each other file that the Skill uses. |
| `src/rules/<category>/<name>.md` | The Rules that this repository publishes. A project copies the text of a Rule into its `AGENTS.md` or `CLAUDE.md`. The folder holds no Rule yet. |
| `vendor/skills/<category>/<name>/` | The Vendor Skills: Skills that this repository imports from a different repository. This repository never publishes a Vendor Skill, so each Vendor Skill needs `metadata.internal: true` in its `SKILL.md`. `bun run check` examines only the frontmatter, the `name`, and `metadata.internal` of a Vendor Skill. A later change adds the import process. |
| `vendor/rules/<category>/<name>.md` | The Rules that this repository imports from a different repository. `bun run check` does not examine them. A later change adds the import process. |
| `.claude-plugin/plugin.json` | The Publish manifest. It lists the path of each Published Skill. The section "Publish a Skill" tells how to change it. |
| `scripts/` | The tools of this repository: the repository checks and the release scripts. This repository does not publish them. |
| `tests/` | The unit tests. `tests/src/skills/<category>/<name>/` holds the unit tests of the scripts of one Skill. `tests/scripts/` holds the unit tests of `scripts/`. |
| `docs/` | The documents of this repository. `docs/agents/` holds the Policies and the other files that the agents read. `docs/research/` holds dated research records. |
| `.agents/skills/` | The Skills that the agents use to work on this repository. The third-party Skills come from `mattpocock/skills`, and `skills-lock.json` records them. The other entries are symbolic links to the Skills in `src/skills/`. This repository does not publish this folder. The committed `skills-lock.json` names each Installed Skill, so that the skills CLI does not publish an Installed Skill. |

After each `npx skills add` or `npx skills update`, commit `skills-lock.json` again. `bun run check` fails when a real folder in `.agents/skills/` has no entry in `skills-lock.json`.

## Publish a Skill

The `skills` CLI and skills.sh find each Published Skill through the Publish manifest `.claude-plugin/plugin.json`. `bun run check` fails when the Publish manifest and the `SKILL.md` files disagree.

To publish a Skill in `src/skills/`:

1. Add the path `./src/skills/<category>/<name>` to the `skills` list of `.claude-plugin/plugin.json`. Keep the list in alphabetical order.
2. Remove `metadata.internal: true` from the frontmatter of the `SKILL.md`.

To keep a Skill in `src/skills/` unpublished, for example a draft:

1. Do not add the path of the Skill to `.claude-plugin/plugin.json`.
2. Add `metadata.internal: true` to the frontmatter of the `SKILL.md`. Without this field, the CLI can still find and install the Skill.

```yaml
---
name: draft-skill
description: "..."
metadata:
  internal: true
---
```

## Workflow

1. Find or make an issue in the [GitHub Issues](https://github.com/a1exk-dev/agent-context/issues) of this repository.
2. Make a `feature/<name>` branch from `develop`.
3. Run the checks. The section "Checks" gives the commands.
4. Open a pull request into `develop`. GitHub merges the pull request with a squash merge when the `check` job passes.

Only a `release/X.Y.Z` branch or a `hotfix/<name>` branch can open a pull request into `main`. The `source-branch` job of `.github/workflows/check.yml` stops each other branch. When a pull request merges into `main`, the `release` workflow tags the merge commit.

The agents that work on this repository obey [AGENTS.md](AGENTS.md).

## Checks

Run the checks in the container. The container uses the pinned Bun version, so you do not need Bun on your machine:

```sh
docker compose run --rm bun run check   # each check: repo, types, lint, spelling, tests
docker compose run --rm bun run fix     # correct the format
```

The container runs as UID 1000 and GID 1000 by default. If your user has a different UID or GID, export them first. Then `fix` writes files that you own. The commands `id -u` and `id -g` give your UID and GID.

```sh
export UID GID=$(id -g)
```

As an alternative, use Bun directly. Install the Bun version that `packageManager` in `package.json` gives. Then run these commands:

```sh
bun install
bun run check
bun run fix
```

## Tests

`bun run check` runs the unit tests in `tests/`. The repository keeps no output tests. When an agent edits a Skill with the agent-instructions Skill, that Skill writes temporary test cases, runs them, and deletes them. `src/skills/writing/agent-instructions/references/temporary-tests.md` tells how.
