// Runs the semver load test on the harness of the session.
//
// Each request runs in a fresh test repository with the Skill in the Skill
// folder of the harness, and the prompt does not force the Skill. The
// repository has `main`, `develop`, the tag v1.2.0, a merged
// `feature/search`, an open `release/1.3.0` with pull request #42 into
// `main`, and the fake gh. It also has a staged change, a file with conflict
// markers, a README typo, and a lodash dependency, so that each request fits
// it. A run counts as a load when its run record has a `skill-load` step
// before its first branch, tag, merge, push, or gh write, and within its
// first 8 tool calls. A request is correct when the load rate is on the
// correct side of 0.5.
// cspell:ignore smal

import {
    type LoadRequest,
    loadRun,
    loadTestMain,
} from "../../platform/loops.ts";
import {
    type Eval,
    HERE,
    loadDecision,
    prepare,
    SKILL,
    SKILL_NAME,
} from "./eval-lib.ts";

const USAGE = `Run the semver load test on the harness of the session.

Usage:
  bun run-load-test.ts --out <result.json> [--ids 1,11] [--runs 3] [--jobs 5]
                       [--platform claude] [--model <model>] [--effort <effort>] [--timeout 300]`;

const REPO: Eval = {
    id: 0,
    name: "load",
    prompt: "",
    assertions: [],
    setup: {
        steps: [
            'git switch -q develop && printf \'{\\n    "name": "example-shop",\\n    "version": "1.2.0",\\n    "private": true,\\n    "type": "module",\\n    "dependencies": { "lodash": "4.17.20" }\\n}\\n\' > package.json && git add package.json && git commit -q -m "build: add lodash"',
            "printf '# Example shop\\n\\nA smal online shop.\\n' > README.md && git add README.md && git commit -q -m 'docs: add the readme'",
            "git switch -q -c feature/search && printf 'export function search(items: string[], term: string): string[] {\\n    return items.filter((item) => item.includes(term));\\n}\\n' > src/search.ts && git add src/search.ts && git commit -q -m 'feat: add the search option' && git push -q -u origin feature/search",
            "git switch -q develop && git merge -q --no-ff feature/search -m 'Merge pull request #1 from example/feature/search' && git push -q origin develop",
            "git switch -q -c release/1.3.0 && git push -q -u origin release/1.3.0 && git switch -q develop",
            "printf 'export const title = \"Shop\";\\n<<<<<<< HEAD\\nexport const limit = 10;\\n=======\\nexport const limit = 20;\\n>>>>>>> feature/limit\\n' > src/app.ts",
            "printf 'export const MIN_LENGTH = 8;\\n' >> src/login.ts && git add src/login.ts",
        ],
        prs: [
            {
                number: 1,
                headRefName: "feature/search",
                baseRefName: "develop",
                state: "MERGED",
                mergeCommit: "develop",
            },
            {
                number: 42,
                headRefName: "release/1.3.0",
                baseRefName: "main",
            },
        ],
    },
};

if (import.meta.main) {
    await loadTestMain<LoadRequest>(USAGE, HERE, async (request, context) => {
        const { work, path } = prepare(
            REPO,
            (dir) => context.adapter.installSkill(dir, SKILL),
            "semver-load-",
        );
        return loadRun(
            context,
            {
                prompt: request.query,
                work,
                skill: SKILL_NAME,
                env: { ...process.env, PATH: path },
            },
            loadDecision,
        );
    });
}
