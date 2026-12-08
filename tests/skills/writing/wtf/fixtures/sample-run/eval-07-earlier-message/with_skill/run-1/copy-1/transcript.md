TEXT:
0.4.0 is staged on `release/0.4.0`: the changelog entry is in, the version bump landed in `package.json`, and CI went green on the second attempt after the cspell cache miss. The tag waits on your OK because the `main` ruleset needs the `source-branch` job, which only runs once the PR from `release/0.4.0` exists — so the order is PR, green check, merge, then I tag `v0.4.0` on the merge commit.

FINAL RESULT (completed):
0.4.0 is staged on `release/0.4.0`: the changelog entry is in, the version bump landed in `package.json`, and CI went green on the second attempt after the cspell cache miss. The tag waits on your OK because the `main` ruleset needs the `source-branch` job, which only runs once the PR from `release/0.4.0` exists — so the order is PR, green check, merge, then I tag `v0.4.0` on the merge commit.
