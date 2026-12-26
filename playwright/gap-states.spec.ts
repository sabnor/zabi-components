import { expect, test, type Page } from "@playwright/test";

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

test.describe("StickyActionBar shortScreen={{ maxHeight }}", () => {
    test.use({ hasTouch: true, viewport: { width: 375, height: 740 } });

    /** The window as a phone has it: `height` is what a keyboard that shrinks the page leaves of `screen`. */
    const phone = async (page: Page, width: number, height: number, screen: number) => {
        const cdp = await page.context().newCDPSession(page);
        await cdp.send("Emulation.setDeviceMetricsOverride", {
            width,
            height,
            screenWidth: width,
            screenHeight: screen,
            deviceScaleFactor: 1,
            mobile: false,
        });
        await expect.poll(() => page.evaluate(() => [innerWidth, innerHeight, window.screen.height])).toEqual([width, height, screen]);
    };
    const position = (page: Page) => page.evaluate(() => getComputedStyle(document.querySelector("[data-bar-edge=bottom]")!).position);
    const open = async (page: Page) => {
        await page.goto("/chaos-lab/gap-states?max=30rem");
        await waitForHydration(page);
    };

    test("lets go upright, sideways and in a small window, and sticks on a taller screen", async ({ page }) => {
        await open(page);
        expect(await position(page)).toBe("sticky");
        await phone(page, 320, 480, 480);
        await expect.poll(() => position(page)).toBe("relative");
        const bar = page.getByRole("group", { name: "Form" });
        expect(await bar.evaluate((node) => [node.style.bottom, node.dataset.scrolledUnder, document.documentElement.style.scrollPaddingBottom])).toEqual(["", "false", ""]);
        await expect(bar).not.toBeInViewport();
        await phone(page, 320, 481, 481);
        await expect.poll(() => position(page)).toBe("sticky");
        await phone(page, 740, 375, 375);
        await expect.poll(() => position(page)).toBe("relative");
        // Half of a taller screen.
        await phone(page, 375, 700, 740);
        await expect.poll(() => position(page)).toBe("sticky");
        await phone(page, 375, 360, 740);
        await expect.poll(() => position(page)).toBe("relative");
    });

    test("a height that is not a length is reported, once", async ({ page }) => {
        const warnings: string[] = [];
        page.on("console", (message) => {
            if (message.text().includes("shortScreen.maxHeight")) warnings.push(message.text());
        });
        for (const [max, count] of [["480", 1], ["foo", 1], ["50%25", 1], ["480px", 0], ["calc(20rem %2B 10px)", 0]] as const) {
            warnings.length = 0;
            await page.goto(`/chaos-lab/gap-states?max=${max}`);
            await waitForHydration(page);
            await page.waitForTimeout(200);
            expect(warnings, max).toHaveLength(count);
        }
    });

    test("a keyboard that shrinks the page is not a short screen", async ({ page }) => {
        await open(page);
        await page.locator("#field-3").tap();
        await phone(page, 375, 420, 740);
        // The next field, with the keyboard still up.
        await page.locator("#field-4").tap();
        await page.waitForTimeout(800);
        expect(await position(page)).toBe("sticky");
        await expect(page.getByRole("group", { name: "Form" })).toBeInViewport();
        // The field loses focus, and the keyboard goes a moment later.
        await page.evaluate(() => (document.activeElement as HTMLElement).blur());
        await page.waitForTimeout(250);
        expect(await position(page)).toBe("sticky");
        await phone(page, 375, 740, 740);
        await page.waitForTimeout(800);
        expect(await position(page)).toBe("sticky");
    });

    test("a short screen stays one while the keyboard is up", async ({ page }) => {
        await open(page);
        await phone(page, 320, 480, 480);
        await expect.poll(() => position(page)).toBe("relative");
        await page.locator("#field-3").tap();
        await phone(page, 320, 220, 480);
        await page.waitForTimeout(100);
        expect(await position(page)).toBe("relative");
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

test("CopyButton copies, and says so when the browser refuses", async ({ page, context, browserName }) => {
    // Only Chromium has these to grant; the others let a press write.
    if (browserName === "chromium") await context.grantPermissions(["clipboard-read", "clipboard-write"]);
    const group = page.getByTestId("copy");
    await group.getByRole("button", { name: "Copy the code" }).click();
    await expect(group.getByRole("button", { name: "Code copied" })).toBeFocused();
    // Read by pasting, which asks no permission.
    await page.evaluate(() => {
        const to = document.createElement("textarea");
        to.id = "paste-here";
        document.body.append(to);
        to.focus();
    });
    await page.keyboard.press("ControlOrMeta+V");
    await expect(page.locator("#paste-here")).toHaveValue("7F3K");
    await page.evaluate(() => document.querySelector("#paste-here")!.remove());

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
