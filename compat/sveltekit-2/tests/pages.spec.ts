import { expect, test } from "@playwright/test";

import { manifest, waitForHydration, watch } from "./support";

/**
 * Every page of the app, in the built app: the server's markup has the page's content, and the page hydrates
 * with no console error or warning, no uncaught exception, no failed request and no response from 400 up.
 *
 * The component pages are the examples of the docs site (compat/generate-pages.js), one page for each
 * exported component that has an example; the pages under /extra are written by hand for the components no
 * docs example draws.
 */

test("the manifest has a page for every exported component, or says which page draws it", () => {
    expect(manifest.components.length).toBeGreaterThan(100);
    const pages = new Set(["/", ...manifest.pages.map((page) => page.route), ...manifest.handWritten]);
    for (const component of manifest.components) {
        expect(component.covered, `${component.name} is drawn by no page`).not.toBeNull();
        expect(pages.has(component.covered!), `${component.name}: ${component.covered} is not a page of the app`).toBe(true);
    }
});

test("the home page lists every page", async ({ page }, info) => {
    const watched = await watch(page, "/");
    await page.goto("/", { waitUntil: "domcontentloaded" });
    await watched.hydrated();
    await expect(page.getByTestId("component-pages").getByRole("link")).toHaveCount(manifest.pages.length);
    await expect(page.getByTestId("other-pages").getByRole("link")).toHaveCount(manifest.handWritten.length);
    // The app says which package and which profile it is: the one this run installed.
    expect(manifest.profile).toBe(process.env.COMPAT_PROFILE);
    await expect(page.getByRole("heading", { level: 1 })).toContainText(manifest.package.version);
    await expect(page.getByTestId("compat-profile")).toHaveText(`Profile: ${manifest.profile}`);
    await expect(page.locator("main")).toHaveAttribute("data-compat-app", manifest.identity);
    watched.expectClean(info);
});

for (const { name, route } of manifest.pages) {
    test(`${route} is rendered on the server and hydrates clean`, async ({ page, request }, info) => {
        // The server's markup, before any script: the page's heading and one frame for each example.
        const response = await request.get(route);
        expect(response.status()).toBe(200);
        const html = await response.text();
        expect(html).toContain(`data-component="${name}"`);
        const examples = Number(/data-testid="example-count"[^>]*>(\d+)</.exec(html)?.[1]);
        expect(examples, "the page has no example").toBeGreaterThan(0);
        expect(html.split('aria-label="Show code"').length - 1, "one frame for each example, in the server's markup").toBe(examples);

        const watched = await watch(page, route);
        await page.goto(route, { waitUntil: "load" });
        await watched.hydrated();
        await expect(page.getByTestId("component-page")).toHaveAttribute("data-component", name);
        await expect(page.getByRole("button", { name: "Show code" })).toHaveCount(examples);
        // Hydrated: a handler of the page answers. The first frame switches to its code and back.
        const toggle = page.getByRole("button", { name: "Show code" }).first();
        await toggle.click();
        await expect(page.getByRole("button", { name: "Show preview" })).toHaveCount(1);
        await page.getByRole("button", { name: "Show preview" }).click();
        await expect(page.getByRole("button", { name: "Show code" })).toHaveCount(examples);
        // Whatever the examples start after they mount (a picture, a timer's first tick) has had a moment.
        await page.waitForTimeout(250);
        watched.expectClean(info);
    });
}

for (const route of manifest.prerendered) {
    test(`${route} is rendered on the server and hydrates clean`, async ({ page, request }, info) => {
        const response = await request.get(route);
        expect(response.status()).toBe(200);
        expect(await response.text()).toContain('data-testid="extra-page"');

        const watched = await watch(page, route);
        await page.goto(route, { waitUntil: "load" });
        await watched.hydrated();
        await expect(page.getByTestId("extra-page")).toBeVisible();
        await page.waitForTimeout(250);
        watched.expectClean(info);
    });
}

test.describe("the pages written by hand answer a press", () => {
    test("/extra/ChipGroup: a radio chip sets the group's value", async ({ page }) => {
        await page.goto("/extra/ChipGroup");
        await waitForHydration(page);
        await expect(page.getByTestId("chips-radio-value")).toHaveText("basic");
        await page.getByTestId("chips-radio").getByRole("radio", { name: "Pro" }).check();
        await expect(page.getByTestId("chips-radio-value")).toHaveText("pro");
    });

    test("/extra/DropdownItem: the items are in the server's markup, and a press calls onclick", async ({ page, request }) => {
        const html = await (await request.get("/extra/DropdownItem")).text();
        expect(html).toContain("Only an owner can archive a project.");
        await page.goto("/extra/DropdownItem");
        await waitForHydration(page);
        await page.getByRole("menuitem", { name: "Delete" }).click();
        await expect(page.getByTestId("dropdown-item-chosen")).toHaveText("delete");
    });

    test("/extra/PickerField: a press calls onclick, and aria-expanded follows", async ({ page }) => {
        await page.goto("/extra/PickerField");
        await waitForHydration(page);
        await page.getByTestId("picker").click();
        await expect(page.getByTestId("picker-expanded")).toHaveText("true");
    });

    test("/extra/MapView: the map library loads and the map becomes ready, with its markers as buttons", async ({ page }, info) => {
        const watched = await watch(page, "/extra/MapView");
        await page.goto("/extra/MapView");
        await watched.hydrated();
        await expect(page.getByTestId("map-status")).toHaveText("ready", { timeout: 30_000 });
        await page.getByRole("button", { name: "The Crown" }).click();
        await expect(page.getByTestId("map-pressed")).toHaveText("crown");
        watched.expectClean(info);
    });
});
