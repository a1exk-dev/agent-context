// The platform detection of the runners: the harness that a runner starts
// its runs on.

export const PLATFORMS = ["claude", "codex", "opencode"] as const;
export type Platform = (typeof PLATFORMS)[number];

export type Env = Record<string, string | undefined>;

// The marker variable that each harness sets for the commands of its agent.
const MARKERS: Record<
    Platform,
    { name: string; set: (value: string) => boolean }
> = {
    claude: { name: "CLAUDECODE", set: (value) => value === "1" },
    codex: { name: "CODEX_THREAD_ID", set: (value) => value !== "" },
    opencode: { name: "OPENCODE", set: (value) => value === "1" },
};

// The harness of the runner: the `--platform` value when it is given, else
// the harness of the only marker in `env`. No marker or more than one marker
// stops the runner, because a run never guesses the harness.
export function detectPlatform(flag: string | undefined, env: Env): Platform {
    if (flag !== undefined) {
        if (!(PLATFORMS as readonly string[]).includes(flag)) {
            throw new Error(
                `--platform must be claude, codex, or opencode, got '${flag}'`,
            );
        }
        return flag as Platform;
    }
    const found = PLATFORMS.filter((platform) => {
        const value = env[MARKERS[platform].name];
        return value !== undefined && MARKERS[platform].set(value);
    });
    if (found.length !== 1) {
        const names = PLATFORMS.map((p) => MARKERS[p].name).join(", ");
        throw new Error(
            `Found ${found.length === 0 ? "no harness marker" : `the markers of ${found.join(" and ")}`} (${names}). Give the harness with --platform claude|codex|opencode.`,
        );
    }
    return found[0] as Platform;
}

// `env` without the markers of the harnesses other than `platform`, so that a
// run does not see a wrong harness.
export function withoutOtherMarkers(platform: Platform, env: Env): Env {
    const result = { ...env };
    for (const other of PLATFORMS) {
        if (other !== platform) delete result[MARKERS[other].name];
    }
    return result;
}
