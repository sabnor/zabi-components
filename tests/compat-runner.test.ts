// @vitest-environment node
import { spawn, spawnSync, type ChildProcess } from "node:child_process";
import fs from "node:fs";
import http from "node:http";
import net from "node:net";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { afterAll, afterEach, describe, expect, it } from "vitest";

// @ts-expect-error a script of the repository, in plain JavaScript
import { StepError, UsageError, chooseProfiles, parseArgs, serve, stop } from "../compat/runner.js";

/**
 * The parts of `npm run test:compat` that decide whether a run can be
 * believed, against small servers started here: that the server the tests
 * press is the one the run started, that a stopped server is known to be
 * stopped, and that a run with nothing to check is a mistake.
 *
 * The gate itself takes minutes and needs the registry; these take seconds.
 */
const root = path.join(path.dirname(fileURLToPath(import.meta.url)), "..");
const scratch = fs.mkdtempSync(path.join(os.tmpdir(), "zabi-compat-runner-"));
const IDENTITY = "zabi-components@10.0.0 floor";
const expects = { marker: `data-compat-app="${IDENTITY}"`, what: 'the app of profile "floor" with zabi-components 10.0.0' };
const timings = { answerWithin: 8_000, every: 50, settle: 1_500, identifyWithin: 1_000 };

/** A server that says it is the compatibility app: `node app.js <port> <identity> <started file>`. */
const APP = path.join(scratch, "app.js");
fs.writeFileSync(
    APP,
    `const http = require("node:http");
const fs = require("node:fs");
const [port, identity, started] = process.argv.slice(2);
if (started) fs.writeFileSync(started, String(process.pid));
http.createServer((request, response) => {
    response.setHeader("content-type", "text/html");
    response.end('<main data-compat-app="' + identity + '">app</main>');
}).listen(Number(port), "127.0.0.1");
`,
);
/** A server that cannot take its port, as Node says it: it stops with code 1 after a moment. */
const CANNOT_BIND = path.join(scratch, "cannot-bind.js");
fs.writeFileSync(CANNOT_BIND, `setTimeout(() => { console.error("Error: listen EADDRINUSE"); process.exit(1); }, 600);\n`);
const SLEEPER = path.join(scratch, "sleeper.js");
fs.writeFileSync(SLEEPER, `setInterval(() => {}, 1000);\n`);

function freePort(): Promise<number> {
    return new Promise((resolve) => {
        const probe = net.createServer();
        probe.listen(0, "127.0.0.1", () => {
            const { port } = probe.address() as net.AddressInfo;
            probe.close(() => resolve(port));
        });
    });
}

function listen(port: number, identity: string): Promise<http.Server> {
    return new Promise((resolve) => {
        const server = http.createServer((_request, response) => response.end(`<main data-compat-app="${identity}">somebody else</main>`));
        server.listen(port, "127.0.0.1", () => resolve(server));
    });
}

function answers(port: number): Promise<boolean> {
    return new Promise((resolve) => {
        const request = http.get(`http://127.0.0.1:${port}`, (response) => {
            response.resume();
            resolve(true);
        });
        request.on("error", () => resolve(false));
    });
}

const within = <T>(promise: Promise<T>, ms: number) =>
    Promise.race([promise.then(() => "resolved" as const), new Promise<"pending">((resolve) => setTimeout(() => resolve("pending"), ms))]);

const started: ChildProcess[] = [];
const listeners: http.Server[] = [];
afterEach(async () => {
    for (const child of started.splice(0)) await stop(child);
    for (const server of listeners.splice(0)) await new Promise((resolve) => server.close(resolve));
});
afterAll(() => fs.rmSync(scratch, { recursive: true, force: true }));

const log = (name: string) => path.join(scratch, "logs", `${name}.log`);

