import { expect, test, type Page } from "@playwright/test";

/** AppShell scrolls its own element, which SvelteKit does not know of. The two ways in THEMING.md bring Back to the same place. */
const top = (page: Page) => page.locator("[data-app-shell-scroller]").evaluate((element) => Math.round(element.scrollTop));

async function there(page: Page, query: string) {
    await page.goto(`/chaos-lab/shell-scroll/list${query}`);
    await page.waitForLoadState("networkidle");
    await page.getByRole("link", { name: "list row 40" }).scrollIntoViewIfNeeded();
    const from = await top(page);
    expect(from).toBeGreaterThan(500);
    await page.getByRole("link", { name: "list row 40" }).click();
    await expect(page.getByRole("heading", { name: "detail" })).toBeAttached();
    return from;
}

for (const [way, query] of [["the snapshot function", ""], ["an exported snapshot", "?old"]]) test(`with ${way}, a new page starts at its top and Back and Forward return to the place`, async ({ page }) => {
    const from = await there(page, query);
    await expect.poll(() => top(page)).toBe(0);
    await page.locator("[data-app-shell-scroller]").evaluate((element) => element.scrollTo(0, 300));
    await page.goBack();
    await expect(page.getByRole("heading", { name: "list" })).toBeAttached();
    await expect.poll(() => top(page)).toBe(from);
    await page.goForward();
    await expect.poll(() => top(page)).toBe(300);
    // A reload, and a link to a place on the page itself.
    await page.reload();
    await expect.poll(() => top(page)).toBe(300);
    await page.getByRole("link", { name: "To row 30" }).click();
    await expect.poll(() => top(page)).toBeGreaterThan(1000);
    // A filter in the address leaves the page where it is.
    await page.locator("[data-app-shell-scroller]").evaluate((element) => element.scrollTo(0, 300));
    await page.getByRole("button", { name: "Filter" }).evaluate((button: HTMLElement) => button.click());
    await expect(page).toHaveURL(/f=1/);
    await page.waitForTimeout(300);
    expect(await top(page)).toBe(300);
    // A link to a place on another page goes to the place.
    await page.getByRole("link", { name: "To row 50 of the other" }).evaluate((link: HTMLElement) => link.click());
    await expect(page.getByRole("heading", { name: "list" })).toBeAttached();
    await page.waitForTimeout(300);
    expect(await top(page)).toBeGreaterThan(1500);
});

test("without it, SvelteKit leaves the shell where it was", async ({ page }) => {
    const from = await there(page, "?plain");
    expect(await top(page)).toBe(from);
    await page.locator("[data-app-shell-scroller]").evaluate((element) => element.scrollTo(0, 300));
    await page.goBack();
    await expect(page.getByRole("heading", { name: "list" })).toBeAttached();
    await page.waitForTimeout(500);
    expect(await top(page)).toBe(300);
});
