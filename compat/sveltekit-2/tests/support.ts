import { expect, type Page, type TestInfo } from "@playwright/test";
import fs from "node:fs";
import path from "node:path";

/** What compat/generate-pages.js wrote for the app under test. */
export interface Manifest {
    package: { name: string; version: string };
    profile: string | null;
    identity: string;
    components: { name: string; route: string | null; examples: number; draws: string[]; covered: string | null }[];
    pages: { name: string; route: string }[];
    handWritten: string[];
    prerendered: string[];
}

export const appDir = process.env.COMPAT_APP_DIR!;
export const manifest: Manifest = JSON.parse(fs.readFileSync(path.join(appDir, "src/lib/compat-manifest.json"), "utf8"));

/**
 * What a page may do that would otherwise fail it, each with the reason. `route` is a page of the app or "*";
 * `kind` is what watch() records; `match` is tested against the URL or the message.
 */
const ALLOWED: { route: string; kind: Problem["kind"]; match: RegExp; reason: string }[] = [
    {
        route: "/components/Avatar",
        kind: "response",
        match: /\/media\/missing\.jpg$/,
        reason: "The example of a picture that does not load: the address is meant to be missing, and the initials show instead.",
    },
    {
        route: "/components/Avatar",
        kind: "console",
        match: /Failed to load resource: the server responded with a status of 404/,
        reason: "What the browser writes for the missing picture above.",
    },
    {
        route: "/components/MediaGrid",
        kind: "response",
        match: /\/media\/missing\.jpg$/,
        reason: "The example of a file whose thumbnail does not load.",
    },
    {
        route: "/components/MediaGrid",
        kind: "console",
        match: /Failed to load resource: the server responded with a status of 404/,
        reason: "What the browser writes for the missing thumbnail above.",
    },
    {
        route: "/components/OptimizedImage",
        kind: "response",
        match: /\/svelte\.svg$/,
        reason: "The example's second picture, /svelte.svg, is not among the docs site's static files either: it is a 404 there too.",
    },
    {
        route: "/components/OptimizedImage",
        kind: "console",
        match: /Failed to load resource: the server responded with a status of 404/,
        reason: "What the browser writes for the missing picture above.",
    },
    {
        route: "/extra/MapView",
        kind: "console",
        match: /GL Driver Message .* GPU stall due to ReadPixels/,
        reason: "Chromium's own note about WebGL drawn without a graphics card, as on a machine that runs tests. Not from the page.",
    },
];

export interface Problem {
    kind: "console" | "exception" | "request" | "response";
    text: string;
}

/**
 * Records everything that should not happen on a page: a console error or warning (a hydration mismatch is a
 * warning), an uncaught exception, a request that failed and a response from 400 up. A request to another
 * host is answered here with an empty picture, so the run needs no network and no example can fail on someone
 * else's server; those addresses are returned as `external`.
 */
export async function watch(page: Page, route: string) {
    const problems: Problem[] = [];
    const allowed: string[] = [];
    const external: string[] = [];
    const origin = new URL(process.env.COMPAT_BASE_URL!).origin;
    const record = (problem: Problem) => {
        const rule = ALLOWED.find((entry) => (entry.route === "*" || entry.route === route) && entry.kind === problem.kind && entry.match.test(problem.text));
        if (rule) allowed.push(`${problem.kind}: ${problem.text}`);
        else problems.push(problem);
    };

    await page.route(
        (url) => url.origin !== origin && (url.protocol === "http:" || url.protocol === "https:"),
        async (request) => {
            external.push(request.request().url());
            await request.fulfill({
                status: 200,
                contentType: "image/svg+xml",
                body: '<svg xmlns="http://www.w3.org/2000/svg" width="1" height="1"/>',
            });
        },
    );
    page.on("console", (message) => {
        if (message.type() === "error" || message.type() === "warning") record({ kind: "console", text: `${message.type()}: ${message.text()}` });
    });
    page.on("pageerror", (error) => record({ kind: "exception", text: error.stack ?? error.message }));
    page.on("requestfailed", (request) => record({ kind: "request", text: `${request.url()} ${request.failure()?.errorText ?? ""}` }));
    page.on("response", (response) => {
        if (response.status() >= 400) record({ kind: "response", text: `${response.status()} ${response.url()}` });
    });

    const list = () => problems.map((problem) => `${problem.kind}: ${problem.text}`);
    return {
        external,
        allowed,
        /** Waits for the page to hydrate. When it does not, the failure says what the page reported meanwhile. */
        async hydrated() {
            try {
                await waitForHydration(page);
            } catch (error) {
                throw new Error(`${route} did not hydrate within 30 seconds. What the page reported:\n${list().join("\n") || "(nothing)"}`, { cause: error });
            }
        },
        /** Fails with every problem recorded so far. */
        expectClean(info: TestInfo) {
            if (external.length > 0) info.annotations.push({ type: "external", description: [...new Set(external)].join(" ") });
            if (allowed.length > 0) info.annotations.push({ type: "allowed", description: allowed.join(" | ") });
            expect(list(), `problems on ${route}`).toEqual([]);
        },
    };
}

/** Resolves once the root layout's effect has run: the whole page has hydrated and its handlers are attached. */
export async function waitForHydration(page: Page): Promise<void> {
    await page.waitForFunction(() => document.documentElement.dataset.compatHydrated === "true", undefined, { timeout: 30_000 });
}

export async function gotoHydrated(page: Page, url: string): Promise<void> {
    await page.goto(url, { waitUntil: "domcontentloaded" });
    await waitForHydration(page);
}

/**
 * Marks the document, so a test can tell a client-side navigation (the mark is still there) from a page that
 * was loaded again (it is gone).
 */
export async function markDocument(page: Page): Promise<void> {
    await page.evaluate(() => {
        (window as unknown as { __compatSameDocument?: boolean }).__compatSameDocument = true;
    });
}

export function sameDocument(page: Page): Promise<boolean> {
    return page.evaluate(() => (window as unknown as { __compatSameDocument?: boolean }).__compatSameDocument === true);
}

/** Whether the page behind an overlay is held still, as the library's overlays do it. */
export function scrollLock(page: Page) {
    return page.evaluate(() => ({
        attribute: document.body.dataset.zabiScrollLock ?? null,
        overflow: document.body.style.overflow,
        computed: getComputedStyle(document.body).overflow,
    }));
}
