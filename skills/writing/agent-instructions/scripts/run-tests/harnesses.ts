// The facts of each harness that the platform files share: the CLI, the
// Skill path in a project, and the variable that marks a session of the
// harness. The environment of a run in a temporary home.

import { join } from "node:path";
import type { Env } from "./platform.ts";

export const HARNESSES = {
    claude: {
        cli: "claude",
        skills: join(".claude", "skills"),
        session: "CLAUDECODE",
    },
    codex: {
        cli: "codex",
        skills: join(".agents", "skills"),
        session: "CODEX_THREAD_ID",
    },
    opencode: {
        cli: "opencode",
        skills: join(".opencode", "skills"),
        session: "OPENCODE",
    },
};

// The Skill path of each harness.
export const SKILL_PATHS = Object.values(HARNESSES).map((item) => item.skills);

const SESSIONS = new Set(Object.values(HARNESSES).map((item) => item.session));

// The environment of a run in the temporary home `home`, so that no
// user-level Skill or setting reaches the run: the variables of `env` that
// `keep` gives true for, with no session variable of a harness, and with
// HOME and the XDG folders in `home`.
export function homeEnv(
    env: Env,
    home: string,
    keep: (name: string) => boolean,
): Env {
    const result: Env = {};
    for (const [name, value] of Object.entries(env)) {
        if (keep(name) && !SESSIONS.has(name)) result[name] = value;
    }
    return {
        ...result,
        HOME: home,
        XDG_CONFIG_HOME: join(home, ".config"),
        XDG_DATA_HOME: join(home, ".local", "share"),
        XDG_STATE_HOME: join(home, ".local", "state"),
        XDG_CACHE_HOME: join(home, ".cache"),
    };
}
