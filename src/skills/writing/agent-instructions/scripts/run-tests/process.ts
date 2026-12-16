// The child processes of the engine: the PATH search, a run with a time
// limit, and the Git state of a project copy.

import { spawn, spawnSync } from "node:child_process";
import { accessSync, constants, existsSync } from "node:fs";
import { delimiter, dirname, join } from "node:path";
import type { Env, GitState } from "./platform.ts";

// True when a folder of the PATH holds the executable `name`.
export function onPath(name: string, env: Env): boolean {
    const extensions = process.platform === "win32" ? [".exe"] : [""];
    for (const dir of (env.PATH ?? "").split(delimiter).filter(Boolean)) {
        for (const extension of extensions) {
            try {
                accessSync(join(dir, name + extension), constants.X_OK);
                return true;
            } catch {}
        }
    }
    return false;
}

export type Ran = {
    stdout: string;
    stderr: string;
    timedOut: boolean;
    // True when `stopAt` stopped the command.
    stopped: boolean;
};

// Runs `command` and stops it after `timeoutSeconds`, on `signal`, or at
// the first stdout line for which `stopAt` gives true.
export function runTimed(
    command: string,
    args: string[],
    options: {
        cwd: string;
        env: Env;
        timeoutSeconds: number;
        signal: AbortSignal;
        stopAt?: (line: string) => boolean;
    },
): Promise<Ran> {
    return new Promise((resolve) => {
        const ran: Ran = {
            stdout: "",
            stderr: "",
            timedOut: false,
            stopped: false,
        };
        let checked = 0;
        const child = spawn(command, args, {
            cwd: options.cwd,
            env: options.env,
            stdio: ["ignore", "pipe", "pipe"],
            signal: options.signal,
        });
        child.stdout.setEncoding("utf8").on("data", (data) => {
            ran.stdout += data;
            const end = ran.stdout.lastIndexOf("\n");
            if (!options.stopAt || ran.stopped || end < checked) return;
            const lines = ran.stdout.slice(checked, end).split("\n");
            checked = end + 1;
            if (lines.some(options.stopAt)) {
                ran.stopped = true;
                child.kill();
            }
        });
        child.stderr.setEncoding("utf8").on("data", (data) => {
            ran.stderr += data;
        });
        const timer = setTimeout(() => {
            ran.timedOut = true;
            child.kill();
        }, options.timeoutSeconds * 1000);
        const done = () => {
            clearTimeout(timer);
            resolve(ran);
        };
        child.on("error", (error) => {
            ran.stderr += `${error.message}\n`;
            done();
        });
        child.on("close", done);
    });
}

// The Git state of `dir`, or null when `dir` is not a Git repository or Git
// is not there. Git does not look above `dir` for a repository.
export function gitState(dir: string): GitState | null {
    if (!existsSync(join(dir, ".git"))) return null;
    const git = (args: string[]) =>
        spawnSync("git", args, {
            cwd: dir,
            encoding: "utf8",
            env: { ...process.env, GIT_CEILING_DIRECTORIES: dirname(dir) },
        });
    const status = git(["status", "--porcelain"]);
    if (status.status !== 0) return null;
    const head = git(["rev-parse", "HEAD"]);
    return {
        head: head.status === 0 ? head.stdout.trim() : null,
        status: status.stdout.split("\n").filter(Boolean),
    };
}
