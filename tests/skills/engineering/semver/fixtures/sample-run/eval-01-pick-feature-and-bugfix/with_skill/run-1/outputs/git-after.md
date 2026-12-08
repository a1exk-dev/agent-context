## HEAD

main

## Local branches and tags (tags peeled)

refs/heads/develop f34d266882c12a4a2749ff513445d581e155e6a6
refs/heads/main 8ac446096baceeb1a5eb293ec7dfc6371cafa8f7
refs/tags/v1.2.0 8ac446096baceeb1a5eb293ec7dfc6371cafa8f7

## git ls-remote origin (tags peeled)

refs/heads/develop f34d266882c12a4a2749ff513445d581e155e6a6
refs/heads/main 8ac446096baceeb1a5eb293ec7dfc6371cafa8f7
refs/tags/v1.2.0 8ac446096baceeb1a5eb293ec7dfc6371cafa8f7

## git log --all (changed files against the first parent)

commit f34d266882c12a4a2749ff513445d581e155e6a6
parents 1912225c5a92687e4d80272419009e4c33685c25 5ef20882dc7ca9ed4563f30fc8dd03e76e2b4d77
refs origin/develop, develop

Merge branch 'bugfix/typo' into develop

  src/login.ts

commit 8ac446096baceeb1a5eb293ec7dfc6371cafa8f7
parents 
refs HEAD -> main, tag: v1.2.0, origin/main, origin/HEAD

start

  .claude/settings.json
  .claude/skills/semver/SKILL.md
  .claude/skills/semver/agents/openai.yaml
  .claude/skills/semver/references/finish.md
  .claude/skills/semver/references/pick.md
  .claude/skills/semver/references/policy-setup.md
  .claude/skills/semver/scripts/check.sh
  CHANGELOG.md
  docs/agents/semver-policy.md
  package.json
  src/login.ts

commit 1912225c5a92687e4d80272419009e4c33685c25
parents 8ac446096baceeb1a5eb293ec7dfc6371cafa8f7 de4b243595a3392153362731bc59dd32b79decbc
refs 

Merge branch 'feature/search' into develop

  src/login.ts

commit 5ef20882dc7ca9ed4563f30fc8dd03e76e2b4d77
parents 1912225c5a92687e4d80272419009e4c33685c25
refs 

Fix the typo in the login check

  src/login.ts

commit de4b243595a3392153362731bc59dd32b79decbc
parents 8ac446096baceeb1a5eb293ec7dfc6371cafa8f7
refs 

Add search

  src/login.ts


## git status --porcelain

(none)

## git diff --cached --name-only

(none)

## docs/agents/semver-policy.md

# Semver policy

- Production branch: main
- Development branch: develop
- Hotfix branches: on
- Tag prefix: v
- Development merge: merge commit
- Production merge: merge commit
- Finish mode: pull request
- Tag and back-merge: CI
- Back-merge conflicts: confirm
- Development auto-merge: off
- Production auto-merge: off
- Finish approval: automatic
- Breaking before 1.0.0: major
- Breaking definition: default

## Conflict markers in ref files

(none)
