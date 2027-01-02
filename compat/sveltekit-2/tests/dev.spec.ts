import { expect, test, type Page } from "@playwright/test";
import fs from "node:fs";

import { waitForHydration } from "./support";

/**
 * The dev server (`vite dev`), for what only a dev build says: Svelte's and SvelteKit's warnings.
 *
 * The pages that use SvelteKit are opened and used once each. What the browser console says meanwhile
 * (warnings, errors, exceptions) is written to a file, and compat/run.js decides: every message has to be
 * one the profile expects, with a reason (`devOutput` in compat/profiles.json), or the profile fails. It
 * reads what the server itself wrote in the same way. A test here fails only when the page does not work.
 *
 * `link_option_replaced` is the one this was written for: SvelteKit 3 writes it for the
 * `data-sveltekit-keepfocus` that Pagination sets, and SvelteKit 2, which reads the attribute, must not.
 */
test.describe.configure({ mode: "serial" });

const consoleFile = process.env.COMPAT_DEV_CONSOLE!;

async function open(page: Page, url: string) {
    page.on("console", (message) => {
        if (message.type() !== "error" && message.type() !== "warning") return;
        fs.appendFileSync(consoleFile, `${message.type()}: ${message.text().replace(/\s*\n\s*/g, " ")}\n`);
    });
    page.on("pageerror", (error) => fs.appendFileSync(consoleFile, `exception: ${error.message.replace(/\s*\n\s*/g, " ")}\n`));
    // The dev server compiles a page when it is first asked for, and may load it again once it has found the
    // page's dependencies: the page is ready when it has hydrated and stays so.
    await expect(async () => {
        await page.goto(url, { waitUntil: "load" });
        await waitForHydration(page);
        await page.waitForTimeout(500);
        await waitForHydration(page);
    }).toPass({ timeout: 150_000 });
}

test.setTimeout(180_000);

test("Pagination with href: navigations through its links, with focus kept", async ({ page }) => {
    await open(page, "/kit/pagination?mode=unbound");
    const nav = page.getByTestId("nav-pagination");
    await expect(nav).toHaveAttribute("data-sveltekit-keepfocus", "");
    await nav.locator('[data-page="5"]').focus();
    await page.keyboard.press("Enter");
    await expect(page.getByTestId("nav-data-page")).toHaveText("5");
    await expect(nav.locator('[aria-current="page"]')).toBeFocused();
    await nav.locator("[data-pagination-next]").click();
    await expect(page.getByTestId("nav-data-page")).toHaveText("6");
});

test("the Pagination examples of the docs", async ({ page }) => {
    await open(page, "/components/Pagination");
    await page.getByTestId("pagination-demo-basic").locator('[data-page="3"]').click();
    await expect(page.getByTestId("pagination-demo-basic-value")).toHaveText("3");
});

test("an overlay opened and left by a navigation", async ({ page }) => {
    await open(page, "/kit/overlay");
    await page.getByTestId("open-modal").click();
    await expect(page.getByRole("dialog")).toBeVisible();
    await page.getByTestId("modal-link").click();
    await expect(page.getByTestId("overlay-next")).toBeVisible();
});

test("a form action through enhance", async ({ page }) => {
    await open(page, "/kit/form");
    await page.getByTestId("form-enhanced").getByLabel("Name").fill("Ada");
    await page.getByTestId("submit-enhanced").click();
    await expect(page.getByTestId("result-saved")).toHaveText("true");
});

test("links and AppNavigation", async ({ page }) => {
    await open(page, "/kit/links");
    await page.locator('[data-link="button"] a').click();
    await expect(page.getByTestId("links-target")).toBeVisible();
    await open(page, "/kit/shell");
    await page.getByRole("navigation", { name: "Main" }).getByRole("link", { name: /Quiz/ }).click();
    await expect(page.getByTestId("shell-title")).toHaveText("quiz");
});
