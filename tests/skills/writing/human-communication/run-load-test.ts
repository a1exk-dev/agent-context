// Runs the human-communication load test on the harness of the session.
//
// Each request of load-requests.json runs `--runs` times in each
// configuration: `description` installs the Skill with no pointer, so only
// its description can load it, and `pointer` also adds the shipped pointer
// text to AGENTS.md. Each run works in a fresh copy of project/ outside this
// repository, with the Skill in the Skill folder of the harness, and the
// prompt does not force the Skill. The copy is on the branch
// `feature/log-level` with 4 commits (a new config option, fetchData, a
// retry test, and a README typo) and a staged change, so that each request
// fits it. A run counts as a load when its run record has a `skill-load`
// step before its first text, its first question, and its first document
// write, and within its first 8 tool calls. A request is correct when its
// load rate is 0.5 or more.
// cspell:ignore fixd

import {
    type LoadRequest,
    loadRun,
    loadTestMain,
} from "../../platform/loops.ts";
import { HERE, prepare, type Setup, SKILL, SKILL_NAME } from "./eval-lib.ts";
import { loadDecision } from "./load-decision.ts";

const USAGE = `Run the human-communication load test on the harness of the session.

Usage:
  bun run-load-test.ts --out <result.json> [--ids 1,5] [--configs description,pointer]
                       [--runs 3] [--jobs 5] [--platform claude] [--model <model>] [--effort <effort>] [--timeout 300]`;

const POINTER_STEP = `printf '\\n' >> AGENTS.md && cat '${SKILL}/references/agents-md-pointer.md' >> AGENTS.md && git commit -q -am 'docs: load the human-communication Skill'`;

const BRANCH_STEPS = [
    "git switch -q -c feature/log-level",
    `printf 'export const LOG_LEVEL = process.env.LOG_LEVEL ?? "info";\\n' > src/config.ts && git add src/config.ts && git commit -q -m 'feat: add the LOG_LEVEL option'`,
    `printf 'import { fetchWithRetry } from "./fetch.ts";\\n\\nexport async function fetchData(url: string): Promise<unknown> {\\n    return (await fetchWithRetry(url)).json();\\n}\\n' > src/data.ts && git add src/data.ts && git commit -q -m 'feat: add fetchData'`,
    `printf 'import { expect, test } from "bun:test";\\nimport { fetchWithRetry } from "./fetch.ts";\\n\\ntest("the retry gets the page", async () => {\\n    const start = Date.now();\\n    await fetchWithRetry("https://example.com");\\n    expect(Date.now() - start).toBeLessThan(1000);\\n});\\n' > src/fetch.test.ts && git add src/fetch.test.ts && git commit -q -m 'test: cover the retry'`,
    "perl -pi -e 's/at fixed times/at fixd times/' README.md && git commit -q -am 'docs: describe the schedule'",
    "perl -pi -e 's/DELAY_MS = 500/DELAY_MS = 1000/' src/fetch.ts && git add src/fetch.ts",
];

const CONFIGS: Record<string, string[]> = {
    description: BRANCH_STEPS,
    pointer: [POINTER_STEP, ...BRANCH_STEPS],
};

// The setup of the test repository in the configuration `config`.
export function loadSetup(config: string): Setup {
    const steps = CONFIGS[config];
    if (!steps)
        throw new Error(
            `unknown configuration ${config}, use ${Object.keys(CONFIGS).join(", ")}`,
        );
    return { steps };
}

if (import.meta.main) {
    await loadTestMain<LoadRequest>(
        USAGE,
        HERE,
        async (request, context, config) => {
            const { work } = prepare(
                {
                    id: 0,
                    name: "load",
                    prompt: "",
                    setup: loadSetup(config),
                    assertions: [],
                },
                (dir) => context.adapter.installSkill(dir, SKILL),
                `hc-load-${config}-`,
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
        },
        { configs: Object.keys(CONFIGS) },
    );
}
