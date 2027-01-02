import { defineConfig, devices } from "@playwright/test";

/**
 * The browser checks of the compatibility app. `npm run test:compat` (compat/run.js) starts the server, built or
 * dev, and runs this with:
 *
 *   COMPAT_APP_DIR    the folder the app was built in (compat/.work/<profile>)
 *   COMPAT_BASE_URL   where it is served
 *   COMPAT_MODE       "build" for the built app (every page and the SvelteKit behaviours),
 *                     "dev" for the dev server (warnings that only a dev build prints)
 *
 * Playwright is the repository's own: nothing is installed for this folder.
 */
const mode = process.env.COMPAT_MODE ?? "build";

if (!process.env.COMPAT_APP_DIR || !process.env.COMPAT_BASE_URL) {
    throw new Error("Run these through `npm run test:compat` at the repository root: it builds the app and starts its server.");
}

export default defineConfig({
    testDir: "tests",
    testMatch: mode === "dev" ? ["dev.spec.ts"] : ["pages.spec.ts", "kit.spec.ts", "no-script.spec.ts"],
    outputDir: process.env.COMPAT_OUTPUT,
    timeout: 60_000,
    expect: { timeout: 15_000 },
    fullyParallel: true,
    forbidOnly: true,
    retries: 0,
    workers: Number(process.env.PLAYWRIGHT_WORKERS) || undefined,
    reporter: [["list"], ["json"]],
    use: {
        baseURL: process.env.COMPAT_BASE_URL,
        trace: "retain-on-failure",
    },
    projects: [{ name: "chromium", use: { ...devices["Desktop Chrome"] } }],
});
