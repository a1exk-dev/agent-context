I added the entry to `CHANGELOG.md`. Nothing is staged or committed.

**Item added** (Unreleased section, `### Fixed` group, line 12):

> - Fix `slugify()` keeping leading spaces ([#6](https://github.com/example/demo/pull/6)) (Bob)

- **Where it went:** `feature/x` isn't a release branch and you didn't give a version, so the item went under `## Unreleased`.
- **References:** only the pull-request link. Unreleased items don't get a commit link, because the merge commit doesn't exist yet.
- **Author:** Git history shows Bob wrote both commits in pull request #6.

**Review:** I checked the whole changelog afterwards and found no problems.

Pull request #6 now has two items under `Fixed`: this one and the earlier accented-letters fix. That's correct, because they are two separate changes from the same pull request.