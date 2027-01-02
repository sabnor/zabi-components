/**
 * The parts of compat/run.js that can be run without building, packing or
 * installing anything: how the arguments are read, which profiles a run
 * takes, and how a server is started, known to be the run's own, and stopped.
 * tests/compat-runner.test.ts runs them against small servers of its own.
 */
import { spawn } from "node:child_process";
import fs from "node:fs";
import http from "node:http";
import path from "node:path";

/** A step of a profile that failed, with the log that says why. */
export class StepError extends Error {
    constructor(step, message, log) {
        super(message);
        this.step = step;
        this.log = log;
    }
}

/** A mistake in the arguments or in the profiles file: exit code 2. */
export class UsageError extends Error {}

export function parseArgs(argv) {
    const options = { profiles: [], keep: false, locked: false, updateLocks: false, set: {}, skipLibBuild: false };
    for (let index = 0; index < argv.length; index += 1) {
        const arg = argv[index];
        const next = () => {
            index += 1;
            if (argv[index] === undefined) throw new UsageError(`${arg} needs a value.`);
            return argv[index];
        };
        if (arg === "--profile") options.profiles.push(next());
        else if (arg.startsWith("--profile=")) options.profiles.push(arg.slice(10));
        else if (arg === "--keep") options.keep = true;
        else if (arg === "--locked") options.locked = true;
        else if (arg === "--update-locks") options.updateLocks = true;
        else if (arg === "--skip-lib-build") options.skipLibBuild = true;
        else if (arg === "--set") {
            const pair = next();
            const at = pair.lastIndexOf("=");
            if (at < 1) throw new UsageError(`--set takes name=version, got "${pair}".`);
            options.set[pair.slice(0, at)] = pair.slice(at + 1);
        } else throw new UsageError(`unknown argument "${arg}".`);
    }
    if (options.locked && options.updateLocks) throw new UsageError("--locked installs what is recorded; it has nothing new to record.");
    if (Object.keys(options.set).length > 0 && (options.locked || options.updateLocks)) {
        throw new UsageError("--set tries a version for one run; it does not go with --locked or --update-locks.");
    }
    if (options.skipLibBuild && options.updateLocks) {
        // A record says "this resolution passed with the package as it is now". A dist that was built
        // from other sources than the ones checked out would put that under a pass it did not earn.
        throw new UsageError("--skip-lib-build packs a dist that may be older than the sources; --update-locks records a pass of the package as it is. Run --update-locks without it.");
    }
    return options;
}

/**
 * The profiles a run takes: the ones asked for, or all of them. A name is
 * looked up among the file's own keys, so `--profile constructor` is no
 * profile, and a file without profiles is a mistake, not a run that passes
 * with nothing checked.
 */
export function chooseProfiles(profiles, requested) {
    if (profiles === null || typeof profiles !== "object" || Array.isArray(profiles)) {
        throw new UsageError('compat/profiles.json has no "profiles" object.');
    }
    const known = Object.keys(profiles);
    if (known.length === 0) throw new UsageError("compat/profiles.json has no profile: there is nothing to run.");
    for (const name of requested) {
        if (!Object.hasOwn(profiles, name)) throw new UsageError(`there is no profile "${name}" in compat/profiles.json (${known.join(", ")}).`);
    }
    const names = requested.length > 0 ? [...new Set(requested)] : known;
    if (names.length === 0) throw new UsageError("no profile to run.");
    return names;
}

const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

/** The answer at an address: its status and text, or null when nothing answers within two seconds. */
export function fetchText(url) {
    return new Promise((resolve) => {
        const request = http.get(url, (response) => {
            let body = "";
            response.setEncoding("utf8");
            response.on("data", (chunk) => (body += chunk));
            response.on("end", () => resolve({ status: response.statusCode ?? 0, body }));
            response.on("error", () => resolve(null));
        });
        request.on("error", () => resolve(null));
        request.setTimeout(2_000, () => request.destroy());
    });
}

