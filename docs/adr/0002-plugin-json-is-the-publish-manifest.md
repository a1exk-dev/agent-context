# .claude-plugin/plugin.json is the Publish manifest

`.claude-plugin/plugin.json` is the only list of Published Skills. The `skills` CLI reads its `skills` entries to find the Skills to install, and `scripts/check.ts` reads the same entries to enforce `metadata.internal`. We chose this file because a `skills` entry of `plugin.json` can name one Skill folder, so each Skill installs alone from the repository root. In `vercel-labs/skills@aa68c18`, the CLI walks the subfolders of each `skills.sh.json` path, so a path to one Skill folder finds no Skill.

## Considered Options

- `skills.sh.json`: rejected, because the CLI treats each of its paths only as a container of Skills.
- A separate list for our check: rejected, because two lists can disagree.
