#!/usr/bin/env node
/**
 * The SvelteKit 2 compatibility gate: `npm run test:compat`.
 *
 * The main suite runs on SvelteKit 3. The package also allows SvelteKit 2
 * (`@sveltejs/kit ^2.0.0 || ^3.0.0`) and every Svelte from 5.43.8. This
 * builds the package as it would be published, installs that tarball in a
 * real SvelteKit 2 app (compat/sveltekit-2) once per profile of
 * compat/profiles.json, and checks the app: svelte-check, a build that
 * prerenders every page, the built app in a browser, and a dev server.
 * RELEASING.md § "The SvelteKit 2 gate" says what that proves and what not.
 *
 *   npm run test:compat                         every profile
 *   npm run test:compat -- --profile floor      one profile (repeat for more)
 *   npm run test:compat -- --keep               leave compat/.work/<profile> in place
 *   npm run test:compat -- --locked             install what compat/locks records
 *   npm run test:compat -- --update-locks       record what this run resolved, if it passed
 *   npm run test:compat -- --set svelte=5.50.0  try another version without editing a file
 *   npm run test:compat -- --skip-lib-build     pack the dist that is there
 *
 * Exit code 0 when every profile passed, 1 when one failed, 2 for a mistake
 * in the arguments or the profiles file.
 */
import { spawn, spawnSync } from "node:child_process";
import fs from "node:fs";
import http from "node:http";
import path from "node:path";
import { fileURLToPath } from "node:url";

import { GenerateError, generate, summary as coverageSummary } from "./generate-pages.js";

const here = path.dirname(fileURLToPath(import.meta.url));
const repo = path.join(here, "..");
const appSource = path.join(here, "sveltekit-2");
const workRoot = path.join(here, ".work");
const locksDir = path.join(here, "locks");
const REGISTRY = "https://registry.npmjs.org/";

/** Not copied into the work folder: what an install or a build writes, and the tests, which run from here. */
const NOT_COPIED = new Set(["node_modules", ".svelte-kit", "build", "tests", "playwright.config.ts", "test-results", "package-lock.json"]);

/** The app's configuration files, as they are named in the repository and in the copy that is run. */
const CONFIG_FILES = { "_svelte.config.js": "svelte.config.js", "_vite.config.ts": "vite.config.ts" };

/** The versions a line of the summary names. */
const NAMED = ["@sveltejs/kit", "svelte", "vite", "@sveltejs/vite-plugin-svelte", "esrap", "tailwindcss", "@lucide/svelte", "maplibre-gl", "typescript"];

/** One copy of each, or the app and the components do not share state (Svelte) or icons (the guide's promise). */
const SINGLE = ["svelte", "@lucide/svelte", "@sveltejs/kit"];

class StepError extends Error {
    constructor(step, message, log) {
        super(message);
        this.step = step;
        this.log = log;
    }
}

function usage(message) {
    process.stderr.write(`test:compat: ${message}\nSee the top of compat/run.js for the flags.\n`);
    process.exit(2);
}

function parseArgs(argv) {
    const options = { profiles: [], keep: false, locked: false, updateLocks: false, set: {}, skipLibBuild: false };
    for (let index = 0; index < argv.length; index += 1) {
        const arg = argv[index];
        const next = () => {
            index += 1;
            if (argv[index] === undefined) usage(`${arg} needs a value.`);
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
            if (at < 1) usage(`--set takes name=version, got "${pair}".`);
            options.set[pair.slice(0, at)] = pair.slice(at + 1);
        } else usage(`unknown argument "${arg}".`);
    }
    if (options.locked && options.updateLocks) usage("--locked installs what is recorded; it has nothing new to record.");
    if (Object.keys(options.set).length > 0 && (options.locked || options.updateLocks)) {
        usage("--set tries a version for one run; it does not go with --locked or --update-locks.");
    }
    return options;
}

const readJson = (file) => JSON.parse(fs.readFileSync(file, "utf8"));
const seconds = (ms) => {
    const total = Math.round(ms / 1000);
    return total < 60 ? `${total}s` : `${Math.floor(total / 60)}m ${String(total % 60).padStart(2, "0")}s`;
};
const say = (line = "") => process.stdout.write(`${line}\n`);

