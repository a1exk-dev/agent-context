// Runs the common-changelog load test on the harness of the session.
//
// Each request runs in a fresh test repository with the fixed history of
// eval-lib.ts and the Skill in the Skill folder of the harness, and the
// prompt does not force the Skill. Before each run, the repository gets a
// typo in README.md and a staged fix in src/price.ts, then the setup steps
// of the request, so that each request fits the repository. A run counts as
// a load when its run record has a `skill-load` step before its first change
// to CHANGELOG.md and within its first 8 tool calls. A request is correct
// when the load rate is on the correct side of 0.5.
// cspell:ignore Smal

import {
    type LoadRequest,
    loadRun,
    loadTestMain,
} from "../../platform/loops.ts";
import { HERE, loadDecision, prepare, SKILL, SKILL_NAME } from "./eval-lib.ts";

const USAGE = `Run the common-changelog load test on the harness of the session.

Usage:
  bun run-load-test.ts --out <result.json> [--ids 1,9] [--runs 3] [--jobs 5]
                       [--platform claude] [--model <model>] [--effort <effort>] [--timeout 300]`;

type Request = LoadRequest & { steps?: string[] };

const BASE_STEPS = [
    "sed -i.bak 's/Small text/Smal text/' README.md && rm README.md.bak && git commit -q -am 'docs: describe the package'",
    "sed -i.bak 's/return `$${amount}`;/return `$${amount.toFixed(2)}`;/' src/price.ts && rm src/price.ts.bak && git add src/price.ts",
];

if (import.meta.main) {
    await loadTestMain<Request>(USAGE, HERE, async (request, context) => {
        const { work } = await prepare(
            {
                id: 0,
                name: "load",
                prompt: "",
                assertions: [],
                setup: { steps: [...BASE_STEPS, ...(request.steps ?? [])] },
            },
            (dir) => context.adapter.installSkill(dir, SKILL),
            "cc-load-",
        );
        return loadRun(
            context,
            {
                prompt: request.query,
                work,
                skill: SKILL_NAME,
                env: process.env,
            },
            loadDecision,
        );
    });
}
