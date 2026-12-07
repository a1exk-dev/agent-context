TOOL CALL skill-load /semver (id forced):
{
 "skill": "semver"
}

TOOL CALL shell Bash (id toolu_01FfJ4JdZAFgJUMXit4Eynma):
{
 "command": "S=.claude/skills/semver; cat $S/references/policy-setup.md; echo ======; cat $S/references/pick.md; echo =====; cat -n docs/agents/semver-policy.md"
}

TOOL RESULT (for toolu_01FfJ4JdZAFgJUMXit4Eynma):
# New Semver policy, incorrect lines, and new Settings

The Setting table and the default Semver policy are in `SKILL.md` of this skill. If `SKILL.md` is not in your context window, read it before you use this file.

## When you find the offered value of a Setting

The offered value is the value that you give as the recommended answer. Find it in this sequence:

1. For `Production branch`, offer `main` when the repository has a local branch or an `origin` branch `main`. If `main` is not there, run `git symbolic-ref --short refs/remotes/origin/HEAD`. Offer that branch name without the remote name at its start. If `origin/HEAD` is also not there, offer the branch that HEAD is on.
2. For `Development branch`, offer `develop` when the repository has a local branch or an `origin` branch `develop`. If `develop` is not there, offer `none`.
3. For each other Setting, offer its default from the table in `SKILL.md`.

## When a Setting is not used

Some values make other Settings unused. For an unused Setting, write the default value. Ask no question for it, because its value changes no job:

| Value | Unused Settings |
|---|---|
| `Finish mode: local` | `Tag and back-merge`, `Development auto-merge`, `Production auto-merge` |
| `Development branch: none` | `Development merge`, `Development auto-merge` |

## When the Semver policy is not there

Do the setup before the job, also before Check. Without the Settings, no job knows the branches, the tags, or the merges of the project.

1. Find the answers in the request. The request can tell you to "use the default semver policy". Then use the offered values. The request can also give a value for each Setting.
2. When step 4, 5, or 6 needs a question and you cannot use a question tool, do not write the file. Also do not do the job. The platform can have no question tool, or the question tool can give an error. Only the Operator, or the request, selects the values of a new Semver policy. In the report, do these steps:
   1. Give the offered Semver policy in a code block.
   2. Give each Setting that has no answer, with its offered value.
   3. Tell the caller to give a value for each of these Settings, or the words "use the default semver policy", in a new request.
   4. Then stop.
3. If the request gives one of these answers, go to step 6. Do not ask a question, because the request gives the answers.
4. Show the offered Semver policy to the Operator in a code block. It has the title `# Semver policy`, a blank line, and one Setting for each row of the Setting table in `SKILL.md`. Each Setting has its offered value. Then ask one question with the answers `Use defaults` and `Choose each setting`. Give `Use defaults` first, as the recommended answer.
5. When the Operator answers `Choose each setting`, ask one question for each Setting, in the sequence of the Setting table in `SKILL.md`. Ask only one question in each tool call, because one answer can make a later Setting unused. Give the offered value first, as the recommended answer. Skip each Setting that an earlier answer makes unused. For some Settings, also do these steps:
   - For `Production branch` and `Development branch`, the Operator can type a branch name. If `git check-ref-format --branch <name>` refuses the name, give the cause. Then ask again. If the name is the same as the name of the other branch, give the cause. Then ask again.
   - For `Production merge`, tell the Operator that `squash` makes the release commits not ancestors of the Production branch. Then Back-merges can have conflicts. Give `merge commit` first, as the recommended answer.
   - For `Tag and back-merge`, tell the Operator that `CI` needs a CI job. After each merge into the Production branch, that job makes the tag and opens the Back-merge pull request. With `Skill`, a later Finish job makes the tag and opens the Back-merge pull request.
   - For `Breaking definition`, show the default definition: "users or other programs must change what they do to keep working".

TOOL CALL shell Bash (id toolu_01VQFXamALa2Zn68BEE1UH5Z):
{
 "command": "git check-ref-format --branch main; git check-ref-format --branch develop; git branch -a; git remote -v; git tag --list; echo ===; P=main; D=develop; git rev-parse --verify --quiet refs/heads/develop || D=origin/develop; git log --first-parent --format='%h %p%n%B%n----' $P..$D; echo =====; git log --format='%h%n%B%n----' $P..$D"
}

TOOL RESULT (for toolu_01VQFXamALa2Zn68BEE1UH5Z):
main
develop
  develop
* main
  remotes/origin/HEAD -> origin/main
  remotes/origin/develop
  remotes/origin/main
origin	/var/folders/b6/3cxz5g1945xg8p1mfw_hpxzm0000gn/T/semver-eval-01-with_skill-dgwnyp/origin.git (fetch)
origin	/var/folders/b6/3cxz5g1945xg8p1mfw_hpxzm0000gn/T/semver-eval-01-with_skill-dgwnyp/origin.git (push)
v1.2.0
===
f34d266882c12a4a2749ff513445d581e155e6a6
f34d266 1912225 5ef2088
Merge branch 'bugfix/typo' into develop

----
1912225 8ac4460 de4b243
Merge branch 'feature/search' into develop

----
=====
f34d266
Merge branch 'bugfix/typo' into develop

----
1912225
Merge branch 'feature/search' into develop

----
5ef2088
Fix the typo in the login check

----
de4b243
Add search

----

TOOL CALL shell Bash (id toolu_01TAMbzHGscMWwoisWnsjQdM):
{
 "command": "gh pr list --base develop --state open --json number,headRefName,mergeable,url 2>&1 | head -5"
}

TOOL RESULT (for toolu_01TAMbzHGscMWwoisWnsjQdM):
[]

TEXT:
The next version is **1.3.0**.

- **Last release tag:** `v1.2.0`
- **Bump:** minor. `develop` has one feature merge and one bugfix merge that are not yet in `main`. The feature gives the minor bump.
- **Commits that gave the bump:**
  - `1912225` Merge branch 'feature/search' into develop (minor)
  - `f34d266` Merge branch 'bugfix/typo' into develop (patch)
- **Breaking changes:** none. No commit has a `!` header or a `BREAKING CHANGE:` line.

**Semver policy:** `docs/agents/semver-policy.md` is complete and every line is valid, so nothing was added to it. The version came from the commit messages because the policy sets `Development merge: merge commit`.

**Back-merge pull requests:** there are no open ones into `develop`, so there are no conflicts.

Nothing was changed: no files, branches or tags. To cut this release, ask me to "Start release 1.3.0".

FINAL RESULT (completed):
The next version is **1.3.0**.

- **Last release tag:** `v1.2.0`
- **Bump:** minor. `develop` has one feature merge and one bugfix merge that are not yet in `main`. The feature gives the minor bump.
- **Commits that gave the bump:**
  - `1912225` Merge branch 'feature/search' into develop (minor)
  - `f34d266` Merge branch 'bugfix/typo' into develop (patch)
- **Breaking changes:** none. No commit has a `!` header or a `BREAKING CHANGE:` line.

**Semver policy:** `docs/agents/semver-policy.md` is complete and every line is valid, so nothing was added to it. The version came from the commit messages because the policy sets `Development merge: merge commit`.

**Back-merge pull requests:** there are no open ones into `develop`, so there are no conflicts.

Nothing was changed: no files, branches or tags. To cut this release, ask me to "Start release 1.3.0".
