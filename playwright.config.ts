import { defineConfig, devices } from "@playwright/test";

const port = Number(process.env.PLAYWRIGHT_PORT ?? "5180");
const baseURL =
    process.env.PLAYWRIGHT_BASE_URL ?? `http://127.0.0.1:${port}`;

const webkit = process.env.PLAYWRIGHT_WEBKIT === "1";
const firefox = process.env.PLAYWRIGHT_FIREFOX === "1";

export default defineConfig({
    testDir: "playwright",
    // Opens every route once before the first test; PLAYWRIGHT_WARMUP=0 skips it (see RELEASING.md).
    globalSetup: "./playwright/global-setup.ts",
    // Writes the axe results file after a recording run (AXE_RECORD=1); does nothing otherwise.
    globalTeardown: "./playwright/axe-teardown.ts",
    timeout: 60_000,
    expect: { timeout: 15_000 },
    fullyParallel: true,
    forbidOnly: !!process.env.CI,
    retries: process.env.CI ? 1 : 0,
    /** First failure is enough for this small suite; speeds up CI signal. */
    maxFailures: process.env.CI ? 1 : 0,
    // PLAYWRIGHT_WORKERS sets the count for one run (see RELEASING.md); unset, nothing changes.
    workers: Number(process.env.PLAYWRIGHT_WORKERS) || (process.env.CI ? 2 : undefined),
    reporter: process.env.CI
        ? [
              ["github"],
              ["list"],
          ]
        : [["list"]],
    use: {
        baseURL,
        trace: process.env.CI ? "on-first-retry" : "retain-on-failure",
    },
    projects: [
        {
            // The default run, and the only browser the accessibility results come from.
            name: "chromium",
            use: { ...devices["Desktop Chrome"] },
            // These pin WebKit themselves and run in the project below.
            testIgnore: ["**/*-webkit.spec.ts"],
        },
        // On request only: PLAYWRIGHT_WEBKIT=1 adds the whole suite on WebKit, after
        // `npx playwright install webkit`. `--project=webkit` runs it alone. Playwright's
        // WebKit is the engine of Safari, not Safari, and not Safari on a phone.
        ...(webkit ? [{ name: "webkit", use: { ...devices["Desktop Safari"] } }] : []),
        // The same for Firefox: PLAYWRIGHT_FIREFOX=1, after `npx playwright install firefox`.
        // In both, tests that drive the browser through CDP fail: only Chromium has it.
        ...(firefox ? [{ name: "firefox", use: { ...devices["Desktop Firefox"] }, testIgnore: ["**/*-webkit.spec.ts"] }] : []),
    ],
    webServer: {
        command: `npx vite dev --host 127.0.0.1 --port ${port}`,
        url: baseURL,
        // Always start a fresh server so route/layout changes (e.g. `+layout@`) are picked up.
        reuseExistingServer: process.env.PLAYWRIGHT_REUSE_SERVER === "1",
        timeout: 180_000,
    },
});