/** Runs a command to its end, with its output in a log file. Rejects with the end of the log when it fails. */
function run(step, command, args, { cwd, env, log }) {
    return new Promise((resolve, reject) => {
        fs.mkdirSync(path.dirname(log), { recursive: true });
        const out = fs.openSync(log, "w");
        const child = spawn(command, args, { cwd, env: { ...process.env, ...env }, stdio: ["ignore", out, out] });
        child.on("error", (error) => {
            fs.closeSync(out);
            reject(new StepError(step, `${command} did not start: ${error.message}`, log));
        });
        child.on("close", (code) => {
            fs.closeSync(out);
            if (code === 0) resolve();
            else reject(new StepError(step, `${command} ${args.join(" ")} ended with code ${code}`, log));
        });
    });
}

function tail(file, lines = 40) {
    if (!file || !fs.existsSync(file)) return "";
    const all = fs.readFileSync(file, "utf8").replace(/\u001b\[[0-9;]*[A-Za-z]/g, "").trimEnd().split("\n");
    return all.slice(-lines).join("\n");
}

/** Starts a server and resolves once it answers. The caller stops it by the returned process, never by name. */
async function serve(step, command, args, { cwd, env, log, url }) {
    fs.mkdirSync(path.dirname(log), { recursive: true });
    const out = fs.openSync(log, "w");
    const child = spawn(command, args, { cwd, env: { ...process.env, ...env }, stdio: ["ignore", out, out] });
    let ended = null;
    child.on("close", (code) => {
        ended = code ?? 1;
        fs.closeSync(out);
    });
    const deadline = Date.now() + 120_000;
    while (Date.now() < deadline) {
        if (ended !== null) throw new StepError(step, `the server stopped with code ${ended} before it answered`, log);
        const ok = await new Promise((resolve) => {
            const request = http.get(url, (response) => {
                response.resume();
                resolve(response.statusCode !== undefined && response.statusCode < 500);
            });
            request.on("error", () => resolve(false));
            request.setTimeout(2_000, () => request.destroy());
        });
        if (ok) return child;
        await new Promise((resolve) => setTimeout(resolve, 250));
    }
    child.kill("SIGTERM");
    throw new StepError(step, `the server did not answer at ${url} within two minutes`, log);
}

function stop(child) {
    return new Promise((resolve) => {
        if (!child || child.exitCode !== null) return resolve();
        child.on("close", () => resolve());
        child.kill("SIGTERM");
        setTimeout(() => child.exitCode === null && child.kill("SIGKILL"), 5_000).unref();
    });
}

/** `name → [versions]` of a package-lock.json, without the app itself and without the tarball under test. */
function resolved(lock) {
    const versions = new Map();
    for (const [location, entry] of Object.entries(lock.packages ?? {})) {
        if (location === "" || entry.link) continue;
        const name = location.slice(location.lastIndexOf("node_modules/") + "node_modules/".length);
        if (name === "zabi-components") continue;
        if (!versions.has(name)) versions.set(name, new Set());
        versions.get(name).add(entry.version);
    }
    return versions;
}

/** What differs between the recorded resolution and this run's: `esrap 2.2.1 → 2.3.0`. */
function drift(recorded, now) {
    const lines = [];
    const show = (set) => (set ? [...set].sort().join(", ") : "not installed");
    for (const name of [...new Set([...recorded.keys(), ...now.keys()])].sort()) {
        const before = show(recorded.get(name));
        const after = show(now.get(name));
        if (before !== after) lines.push(`${name} ${before} → ${after}`);
    }
    return lines;
}

/** A lockfile as it is committed: the tarball's entry without its checksum, which every build changes. */
function lockToRecord(lock) {
    const entry = lock.packages?.["node_modules/zabi-components"];
    if (entry) {
        delete entry.integrity;
        delete entry.version;
    }
    return `${JSON.stringify(lock, null, 2)}\n`;
}

function copyApp(to) {
    fs.mkdirSync(to, { recursive: true });
    for (const entry of fs.readdirSync(appSource, { withFileTypes: true })) {
        if (NOT_COPIED.has(entry.name)) continue;
        // `_svelte.config.js` and `_vite.config.ts` get their real names in the copy. Under those names in the
        // repository, the main `npm run check` would find them, try to load them and write an error for each:
        // what they import is installed in the copy only.
        const name = CONFIG_FILES[entry.name] ?? entry.name;
        fs.cpSync(path.join(appSource, entry.name), path.join(to, name), { recursive: true });
    }
}

/** The app's package.json with a profile's versions in place of the floor's. */
function manifestFor(profile, overrides) {
    const manifest = readJson(path.join(appSource, "package.json"));
    const versions = { ...(profile.set ?? {}), ...overrides };
    for (const [name, version] of Object.entries(versions)) {
        const group = ["dependencies", "devDependencies"].find((key) => manifest[key]?.[name] !== undefined);
        if (!group) usage(`"${name}" is not a dependency of compat/sveltekit-2/package.json.`);
        manifest[group][name] = version;
    }
    return manifest;
}

const isExact = (version) => /^\d+\.\d+\.\d+(-[\w.]+)?$/.test(version);

async function runProfile(name, profile, context) {
    const { options, tarball, port } = context;
    const work = path.join(workRoot, name);
    const logs = path.join(workRoot, "logs", name);
    const result = { name, ok: false, steps: [], versions: {}, notes: [], work, logs };
    const started = Date.now();
    let server;
    let current = "prepare";

    const step = async (label, action) => {
        current = label;
        const from = Date.now();
        const detail = await action();
        result.steps.push({ label, ms: Date.now() - from, detail: detail ?? "" });
    };
    const log = (label) => path.join(logs, `${label}.log`);
    const bin = (...parts) => path.join(work, "node_modules", ...parts);

    try {
        fs.rmSync(work, { recursive: true, force: true });
        fs.rmSync(logs, { recursive: true, force: true });
        copyApp(work);
        const manifest = manifestFor(profile, options.set);
        fs.writeFileSync(path.join(work, "package.json"), `${JSON.stringify(manifest, null, 2)}\n`);
        fs.copyFileSync(tarball, path.join(work, "zabi-components.tgz"));
        const recordFile = path.join(locksDir, `${name}.json`);
        const record = fs.existsSync(recordFile) ? readJson(recordFile) : null;

        await step("install", async () => {
            const common = ["--no-audit", "--no-fund", "--ignore-scripts", "--loglevel=error", `--registry=${REGISTRY}`];
            if (options.locked) {
                if (!record) throw new StepError("install", `--locked needs compat/locks/${name}.json, which does not exist`, null);
                fs.writeFileSync(path.join(work, "package-lock.json"), JSON.stringify(record));
                await run("install", "npm", ["ci", ...common], { cwd: work, log: log("install") });
            } else {
                // No lockfile here: the transitive dependencies resolve as they do for someone who installs today.
                await run("install", "npm", ["install", ...common], { cwd: work, log: log("install") });
            }
            const lock = readJson(path.join(work, "package-lock.json"));
            const now = resolved(lock);

            for (const group of ["dependencies", "devDependencies"]) {
                for (const [dependency, wanted] of Object.entries(manifest[group] ?? {})) {
                    if (dependency === "zabi-components") continue;
                    const installed = readJson(bin(dependency, "package.json")).version;
                    if (isExact(wanted) && installed !== wanted) {
                        throw new StepError("install", `${dependency} is pinned to ${wanted} and ${installed} was installed`, log("install"));
                    }
                }
            }
            for (const dependency of NAMED) {
                const file = bin(dependency, "package.json");
                if (fs.existsSync(file)) result.versions[dependency] = readJson(file).version;
            }
            for (const dependency of SINGLE) {
                const copies = now.get(dependency);
                if (copies && copies.size > 1) {
                    throw new StepError("install", `${dependency} is installed ${copies.size} times (${[...copies].join(", ")}): the app and the package must share one`, log("install"));
                }
            }
            const installedTarball = readJson(bin("zabi-components", "package.json"));
            if (fs.lstatSync(bin("zabi-components")).isSymbolicLink()) {
                throw new StepError("install", "zabi-components is a link to a folder, not the packed tarball", log("install"));
            }
            if (fs.existsSync(bin("zabi-components", "src"))) {
                throw new StepError("install", "the installed zabi-components has a src folder: that is not the published package", log("install"));
            }
            result.package = `${installedTarball.name} ${installedTarball.version}`;

            if (!record && !options.updateLocks) result.notes.push(`no recorded resolution yet (compat/locks/${name}.json): run with --update-locks to write one`);
            else if (record) {
                result.drift = drift(resolved(record), now);
                if (options.locked) result.notes.push(`installed what compat/locks/${name}.json records`);
                else if (result.drift.length === 0) result.notes.push(`resolved exactly as compat/locks/${name}.json records`);
                else {
                    result.notes.push(
                        `${result.drift.length} package${result.drift.length === 1 ? "" : "s"} resolved to another version than compat/locks/${name}.json records:`,
                        ...result.drift.slice(0, 12).map((line) => `  ${line}`),
                        ...(result.drift.length > 12 ? [`  … and ${result.drift.length - 12} more`] : []),
                    );
                }
            }
            return `${now.size} packages`;
        });

        await step("pages", async () => {
            const pages = generate({
                out: work,
                catalogFile: bin("zabi-components", "dist/docs/catalog.json"),
                appSource,
            });
            result.pages = pages.pages.length + pages.handWritten.length + 1;
            result.coverage = coverageSummary(pages);
            return `${result.pages} pages`;
        });

        await step("check", async () => {
            await run("check", process.execPath, [bin("@sveltejs/kit", "svelte-kit.js"), "sync"], { cwd: work, log: log("sync") });
            await run("check", process.execPath, [bin("svelte-check", "bin/svelte-check"), "--tsconfig", "./tsconfig.json", "--output", "machine"], {
                cwd: work,
                log: log("check"),
            });
            const completed = /COMPLETED (\d+) FILES (\d+) ERRORS (\d+) WARNINGS/.exec(fs.readFileSync(log("check"), "utf8"));
            if (!completed) throw new StepError("check", "svelte-check did not say how it ended", log("check"));
            result.checkWarnings = Number(completed[3]);
            return `${completed[1]} files, ${completed[2]} errors, ${completed[3]} warnings`;
        });

        await step("build", async () => {
            await run("build", process.execPath, [bin("vite", "bin/vite.js"), "build"], { cwd: work, log: log("build") });
            const prerendered = path.join(work, ".svelte-kit/output/prerendered/pages");
            const count = fs.existsSync(prerendered) ? fs.readdirSync(prerendered, { recursive: true }).filter((file) => String(file).endsWith(".html")).length : 0;
            return `${count} pages prerendered`;
        });

        const playwright = async (label, mode, baseURL) => {
            const report = path.join(logs, `${label}.json`);
            let failure;
            try {
                await run(label, process.execPath, [path.join(repo, "node_modules/@playwright/test/cli.js"), "test", "-c", path.join(appSource, "playwright.config.ts")], {
                    cwd: repo,
                    log: log(label),
                    env: {
                        COMPAT_APP_DIR: work,
                        COMPAT_PROFILE: name,
                        COMPAT_MODE: mode,
                        COMPAT_BASE_URL: baseURL,
                        COMPAT_OUTPUT: path.join(logs, `${label}-results`),
                        COMPAT_DEV_CONSOLE: path.join(logs, "dev-console.log"),
                        PLAYWRIGHT_JSON_OUTPUT_NAME: report,
                        PLAYWRIGHT_BROWSERS_PATH: process.env.PLAYWRIGHT_BROWSERS_PATH ?? "",
                        FORCE_COLOR: "0",
                    },
                });
            } catch (error) {
                failure = error;
            }
            const stats = fs.existsSync(report) ? readJson(report).stats : null;
            if (failure) throw failure;
            if (!stats || stats.expected === 0) throw new StepError(label, "Playwright ran no test", log(label));
            return `${stats.expected} tests`;
        };

        await step("browser", async () => {
            const url = `http://127.0.0.1:${port}`;
            server = await serve("browser", process.execPath, ["build/index.js"], {
                cwd: work,
                env: { PORT: String(port), HOST: "127.0.0.1", ORIGIN: url },
                log: log("browser-server"),
                url,
            });
            const detail = await playwright("browser", "build", url);
            await stop(server);
            server = undefined;
            return detail;
        });

        await step("dev", async () => {
            const devPort = port + 1;
            const url = `http://127.0.0.1:${devPort}`;
            const start = (label) =>
                serve("dev", process.execPath, [bin("vite", "bin/vite.js"), "dev", "--host", "127.0.0.1", "--port", String(devPort), "--strictPort"], {
                    cwd: work,
                    env: { FORCE_COLOR: "0" },
                    log: log(label),
                    url,
                });
            // Two servers, one after the other. The first is there for Vite to find and bundle the app's
            // dependencies: while it does, it reloads pages and answers some requests with an error, all of
            // which is about Vite and none of it about the app, so that server's output and that pass are left
            // out. The second starts with the dependencies in place and compiles every file again: what it
            // writes, compiler warnings included, and what the browser console says, is what is read.
            server = await start("dev-warm-up-server");
            await playwright("dev-warm-up", "dev", url).catch(() => {});
            await stop(server);
            server = await start("dev-server");
            fs.rmSync(path.join(logs, "dev-console.log"), { force: true });
            let failure;
            let detail;
            try {
                detail = await playwright("dev", "dev", url);
            } catch (error) {
                failure = error;
            }
            await stop(server);
            server = undefined;
            result.dev = readDevOutput(log("dev-server"), path.join(logs, "dev-console.log"), profile.devOutput ?? []);
            if (failure) throw failure;
            const { unexplained } = result.dev;
            if (unexplained.length > 0) {
                throw new StepError(
                    "dev",
                    `${unexplained.length} message${unexplained.length === 1 ? "" : "s"} from the dev server or the browser console that no entry of "devOutput" in compat/profiles.json explains (listed above)`,
                    null,
                );
            }
            return detail;
        });

        if (options.updateLocks) {
            fs.mkdirSync(locksDir, { recursive: true });
            fs.writeFileSync(path.join(locksDir, `${name}.json`), lockToRecord(readJson(path.join(work, "package-lock.json"))));
            result.notes.push(`recorded this resolution in compat/locks/${name}.json`);
        }
        result.ok = true;
    } catch (error) {
        if (error instanceof GenerateError) {
            result.failure = { step: current, message: error.message, log: null };
        } else if (error instanceof StepError) {
            result.failure = { step: error.step, message: error.message, log: error.log };
        } else throw error;
    } finally {
        await stop(server);
        result.ms = Date.now() - started;
    }
    return result;
}

/**
 * What `vite dev` wrote while the dev tests ran, without its banner, and what the browser console said
 * (warnings, errors and exceptions, which compat/sveltekit-2/tests/dev.spec.ts writes down).
 *
 * Each message is matched against the profile's `devOutput` in compat/profiles.json: an entry there is a
 * pattern and the reason the message is expected (who writes it, and why it is not the package's). A message
 * no entry matches fails the profile. The summary counts the expected ones by reason and prints the rest.
 */
function readDevOutput(serverLog, consoleLog, rules) {
    const banner = /^\s*(VITE v|➜|Forced re-optimization|Port \d+ is in use)|\[vite\] (\(client\) |\(ssr\) )?(✨ )?(new dependencies optimized|optimized dependencies changed|page reload|hmr update|Re-optimizing)/;
    // A message can take several lines: the address of its explanation, an indented continuation, and for
    // SvelteKit 2.0's layout check the file on the line before.
    const continues = (line) => /^\t/.test(line) || /^https:\/\/svelte\.dev\/e\//.test(line) || /`<slot \/>` missing/.test(line);
    const server = [];
    if (fs.existsSync(serverLog)) {
        const lines = fs
            .readFileSync(serverLog, "utf8")
            .replace(/\u001b\[[0-9;]*[A-Za-z]/g, "")
            .split("\n")
            .map((line) => line.trimEnd().replace(/^\d+:\d+:\d+ [AP]M /, ""))
            .filter((line) => line.trim() && !banner.test(line));
        for (const line of lines) {
            if (continues(line) && server.length > 0) server[server.length - 1] += ` ${line.trim()}`;
            else server.push(line);
        }
    }
    const browser = fs.existsSync(consoleLog) ? fs.readFileSync(consoleLog, "utf8").trim().split("\n").filter(Boolean) : [];
    const compiled = rules.map((rule) => ({ ...rule, pattern: new RegExp(rule.match), count: 0 }));
    const unexplained = [];
    const sort = (messages, from) => {
        for (const message of new Set(messages)) {
            const rule = compiled.find((candidate) => candidate.pattern.test(message));
            if (rule) rule.count += 1;
            else unexplained.push(`${from}: ${message}`);
        }
    };
    sort(server, "vite dev");
    sort(browser, "browser console");
    return {
        messages: new Set(server).size + new Set(browser).size,
        explained: compiled.filter((rule) => rule.count > 0),
        unused: compiled.filter((rule) => rule.count === 0 && !rule.sometimes),
        unexplained,
    };
}

function report(result) {
    const versions = NAMED.filter((name) => result.versions[name]).map((name) => `${name} ${result.versions[name]}`).join(", ");
    say();
    say(`${result.ok ? "PASS" : "FAIL"}  ${result.name}  ${seconds(result.ms)}`);
    if (versions) say(`  ${versions}`);
    if (result.steps.length > 0) say(`  ${result.steps.map((step) => `${step.label} ${seconds(step.ms)}${step.detail ? ` (${step.detail})` : ""}`).join(" · ")}`);
    if (result.coverage) say(`  ${result.coverage}`);
    for (const note of result.notes) say(`  ${note}`);
    if (result.dev) {
        const { dev } = result;
        if (dev.messages === 0) say("  dev: the server wrote nothing but its banner, and the browser console no warning and no error");
        for (const rule of dev.explained) say(`  dev: ${rule.count} expected message${rule.count === 1 ? "" : "s"}: ${rule.reason}`);
        for (const rule of dev.unused) say(`  dev: an entry of "devOutput" in compat/profiles.json matched nothing and can go: ${rule.match}`);
        if (dev.messages > 0 && dev.unexplained.length === 0) say("  dev: nothing else from the server, and nothing else in the browser console");
        if (dev.unexplained.length > 0) {
            say(`  dev: ${dev.unexplained.length} message${dev.unexplained.length === 1 ? "" : "s"} not expected:`);
            for (const line of dev.unexplained.slice(0, 20)) say(`    ${line.slice(0, 400)}`);
        }
    }
    if (result.failure) {
        say(`  failed at "${result.failure.step}": ${result.failure.message}`);
        const end = tail(result.failure.log);
        if (end) {
            say(`  the end of ${path.relative(repo, result.failure.log)}:`);
            for (const line of end.split("\n")) say(`    ${line}`);
        }
        if (result.drift?.length > 0) {
            say(`  Third-party versions have changed since the last recorded pass (above). To see whether they are the cause,`);
            say(`  install the recorded ones: npm run test:compat -- --profile ${result.name} --locked`);
        }
    }
}

async function main() {
    const options = parseArgs(process.argv.slice(2));
    const { profiles } = readJson(path.join(here, "profiles.json"));
    const names = options.profiles.length > 0 ? options.profiles : Object.keys(profiles);
    for (const name of names) if (!profiles[name]) usage(`there is no profile "${name}" in compat/profiles.json (${Object.keys(profiles).join(", ")}).`);

    const port = Number(process.env.PLAYWRIGHT_PORT ?? "5199");
    const started = Date.now();
    fs.mkdirSync(workRoot, { recursive: true });

    say(`test:compat: profiles ${names.join(", ")}${options.locked ? ", locked" : ""}`);
    const libLog = path.join(workRoot, "logs", "build-lib.log");
    let tarball;
    try {
        if (!options.skipLibBuild) {
            const from = Date.now();
            await run("build:lib", "npm", ["run", "build:lib"], { cwd: repo, log: libLog });
            say(`  built the package (npm run build:lib, ${seconds(Date.now() - from)})`);
        } else if (!fs.existsSync(path.join(repo, "dist/index.js"))) {
            throw new StepError("build:lib", "--skip-lib-build, and there is no dist to pack", null);
        }
        const packed = spawnSync("npm", ["pack", "--json", "--ignore-scripts", "--pack-destination", workRoot], { cwd: repo, encoding: "utf8" });
        if (packed.status !== 0) throw new StepError("pack", `npm pack failed:\n${packed.stderr}`, null);
        const [info] = JSON.parse(packed.stdout);
        tarball = path.join(workRoot, info.filename);
        say(`  packed ${info.filename} (${info.entryCount} files)`);
    } catch (error) {
        if (!(error instanceof StepError)) throw error;
        say(`FAIL  ${error.step}: ${error.message}`);
        const end = tail(error.log);
        if (end) say(end);
        process.exit(1);
    }

    const results = [];
    for (const name of names) {
        say(`  ${name}: ${profiles[name].description}`);
        const result = await runProfile(name, profiles[name], { options, tarball, port });
        results.push(result);
        report(result);
    }

    const failed = results.filter((result) => !result.ok);
    for (const result of results) {
        // A failed profile stays, with its logs, so it can be looked at; a passed one goes unless --keep.
        if (result.ok && !options.keep) fs.rmSync(result.work, { recursive: true, force: true });
    }
    if (failed.length === 0 && !options.keep) fs.rmSync(workRoot, { recursive: true, force: true });
    else fs.rmSync(tarball, { force: true });

    say();
    say(`test:compat: ${results.length - failed.length} of ${results.length} profiles passed in ${seconds(Date.now() - started)}`);
    for (const result of results) say(`  ${result.ok ? "pass" : "FAIL"}  ${result.name.padEnd(12)} ${seconds(result.ms)}`);
    if (failed.length > 0 || options.keep) say(`  kept: ${path.relative(repo, workRoot)} (the app of each profile kept, and logs/)`);
    process.exit(failed.length === 0 ? 0 : 1);
}

main().catch((error) => {
    process.stderr.write(`test:compat: ${error.stack ?? error}\n`);
    process.exit(1);
});