describe("serve: the server that answers is the one this run started", () => {
    it("a server of its own that says who it is: returned, and gone after stop", async () => {
        const port = await freePort();
        const child = await serve("browser", process.execPath, [APP, String(port), IDENTITY], { log: log("own"), url: `http://127.0.0.1:${port}`, expects, timings });
        started.push(child);
        expect(child.exitCode).toBeNull();
        expect(await answers(port)).toBe(true);
        await stop(child);
        expect(await answers(port)).toBe(false);
    });

    it("something answers at the address before the server is started: refused, and nothing is started", async () => {
        const port = await freePort();
        listeners.push(await listen(port, IDENTITY));
        const startedFile = path.join(scratch, "started-1");
        const attempt = serve("browser", process.execPath, [APP, String(port), IDENTITY, startedFile], { log: log("taken"), url: `http://127.0.0.1:${port}`, expects, timings });
        await expect(attempt).rejects.toBeInstanceOf(StepError);
        await expect(attempt).rejects.toThrow(/something already answers at http:\/\/127\.0\.0\.1:\d+ \(status 200\) before the server was started/);
        // Even though what answers says it is this very app: it is not this run's process.
        expect(fs.existsSync(startedFile)).toBe(false);
    });

    it("the port is taken while the server starts, and the server stops: the answer is not taken for its own", async () => {
        const port = await freePort();
        const attempt = serve("dev", process.execPath, [CANNOT_BIND], { log: log("raced"), url: `http://127.0.0.1:${port}`, expects, timings });
        // After the look before the start, before the server has given up.
        await new Promise((resolve) => setTimeout(resolve, 200));
        listeners.push(await listen(port, IDENTITY));
        await expect(attempt).rejects.toThrow(/the server stopped with code 1, and something else answers at .*: the answer there is not this run's/);
    });

    it("the server stops before anything answers: said with how it stopped", async () => {
        const port = await freePort();
        const attempt = serve("dev", process.execPath, [CANNOT_BIND], { log: log("stopped"), url: `http://127.0.0.1:${port}`, expects, timings });
        await expect(attempt).rejects.toThrow("the server stopped with code 1 before it answered");
        expect(fs.readFileSync(log("stopped"), "utf8")).toContain("EADDRINUSE");
    });

    it("a command that cannot be started is said as that", async () => {
        const port = await freePort();
        const attempt = serve("dev", path.join(scratch, "no-such-program"), [], { log: log("missing"), url: `http://127.0.0.1:${port}`, expects, timings });
        await expect(attempt).rejects.toThrow(/the server did not start: .*ENOENT.* before it answered/);
    });

    it.each([
        ["another version of the package", "zabi-components@9.1.0 floor"],
        ["another profile", "zabi-components@10.0.0 latest"],
    ])("its own server, serving %s: refused with what the page says, and stopped", async (_name, identity) => {
        const port = await freePort();
        const startedFile = path.join(scratch, `started-${identity.replace(/\W+/g, "-")}`);
        const attempt = serve("browser", process.execPath, [APP, String(port), identity, startedFile], { log: log("wrong"), url: `http://127.0.0.1:${port}`, expects, timings });
        await expect(attempt).rejects.toThrow(`is not the app of profile "floor" with zabi-components 10.0.0: it says it is "${identity}"`);
        const pid = Number(fs.readFileSync(startedFile, "utf8"));
        expect(() => process.kill(pid, 0)).toThrow();
        expect(await answers(port)).toBe(false);
    });

    it("a page that does not say what it is: refused", async () => {
        const port = await freePort();
        const plain = path.join(scratch, "plain.js");
        fs.writeFileSync(plain, `require("node:http").createServer((q, r) => r.end("<main>hello</main>")).listen(${port}, "127.0.0.1");\n`);
        const attempt = serve("browser", process.execPath, [plain], { log: log("plain"), url: `http://127.0.0.1:${port}`, expects, timings });
        await expect(attempt).rejects.toThrow("status 200, and the page does not say what it is");
    });
});

describe("stop: resolves once the process is gone, however it went", () => {
    const sleeper = () => {
        const child = spawn(process.execPath, [SLEEPER], { stdio: "ignore" });
        started.push(child);
        return child;
    };

    it("a running process is stopped", async () => {
        const child = sleeper();
        expect(await within(stop(child), 4_000)).toBe("resolved");
        expect(child.signalCode).toBe("SIGTERM");
    });

    it("a process a signal has already ended: at once, where it used to wait for ever", async () => {
        const child = sleeper();
        const gone = new Promise((resolve) => child.once("close", resolve));
        child.kill("SIGKILL");
        await gone;
        // Ended by a signal: no exit code, which is all the old check looked at.
        expect(child.exitCode).toBeNull();
        expect(child.signalCode).toBe("SIGKILL");
        expect(await within(stop(child), 1_000)).toBe("resolved");
    });

    it("a process that has ended with a code, one that never started, and none", async () => {
        const ended = spawn(process.execPath, ["-e", "process.exit(3)"], { stdio: "ignore" });
        await new Promise((resolve) => ended.once("close", resolve));
        expect(await within(stop(ended), 1_000)).toBe("resolved");
        const never = spawn(path.join(scratch, "no-such-program"), [], { stdio: "ignore" });
        await new Promise((resolve) => never.once("error", resolve));
        expect(await within(stop(never), 1_000)).toBe("resolved");
        expect(await within(stop(undefined), 1_000)).toBe("resolved");
    });
});

describe("the arguments", () => {
    it("--skip-lib-build is not taken with --update-locks", () => {
        expect(() => parseArgs(["--skip-lib-build", "--update-locks"])).toThrow(UsageError);
        expect(() => parseArgs(["--update-locks", "--profile", "floor", "--skip-lib-build"])).toThrow(/--skip-lib-build packs a dist that may be older than the sources/);
        expect(parseArgs(["--skip-lib-build"]).skipLibBuild).toBe(true);
        expect(parseArgs(["--update-locks"]).updateLocks).toBe(true);
    });

    it("the mistakes it knew already are still mistakes", () => {
        expect(() => parseArgs(["--locked", "--update-locks"])).toThrow(UsageError);
        expect(() => parseArgs(["--set", "svelte=5.50.0", "--locked"])).toThrow(UsageError);
        expect(() => parseArgs(["--set", "svelte"])).toThrow(/--set takes name=version/);
        expect(() => parseArgs(["--profile"])).toThrow(/--profile needs a value/);
        expect(() => parseArgs(["--fast"])).toThrow(/unknown argument "--fast"/);
        expect(parseArgs(["--profile", "floor", "--profile=latest", "--keep", "--set", "@sveltejs/kit=2.5.0"])).toEqual({
            profiles: ["floor", "latest"],
            keep: true,
            locked: false,
            updateLocks: false,
            set: { "@sveltejs/kit": "2.5.0" },
            skipLibBuild: false,
        });
    });
});

describe("the profiles of a run", () => {
    const profiles = { floor: { description: "lowest" }, latest: { description: "newest" } };

    it("all of them, or the ones asked for, once each", () => {
        expect(chooseProfiles(profiles, [])).toEqual(["floor", "latest"]);
        expect(chooseProfiles(profiles, ["latest"])).toEqual(["latest"]);
        expect(chooseProfiles(profiles, ["latest", "latest"])).toEqual(["latest"]);
    });

    it("a file without a profile is a mistake, not a run that passes with nothing checked", () => {
        expect(() => chooseProfiles({}, [])).toThrow(UsageError);
        expect(() => chooseProfiles({}, [])).toThrow(/has no profile: there is nothing to run/);
        expect(() => chooseProfiles(undefined, [])).toThrow(UsageError);
        expect(() => chooseProfiles([], [])).toThrow(UsageError);
    });

    it("a name is a profile only when the file has it itself", () => {
        for (const name of ["constructor", "toString", "__proto__", "hasOwnProperty", "nightly"]) {
            expect(() => chooseProfiles(profiles, [name])).toThrow(`there is no profile "${name}" in compat/profiles.json (floor, latest).`);
        }
    });

    it("the real file has its two profiles", () => {
        const file = JSON.parse(fs.readFileSync(path.join(root, "compat/profiles.json"), "utf8"));
        expect(chooseProfiles(file.profiles, [])).toEqual(["floor", "kit2-latest"]);
    });
});

describe("node compat/run.js, from the command line", () => {
    const run = (...args: string[]) => spawnSync(process.execPath, [path.join(root, "compat/run.js"), ...args], { cwd: root, encoding: "utf8", timeout: 20_000 });

    it.each([
        [["--skip-lib-build", "--update-locks"], /--skip-lib-build packs a dist that may be older/],
        [["--profile", "constructor"], /there is no profile "constructor"/],
        [["--profile", "nightly"], /there is no profile "nightly"/],
        [["--fast"], /unknown argument "--fast"/],
    ])("%j ends with code 2 before anything is built", (args, message) => {
        const result = run(...args);
        expect(result.status).toBe(2);
        expect(result.stderr).toMatch(message);
        expect(result.stdout).toBe("");
    });
});
