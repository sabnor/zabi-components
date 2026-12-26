import { expect, test } from "@playwright/test";

import { gotoHydrated, holdScripts, waitForHydration } from "./helpers/hydration";
import { touchDrag } from "./helpers/touch";

/**
 * ZabiPlatformProvider where only a browser can say: a pull and a swipe made
 * by a finger, and links with SvelteKit's router on the page. The lab page is
 * /chaos-lab/platform; `?plain` is the same page without a provider. Which
 * press calls what is in tests/platform.test.ts.
 */

const LAB = "/chaos-lab/platform";

test.use({ viewport: { width: 390, height: 844 }, hasTouch: true, permissions: ["clipboard-read", "clipboard-write"] });

test("a pull vibrates once when it is far enough, a swipe when its action is pressed, and copy goes to the app", async ({ page }) => {
    await gotoHydrated(page, LAB);
    const calls = page.getByTestId("calls").getByRole("listitem");
    const row = page.locator("[data-swipeable-list-item]");
    const box = (await row.boundingBox())!;
    const x = box.x + 100;
    const y = box.y + box.height / 2;

    await touchDrag(page, { x, y }, { x, y: y + 60 });
    await expect(calls).toHaveCount(0);
    await touchDrag(page, { x, y }, { x, y: y + 250 });
    await expect(calls).toHaveText(["haptic pull-to-refresh"]);

    // Showing the actions is not doing one.
    await expect.poll(async () => (await row.boundingBox())!.y).toBe(box.y);
    await touchDrag(page, { x: box.x + 250, y }, { x: box.x + 60, y });
    await expect(row).toHaveAttribute("data-open", "true");
    await expect(calls).toHaveCount(1);
    await row.getByRole("button", { name: "Archive" }).tap();
    await expect(page.getByTestId("ran")).toHaveText("archive");
    await expect(calls).toHaveText(["haptic pull-to-refresh", "haptic swipe-action"]);

    await page.getByRole("button", { name: "Copy the code" }).tap();
    await expect(calls.last()).toHaveText("copy 7F3K");
    await expect(page.getByRole("button", { name: "Copied" })).toBeVisible();
});

test("a link to another site goes to the app, and SvelteKit still asks beforeNavigate afterwards", async ({ page }) => {
    await gotoHydrated(page, LAB);
    const calls = page.getByTestId("calls").getByRole("listitem");
    await page.getByTestId("outside").tap();
    await page.getByTestId("outside-blank").tap();
    await page.getByTestId("refused").tap();
    await expect(calls).toHaveText(["open https://outside.example/page?a=1#b", "open https://outside.example/new"]);
    expect(page.url()).toContain(LAB);
    expect(page.context().pages()).toHaveLength(1);
    // The page stays, so leaving it was not asked about.
    await expect(page.locator("html")).not.toHaveAttribute("data-lab-asked");

    // A handler Svelte runs only at the document, since the dialog is in body.
    await page.getByRole("button", { name: "Open a dialog" }).tap();
    await page.getByTestId("dialog-refused").tap();
    await page.getByTestId("dialog-outside").tap();
    await expect(calls).toHaveCount(3);
    await expect(calls.last()).toHaveText("open https://outside.example/dialog");
    await page.keyboard.press("Escape");
    await expect(page.getByRole("dialog")).toHaveCount(0);

    // Were SvelteKit left thinking the page is on its way out, it would not ask here.
    await page.getByTestId("inside").tap();
    await expect(page.getByRole("heading", { name: "Next page" })).toBeVisible();
    await expect(page.locator("html")).toHaveAttribute("data-lab-asked", "1");
});

test("a press that a handler stops still goes to the app, and opens no window", async ({ page }) => {
    await gotoHydrated(page, LAB);
    const calls = page.getByTestId("calls").getByRole("listitem");
    for (const id of ["outside", "outside-blank"]) {
        await page.getByTestId(id).evaluate((link) => link.addEventListener("click", (event) => event.stopPropagation()));
        await page.getByTestId(id).tap();
    }
    await expect(calls).toHaveText(["open https://outside.example/page?a=1#b", "open https://outside.example/new"]);
    expect(page.url()).toContain(LAB);
    expect(page.context().pages()).toHaveLength(1);
    await expect(page.getByTestId("outside")).not.toHaveAttribute("target");
    await page.getByTestId("inside").tap();
    await expect(page.locator("html")).toHaveAttribute("data-lab-asked", "1");
});

test("a segment picked before the page hydrated is kept, and nothing vibrates while the page loads", async ({ page }) => {
    const release = await holdScripts(page);
    await page.goto(LAB, { waitUntil: "commit" });
    await page.getByText("Map", { exact: true }).click();
    await expect(page.getByRole("radio", { name: "Map" })).toBeChecked();
    await release();
    await waitForHydration(page);
    await expect(page.getByRole("radio", { name: "Map" })).toBeChecked();
    const calls = page.getByTestId("calls").getByRole("listitem");
    await page.getByText("List", { exact: true }).click();
    // Only the press after it.
    await expect(calls).toHaveText(["haptic selection"]);
});

test("without a provider the browser copies and opens the link itself", async ({ page }) => {
    await page.context().route("https://outside.example/**", (route) => route.fulfill({ contentType: "text/html", body: "<h1>Outside</h1>" }));
    await gotoHydrated(page, `${LAB}?plain`);
    await page.getByRole("button", { name: "Copy the code" }).tap();
    await expect(page.getByRole("button", { name: "Copied" })).toBeVisible();
    expect(await page.evaluate(() => navigator.clipboard.readText())).toBe("7F3K");
    await expect(page.getByTestId("calls").getByRole("listitem")).toHaveCount(0);

    const opened = page.waitForEvent("popup");
    await page.getByTestId("outside-blank").tap();
    await expect((await opened).getByRole("heading", { name: "Outside" })).toBeVisible();
    await page.getByTestId("outside").tap();
    await expect(page).toHaveURL("https://outside.example/page?a=1#b");
});
