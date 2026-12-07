## git log --all --graph

```text
*   b72af3c  (HEAD -> feature/x, main) Merge pull request #6 from bob/slugify-fixes (author Maintainer, 2026-09-21)
|\  
| * 0aaacf9  fix: trim leading spaces in slugify (author Bob, 2026-09-20)
| * 0b5a138  fix: keep accented letters in slugify (author Bob, 2026-09-20)
|/  
*   36b5d19  Merge pull request #5 from alice/truncate (author Maintainer, 2026-09-11)
|\  
| * 1c2d5d0  feat: add truncate helper (author Alice, 2026-09-10)
|/  
* cc84d0a  (tag: v1.2.0) chore: release 1.2.0 (author Carol, 2026-09-01)

```

## git branch --show-current

```text
feature/x

```

## git remote -v

```text
origin	https://github.com/example/demo (fetch)
origin	https://github.com/example/demo (push)

```

## git status --porcelain

```text
 M CHANGELOG.md

```

## git diff --cached

```text

```

## git diff

```text
diff --git a/CHANGELOG.md b/CHANGELOG.md
index 9e599d9..68ffebc 100644
--- a/CHANGELOG.md
+++ b/CHANGELOG.md
@@ -9,6 +9,7 @@
 ### Fixed
 
 - Fix `slugify()` dropping accented letters ([#6](https://github.com/example/demo/pull/6)) (Bob)
+- Fix `slugify()` keeping leading spaces ([#6](https://github.com/example/demo/pull/6)) (Bob)
 
 ## [1.2.0] - 2026-09-01
 

```

## CHANGELOG.md (with line numbers)

```text
   1  # Changelog
   2  
   3  ## Unreleased
   4  
   5  ### Added
   6  
   7  - Add `truncate()` to shorten long titles ([#5](https://github.com/example/demo/pull/5)) (Alice)
   8  
   9  ### Fixed
  10  
  11  - Fix `slugify()` dropping accented letters ([#6](https://github.com/example/demo/pull/6)) (Bob)
  12  - Fix `slugify()` keeping leading spaces ([#6](https://github.com/example/demo/pull/6)) (Bob)
  13  
  14  ## [1.2.0] - 2026-09-01
  15  
  16  ### Added
  17  
  18  - Add `formatPrice()` ([`3f2a9c1`](https://github.com/example/demo/commit/3f2a9c1)) (Carol)
  19  - Add `slugify()` ([`8d4e7b2`](https://github.com/example/demo/commit/8d4e7b2)) (Carol)
  20  
  21  [1.2.0]: https://github.com/example/demo/releases/tag/v1.2.0
  22  
```

## docs/agents/changelog-policy.md (with line numbers)

```text
   1  # Changelog policy
   2  
   3  - References: commits, pull requests
   4  - Notice: required
   5  - Authors: on
   6  - Version links: release
   7  - Host: auto
   8  - Unreleased: on
   9  - Release branches: release, hotfix
  10  - Draft approval: off
  11  
```
