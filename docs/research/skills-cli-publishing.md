# Research: how the skills CLI and skills.sh find, list, and install the Skills of a repository

Question (issue #472, map #471): Which folders does `npx skills add <owner>/<repo>` search? Does the CLI read a file in the source repository that selects or excludes Skills? How does a Skill get its own page on skills.sh? How does `mattpocock/skills` lay out and install its Skills? Do our Skills have skills.sh pages today? How do `--skill`, a subpath source, and a `#<tag>` source select a Skill, and what occurs when two Skills have the same `name`?

Use: the publish part of the Spec of map #471, with `src/` for our own content and `vendor/` for imported content.

Related research: [agent-skills-spec.md](agent-skills-spec.md) gives the `SKILL.md` format and the `name` rules. [skill-script-runtime.md](skill-script-runtime.md) gives the Node version that the CLI needs. This file does not repeat them.

Sources, read on 2026-12-16:

- `skills` CLI source: [vercel-labs/skills](https://github.com/vercel-labs/skills) at `main` commit `aa68c18` (2026-12-16, version 1.11.0). Paths below without a repository name are in this repository.
- skills.sh pages, read with a browser fetch tool: [docs](https://www.skills.sh/docs), [FAQ](https://www.skills.sh/docs/faq), [Customize repo pages](https://www.skills.sh/docs/customize), [CLI](https://www.skills.sh/docs/cli), [`skills.sh.schema.json`](https://skills.sh/schemas/skills.sh.schema.json), the repository pages of `a1exk-dev/agent-context` and `mattpocock/skills`, Skill pages, and `https://skills.sh/api/search`.
- [mattpocock/skills](https://github.com/mattpocock/skills) at `main` commit `0cf239c` (2026-12-16).
- This repository at `develop` (2026-12-16): `.gitignore`, `.agents/skills/`, `.claude/skills/`, `README.md`.

Legend: "Verified" means that the source code, a document, or a fetched page states the fact. "Inference" means that I read the fact from the code but did not run the CLI.

## Summary

| Question | Short answer |
| - | - |
| 1. Folders | A fixed list of container folders, plus folders from two optional files. The CLI walks the full tree only as a fallback. `vendor/` and `src/` are not in the list. `.agents/skills/` and `.claude/skills/` are in the list. |
| 2. Manifest | `skills.sh.json` and `.claude-plugin/plugin.json` or `marketplace.json` add search folders. No file in the source repository limits the result to a list. The only exclusion marks are `metadata.internal: true` in a `SKILL.md` and a committed `skills-lock.json`. |
| 3. skills.sh page | skills.sh makes the page automatically from CLI install telemetry. The URL is `https://skills.sh/<owner>/<repo>/<skill-name>`. There is no submission. |
| 4. `mattpocock/skills` | `skills/<category>/<name>/SKILL.md`, a `plugin.json` that lists 27 Skills, and `npx skills@latest add mattpocock/skills`. |
| 5. Our pages | Yes. skills.sh has pages for our 6 Skills and for 13 third-party Skills from `.agents/skills/`, all under `a1exk-dev/agent-context`. |
| 6. Selection | `--skill` matches the `name` in the frontmatter. A subpath narrows the clone and the search. `#<ref>` selects the Git ref. With two equal names, the first Skill found wins, and the CLI drops the second Skill without a message. |

## 1. Which folders does `npx skills add <owner>/<repo>` search?

### How the CLI gets the files

- Verified: for a GitHub source, the CLI clones the repository with `git clone --depth 1`, and with `--branch <ref>` when the source has a ref (`src/sources/git.ts:694`). With a subpath, the CLI first tries a sparse clone of only that subpath (`src/sources/git.ts:599-660`, `688-689`).
- Verified: a faster path reads the GitHub tree through the API, but only for the owners `vercel`, `vercel-labs`, `heygen-com`, `remotion-dev` and a fixed list of repositories (`src/commands/add/pipeline.ts:259-260`, `340-368`). So for `a1exk-dev`, the CLI always clones.

### The search order

`discoverSkills()` in `src/skills/discovery.ts:213-472` does these steps. The search folder is the repository root, or the subpath when the source has one.

1. If the search folder itself contains `SKILL.md`, the CLI returns only that Skill (`discovery.ts:277-287`).
2. The CLI builds a list of priority folders, in this sequence (`discovery.ts:324-338`):
   - the search folder, walked only 1 level deep, so only `<root>/<name>/SKILL.md`,
   - `skills/`, `skills/.curated/`, `skills/.experimental/`, `skills/.system/` (`discovery.ts:21`),
   - the project Skill folders of all supported agents, for example `.agents/skills/`, `.claude/skills/`, `.opencode/skills/` (`src/agents/definitions.ts:814-835`). [docs/creating-skills.md](https://github.com/vercel-labs/skills/blob/main/docs/creating-skills.md) lines 51-108 give the full list,
   - the `paths` of `skills.sh.json` (section 2),
   - the Skill paths of `.claude-plugin/plugin.json` and `.claude-plugin/marketplace.json` (section 2).
3. The CLI walks each container folder 3 levels deep (`DEFAULT_SKILL_CONTAINER_DEPTH`, `src/utils/constants.ts:4`, and `discovery.ts:454`). So `skills/<category>/<name>/SKILL.md` is found. A shallower `SKILL.md` hides deeper ones (`discovery.ts:384-391`).
4. The walk follows only real folders. `entry.isDirectory()` is false for a symbolic link, so the walk skips links such as `.agents/skills/git-commit -> ../../skills/engineering/git-commit` (`discovery.ts:378`). Inference from the Node `Dirent` API.
5. The CLI walks the full tree, 5 levels deep, only in these cases (`discovery.ts:460-469`, `175-196`):
   - the priority folders gave no Skill,
   - the Operator passes `--full-depth`,
   - a name in `--skill` (or `@<skill>`) is not in the first result. `resolveSkills()` then runs the search again with `fullDepth: true` (`src/commands/add/pipeline.ts:287-305`). `'*'` never starts this fallback (`pipeline.ts:290`).
   The full walk skips only `node_modules`, `.git`, `__pycache__`, `dist`, and `build` (`discovery.ts:15-20`).

### What this means for `vendor/`, `src/`, and `.agents/skills/`

- Verified: `.agents/skills/` and `.claude/skills/` are priority folders. Today `npx skills add a1exk-dev/agent-context` (without `/skills`) lists the 13 third-party Skills that this repository commits in `.agents/skills/`. `README.md` says the same. The CLI hides Skills in an agent folder only when the source repository commits a `skills-lock.json` that names them (`discovery.ts:198-211`, `252-265`, `413`). This repository lists `skills-lock.json` in `.gitignore`, so the clone has no lock file.
- Inference: `src/skills/` and `vendor/skills/` are not priority folders. The root walk is only 1 level deep, so the CLI does not find `src/skills/<category>/<name>/` in the normal search.
- Inference: the full-tree fallback reaches both `src/skills/<category>/<name>/` (level 3) and `vendor/skills/<category>/<name>/` (level 4). So `npx skills add a1exk-dev/agent-context --skill tdd` will install a vendor `tdd` when no priority folder has a Skill with that name.
- Inference: with a subpath source, for example `a1exk-dev/agent-context/src/skills`, the sparse clone and the search contain only that subpath. The fallback then cannot reach `vendor/`.

## 2. Does the CLI read a manifest that selects or excludes Skills?

No file in the source repository limits the CLI to a list of Skills. Three files add folders, and two marks exclude Skills.

### Files that add search folders

| File | Location | Format | Effect | Source |
| - | - | - | - | - |
| `skills.sh.json` | Root of the search folder | JSON. `paths`: array of strings that start with `./`. Also `groupings` and `notGrouped` for the skills.sh page. | Each path is a container folder, walked 3 levels deep, after the standard and agent folders. The CLI ignores entries without `./`, with `\`, with `..`, or for the root. | `src/sources/skills-sh.ts:5`, `31-71`; `discovery.ts:324-338`; [schema](https://skills.sh/schemas/skills.sh.schema.json); [creating-skills.md](https://github.com/vercel-labs/skills/blob/main/docs/creating-skills.md) lines 128-139 |
| `.claude-plugin/plugin.json` | Root of the search folder | Claude Code plugin manifest. `skills`: array of `./` paths. | Adds each path, and also `<plugin>/skills/`. Gives each listed Skill a plugin name for grouping. | `src/skills/plugin-manifest.ts:65-88` |
| `.claude-plugin/marketplace.json` | Root of the search folder | Claude Code marketplace manifest. `plugins[].source` and `plugins[].skills`. | Same as `plugin.json`, for each local plugin. | `plugin-manifest.ts:41-63` |

Verified: the schema of `skills.sh.json` has `additionalProperties: false` and no exclude field. Its fields are `$schema`, `schema`, `notGrouped`, `groupings`, and `paths`.

Verified: the skills.sh page [Customize repo pages](https://www.skills.sh/docs/customize) says that `groupings` "only changes the display on skills.sh". The CLI source reads `paths` from the same file (`skills-sh.ts:58-71`). The page does not mention `paths`.

### Marks that exclude a Skill

| Mark | Where | Effect | Source |
| - | - | - | - |
| `metadata.internal: true` | Frontmatter of one `SKILL.md` | The CLI skips the Skill, also in the full-tree fallback and for `'*'`. The installing user can show it with `INSTALL_INTERNAL_SKILLS=1`. | `discovery.ts:43-51`, `158-161`, `500-511`; [creating-skills.md](https://github.com/vercel-labs/skills/blob/main/docs/creating-skills.md) line 36 |
| A committed `skills-lock.json` | Root of the source repository | The CLI skips a Skill in an agent folder (for example `.agents/skills/`) when the lock names it. It has no effect on other folders, for example `vendor/`. | `discovery.ts:198-211`, `252-265`; `src/lock/local.ts:14`, `50-52` |

`--exclude` and `skills.config.yaml` also exclude Skills. But the user who installs reads them from the current folder or the home folder, not from the source repository (`docs/commands.md` line 76, `src/config/paths.ts:7`, `25-26`).

## 3. How does a Skill get its own page on skills.sh?

- Verified: there is no submission. The [FAQ](https://www.skills.sh/docs/faq) says: "Skills appear on the leaderboard automatically through anonymous telemetry when users run npx skills add <owner/repo>."
- Verified: after each install, the CLI sends `GET https://www.skills.sh/tele/t` with `event=install`, `source`, `skills`, `skillFiles`, `agents`, and the CLI version (`src/utils/telemetry.ts:3-17`, `70-94`). `source` is `owner/repo`, without the subpath (`src/sources/parser.ts:62-74`). `skillFiles` maps each Skill name to the path of its `SKILL.md` in the repository (`src/commands/add/pipeline.ts:710-743`).
- Verified: the CLI sends this telemetry for a GitHub repository only when the GitHub API confirms that the repository is public (`pipeline.ts:1283-1344`). `DISABLE_TELEMETRY=1` or `DO_NOT_TRACK=1` stops it.
- Verified URL forms: the repository page is `https://skills.sh/<owner>/<repo>`. The Skill page is `https://skills.sh/<owner>/<repo>/<skill-name>`. The search API gives the slug `<owner>/<repo>/<skill-name>` (`src/api/search.ts:41`, and the response of `https://skills.sh/api/search?q=git-commit&owner=a1exk-dev`). A subpath in the install source does not change the URL.
- Verified page data, from the fetched pages: the `name`, the `description`, an install command `npx skills add https://github.com/<owner>/<repo> --skill <name>`, the `SKILL.md` text, links to the other files, the install count, the GitHub stars, the "First Seen" date, and the results of 3 security audits.
- Inference: skills.sh reads the `SKILL.md` text from GitHub at the path in `skillFiles`. The tdd page of our repository links to `github.com/a1exk-dev/agent-context/blob/HEAD/.agents/skills/tdd/tests.md`. `src/sources/skills-sh.ts:7` refers to a skills.sh file `lib/telemetry/github-tarball.ts`. Some of our pages say "No SKILL.md available for this skill", so this read can fail.
- Not found: a documented way for the owner to delete a page or to hide a Skill from skills.sh.

## 4. How does `mattpocock/skills` lay out its Skills?

- Verified layout: `skills/<category>/<name>/SKILL.md`, with the categories `engineering`, `productivity`, `misc`, `in-progress`, and `deprecated` (empty). There is no `src/` and no `vendor/`.
- Verified manifests: `.claude-plugin/marketplace.json` has one plugin `mattpocock-skills` with `source: "./"`. `.claude-plugin/plugin.json` lists 27 Skill paths: all of `engineering` and `productivity`, but not `misc` and `in-progress`. The repository has no `skills.sh.json`.
- Inference: `plugin.json` does not limit the `skills` CLI, because `skills/` is a standard container. The skills.sh page of `mattpocock/skills` lists 58 Skills, and the list includes `in-progress` Skills such as `ea`, `perfect-docs`, and `writing-beats`.
- Verified install commands in `README.md` lines 35-100:

  ```bash
  claude plugin install mattpocock-skills@claude-plugins-official
  codex plugin marketplace add mattpocock/skills
  codex plugin add mattpocock-skills@mattpocock
  npx skills@latest add mattpocock/skills -a <agent>
  npx skills@1.10.1 add https://github.com/mattpocock/skills/tree/<full-sha>/skills/engineering/domain-modeling --copy
  ```

  The README gives no `--skill` command. The skills.sh page of each Skill gives one, for example `https://skills.sh/mattpocock/skills/tdd`.

## 5. Do the Skills of `a1exk-dev/agent-context` have skills.sh pages today?

Verified on 2026-12-16. All pages are under `https://skills.sh/a1exk-dev/agent-context/`.

| Skill | Origin | Page | Page shows `SKILL.md` |
| - | - | - | - |
| `git-commit` | ours | [/git-commit](https://skills.sh/a1exk-dev/agent-context/git-commit) | Yes, 3 installs |
| `agent-instructions` | ours | [/agent-instructions](https://skills.sh/a1exk-dev/agent-context/agent-instructions) | Yes |
| `semver` | ours | [/semver](https://skills.sh/a1exk-dev/agent-context/semver) | No |
| `human-communication` | ours | [/human-communication](https://skills.sh/a1exk-dev/agent-context/human-communication) | No |
| `common-changelog` | ours | [/common-changelog](https://skills.sh/a1exk-dev/agent-context/common-changelog) | No |
| `wtf` | ours | [/wtf](https://skills.sh/a1exk-dev/agent-context/wtf) | No |

- Verified: the [repository page](https://skills.sh/a1exk-dev/agent-context) says "15 skills, 31 total installs". It lists `git-commit`, `agent-instructions`, and 13 third-party Skills from `.agents/skills/`: `tdd`, `research`, `to-spec`, `grilling`, `pr`, `domain-modeling`, `wayfinder`, `implement`, `prototype`, `implement-spec`, `to-tickets`, `code-review`, `codebase-design`.
- Verified: the `tdd` page shows the `SKILL.md` of `.agents/skills/tdd/`. So skills.sh already shows vendor content as a Skill of this repository.
- Inference: the repository page lists only the Skills whose `SKILL.md` skills.sh could read. The 4 Skills without `SKILL.md` text have pages, but are not in the list.

## 6. How do `--skill`, a subpath, and `#<tag>` select a Skill?

- `--skill <name>` (alias `-s`, repeatable): the CLI first discovers all Skills, then filters. It matches the frontmatter `name`, not the folder name. The match is case-insensitive, then with spaces and `_` as `-`, then as a glob (`discovery.ts:474-493`, `581-590`). `'*'` selects all. A missing name starts the full-tree fallback of section 1.
- `owner/repo@<x>`: when `<x>` is a version such as `v1.2.3` or a full commit SHA, the CLI uses it as the ref. Else `<x>` is a Skill name, as with `--skill` (`src/sources/parser.ts:363-368`, `488-503`; `src/commands/add/add.ts:317-319`).
- Subpath, `owner/repo/<path>` or `https://github.com/owner/repo/tree/<ref>/<path>`: the CLI clones only `<path>` when it can, and searches only there (`parser.ts:505-514`, `discovery.ts:234`). When `<path>` itself contains `SKILL.md`, the result is that one Skill. When the last segment of `<path>` is `skills`, the CLI walks it 3 levels deep as a container (`discovery.ts:341-347`).
- `#<ref>` and `#<ref>@<skill>`: the part after `#` is the Git ref, for example a tag. The part after `@` is a Skill name (`parser.ts:336-361`). The clone uses `--branch <ref>`, or a fetch of the SHA (`git.ts:192-208`, `694`).
- Two Skills with the same `name`: the CLI keeps the first Skill in the search order of section 1 and drops the next Skill without a message (`discovery.ts:412`). [creating-skills.md](https://github.com/vercel-labs/skills/blob/main/docs/creating-skills.md) line 139 says: "When two skills share a name, the first match wins." Two links to the same real folder count as one Skill (`discovery.ts:267-275`, `401-403`). Only `skills update` and the library API keep duplicates (`src/commands/update/update.ts:1254`, `src/api/resolve.ts:83`).
- Inference for the new layout: the agent folders come before the `paths` of `skills.sh.json`. If `.agents/skills/` has a real folder with the same `name` as a Skill in `src/skills/`, the `.agents/skills/` Skill wins.

## Options for the Spec

These options follow from the facts above. The Operator decides.

| Need | Option | Facts |
| - | - | - |
| Install from the root finds `src/skills/` | Add `skills.sh.json` with `"paths": ["./src/skills"]`, or a `.claude-plugin/plugin.json` with the published paths | Sections 1 and 2 |
| `.agents/skills/` stays out of a root install | Commit `skills-lock.json`. Or keep the third-party Skills in `.agents/skills/` as links only. | Sections 1 and 2 |
| `vendor/` stays out of a root install | Put `metadata.internal: true` in each vendor `SKILL.md`. Or accept that only `--full-depth` and a missing `--skill` name reach `vendor/`. | Sections 1 and 2 |
| An explicit publish manifest | No CLI file is an allow-list. A check of this repository must compare the manifest with `src/skills/`, and can write `skills.sh.json` or `plugin.json` from it. | Section 2 |

## Open points

- I did not run the CLI. The statements about `src/`, `vendor/`, and links come from the source code. A run of `npx skills add <local clone> --list` in a test branch can confirm them.
- skills.sh has no documented way to delete a page. The 13 third-party pages under our repository can stay after we stop to publish them.
- I did not find why 4 of our pages show no `SKILL.md`. skills.sh does not document its read of the `SKILL.md` text.
- `skills.sh.json` `paths` is in the CLI source and the schema, but not on the skills.sh documentation page. A later CLI version can change it.