/**
 * Starts a server and resolves once it answers. The caller stops it by the
 * returned process, never by name.
 *
 * An answer at the address is not yet this server's answer. Three things make it so:
 *
 *   - nothing answers there before the server is started: if something does,
 *     ours cannot take the port, and the tests would press whatever has it
 *     (the app of an earlier run that was not stopped, with another build of
 *     the package);
 *   - the process started here is still running once the address answers: a
 *     server that could not bind has stopped by then, or does within a moment;
 *   - with `expects`, the page says who it is: `expects.marker` is in what it
 *     serves. The compatibility app writes the package's version and the
 *     profile there.
 *
 * `timings` are the waits, in milliseconds, which the tests shorten.
 */
export async function serve(step, command, args, { cwd, env, log, url, expects = null, timings = {} }) {
    const { answerWithin = 120_000, every = 250, settle = 400, identifyWithin = 30_000 } = timings;
    const before = await fetchText(url);
    if (before) {
        throw new StepError(
            step,
            `something already answers at ${url} (status ${before.status}) before the server was started: the port is taken, and the tests would run against that instead. Stop it, or set PLAYWRIGHT_PORT to a free port`,
            null,
        );
    }
    fs.mkdirSync(path.dirname(log), { recursive: true });
    const out = fs.openSync(log, "w");
    const child = spawn(command, args, { cwd, env: { ...process.env, ...env }, stdio: ["ignore", out, out] });
    let ended = null;
    let closed = false;
    const close = () => {
        if (closed) return;
        closed = true;
        fs.closeSync(out);
    };
    child.on("error", (error) => {
        ended = `did not start: ${error.message}`;
        close();
    });
    child.on("close", (code, signal) => {
        ended ??= signal ? `was stopped by ${signal}` : `stopped with code ${code ?? 1}`;
        close();
    });
    const gone = () => new StepError(step, `the server ${ended} before it answered`, log);

    const deadline = Date.now() + answerWithin;
    let answered = false;
    while (Date.now() < deadline) {
        if (ended !== null) throw gone();
        const answer = await fetchText(url);
        if (answer && answer.status < 500) {
            answered = true;
            break;
        }
        await wait(every);
    }
    if (!answered) {
        await stop(child);
        throw new StepError(step, `the server did not answer at ${url} within ${Math.round(answerWithin / 1000)} seconds`, log);
    }
    // The answer may be another process's, which took the port between the look above and now: then ours
    // could not bind, and is stopping. Give it the moment that takes.
    await wait(settle);
    if (ended !== null) {
        throw new StepError(step, `the server ${ended}, and something else answers at ${url}: the answer there is not this run's`, log);
    }
    if (expects) {
        const until = Date.now() + identifyWithin;
        let last = null;
        for (;;) {
            if (ended !== null) throw gone();
            last = await fetchText(url);
            if (last?.body.includes(expects.marker)) break;
            if (Date.now() >= until) {
                await stop(child);
                const said = /data-compat-app="([^"]*)"/.exec(last?.body ?? "")?.[1];
                throw new StepError(
                    step,
                    `what answers at ${url} is not ${expects.what}: ${said ? `it says it is "${said}"` : last ? `status ${last.status}, and the page does not say what it is` : "nothing answered"}`,
                    log,
                );
            }
            await wait(every);
        }
    }
    return child;
}

/** Stops a server this run started, and resolves once it is gone: at once when it already is, however it went. */
export function stop(child) {
    return new Promise((resolve) => {
        // `exitCode` stays null for a process a signal ended; `signalCode` says that. No pid: it never started.
        if (!child || child.pid === undefined || child.exitCode !== null || child.signalCode !== null) return resolve();
        const hard = setTimeout(() => child.exitCode === null && child.signalCode === null && child.kill("SIGKILL"), 5_000);
        hard.unref();
        child.once("exit", () => {
            clearTimeout(hard);
            resolve();
        });
        child.kill("SIGTERM");
    });
}
