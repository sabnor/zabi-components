import { expect, test, type Page, type Route } from "@playwright/test";

/** Holds every script of the page until `release()` is called. */
async function holdScripts(page: Page) {
    const held: Route[] = [];
    let open = false;
    await page.route(
        (url) => /\.(?:js|ts|svelte)(?:\?|$)/.test(url.pathname + url.search) || url.pathname.includes("/@"),
        async (route) => {
            if (open) await route.continue();
            else held.push(route);
        },
    );
    return async () => {
        open = true;
        await Promise.all(held.splice(0).map((route) => route.continue()));
    };
}

/** docs/MIGRATING-10.md: the way to keep what is typed in a Modal that is open in the server's HTML. */
test("a Modal open on the server with portal={false} keeps the text, the caret and focus as the page wakes up", async ({ page }) => {
    const release = await holdScripts(page);
    await page.goto("/chaos-lab/overlay-served", { waitUntil: "commit" });
    const note = page.getByTestId("note");
    await expect(note).toBeVisible();
    await note.focus();
    await page.keyboard.type("abcdef");
    // Inside the text, so that a lost caret shows too.
    await page.keyboard.press("ArrowLeft");
    const released = release();
    for (const key of "ghijklmnopqrstuvwx") {
        await page.keyboard.type(key);
        await page.waitForTimeout(40);
    }
    await released;
    await expect(page.getByTestId("hydrated")).toBeAttached({ timeout: 30_000 });
    await page.waitForTimeout(400);
    await page.keyboard.type("yz");
    await expect(note).toHaveValue("abcdeghijklmnopqrstuvwxyzf");
    await expect(note).toBeFocused();
});
