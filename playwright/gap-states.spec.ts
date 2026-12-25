import { expect, test } from "@playwright/test";

import { waitForHydration } from "./helpers/hydration";

/** What jsdom cannot show of G18, G21, G24 and G25 in docs/GAPS.md. */

test.beforeEach(async ({ page }) => {
    await page.goto("/chaos-lab/gap-states", { waitUntil: "domcontentloaded" });
    await waitForHydration(page);
});

test.describe('StickyActionBar shortScreen="scroll"', () => {
    const state = () => {
        const bar = document.querySelector<HTMLElement>("[data-bar-edge=bottom]")!;
        return {
            position: getComputedStyle(bar).position,
            onScreen: bar.getBoundingClientRect().top < window.innerHeight,
            scrolledUnder: bar.dataset.scrolledUnder,
            // The fill is as large as the bar, not the screen.
            fill: Math.round(Number.parseFloat(getComputedStyle(bar, "::before").height)) - Math.round(bar.getBoundingClientRect().height),
            reserved: document.documentElement.style.scrollPaddingBottom,
        };
    };

    test("lets go on a phone held sideways, and takes hold again upright", async ({ page }) => {
        await page.setViewportSize({ width: 390, height: 844 });
        await expect.poll(() => page.evaluate(state)).toMatchObject({ position: "sticky", onScreen: true, scrolledUnder: "true" });
        expect((await page.evaluate(state)).reserved).not.toBe("");

        await page.setViewportSize({ width: 844, height: 390 });
        await expect
            .poll(() => page.evaluate(state))
            .toEqual({ position: "relative", onScreen: false, scrolledUnder: "false", fill: 0, reserved: "" });

        await page.setViewportSize({ width: 390, height: 844 });
        await expect.poll(() => page.evaluate(state)).toMatchObject({ position: "sticky", onScreen: true });
    });

    test("stays where the screen is short and narrow, as with a keyboard up", async ({ page }) => {
        await page.setViewportSize({ width: 390, height: 420 });
        // The bar sticks within its form, which starts below a screen this short.
        await page.locator("#field-2").scrollIntoViewIfNeeded();
        await expect.poll(() => page.evaluate(state)).toMatchObject({ position: "sticky", onScreen: true });
    });
});

test('Alert live="always" takes no room while it is closed', async ({ page }) => {
    const gap = () =>
        page.evaluate(() => {
            const stack = document.querySelector("[data-testid=stack]")!;
            const button = stack.querySelector("button")!.getBoundingClientRect();
            return Math.round(stack.querySelector("[data-testid=after]")!.getBoundingClientRect().top - button.bottom);
        });
    const region = page.getByTestId("stack").getByRole("alert");
    await expect(region).toBeAttached();
    expect(await gap(), "one gap of the column, not two").toBe(16);
    await page.getByRole("button", { name: "Save", exact: true }).first().click();
    await expect(region).toContainText("Not saved");
    expect(await gap()).toBeGreaterThan(60);
});

test("the drop area of FileUpload has the edge of a field", async ({ page }) => {
    const [drop, field] = await page.evaluate(() => [
        getComputedStyle(document.querySelector("label.border-dashed")!).borderTopColor,
        getComputedStyle(document.querySelector("#field-1")!).borderTopColor,
    ]);
    expect(drop).toBe(field);
});

test("CopyButton copies, and says so when the browser refuses", async ({ page, context }) => {
    await context.grantPermissions(["clipboard-read", "clipboard-write"]);
    const group = page.getByTestId("copy");
    await group.getByRole("button", { name: "Copy the code" }).click();
    await expect(group.getByRole("button", { name: "Code copied" })).toBeFocused();
    expect(await page.evaluate(() => navigator.clipboard.readText())).toBe("7F3K");

    await page.evaluate(() => {
        navigator.clipboard.writeText = () => Promise.reject(new Error("refused"));
    });
    await group.getByRole("button", { name: "Copy", exact: true }).click();
    await expect(group.getByRole("button", { name: "Could not copy" })).toBeFocused();
    // `onresult`: the page's own message, which is there after the button has gone back to its name.
    await expect(page.getByTestId("copy-failed")).toHaveText("Select the code and copy it by hand.");
    await expect(group.getByRole("button", { name: "Copy", exact: true })).toBeVisible();
    await expect(page.getByTestId("copy-failed")).toBeVisible();
});

test("SegmentedControl in the text tone underlines the chosen label, and does not cover it", async ({ page }) => {
    const group = page.getByTestId("segments");
    await expect(group.locator('[data-indicator="ready"]')).toBeAttached();
    const line = await group.locator(".segment-indicator").boundingBox();
    const face = await group.locator("input:checked + .segment-face").boundingBox();
    expect(line!.height).toBeCloseTo(2, 0);
    expect(line!.width).toBeCloseTo(face!.width, 0);
    expect(line!.x).toBeCloseTo(face!.x, 0);
    expect(line!.y + line!.height).toBeCloseTo(face!.y + face!.height, 0);
});
