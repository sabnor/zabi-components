import { expect, test, type Page } from "@playwright/test";

import { gotoHydrated } from "./helpers/hydration";

/**
 * TopNavbar in an app that draws under the status bar (G80). The insets are
 * set with CDP, so only Chromium runs this. The lab is
 * /chaos-lab/top-navbar-safe-area.
 */

const LAB = "/chaos-lab/top-navbar-safe-area";
const NONE = { top: 0, right: 0, bottom: 0, left: 0 };
const UPRIGHT = { ...NONE, top: 59, bottom: 34 };
const ON_ITS_SIDE = { top: 0, bottom: 21, left: 47, right: 59 };

async function visit(page: Page, query: string, insets: typeof NONE) {
    const cdp = await page.context().newCDPSession(page);
    await cdp.send("Emulation.setSafeAreaInsetsOverride", { insets });
    await gotoHydrated(page, `${LAB}?${query}`);
}

async function visitAppBar(page: Page, query: string, insets: typeof NONE) {
    await visit(page, query, insets);
    await expect(page.locator("[data-lab-appbar]")).toBeVisible();
}

async function measure(page: Page, query: string, insets: typeof NONE) {
    await visit(page, query, insets);
    const bar = page.getByRole("navigation", { name: "Lab" });
    await expect(bar).toBeVisible();
    return bar.evaluate((el) => {
        const box = (target: Element) => {
            const { top, right, bottom, left } = target.getBoundingClientRect();
            return { top, right, bottom, left };
        };
        return {
            bar: box(el),
            brand: box(el.querySelector('a[href="#brand"]')!),
            button: box(el.querySelector('button[aria-label="Open menu"]')!),
            text: box(document.querySelector("[data-lab-text]")!),
        };
    });
}

for (const [width, gutter] of [[390, 16], [700, 24], [1100, 32]] as const) {
    test(`without insets, at ${width}px, the bar is as it was in 9`, async ({ page }) => {
        await page.setViewportSize({ width, height: 800 });
        const { bar, brand, button } = await measure(page, "", NONE);
        expect([bar.top, bar.left, bar.right]).toEqual([0, 0, width]);
        expect(Math.round(bar.bottom)).toBe(await page.getByRole("navigation", { name: "Lab" }).evaluate((el) => 64 + parseFloat(getComputedStyle(el).borderBottomWidth)));
        expect(brand.left).toBe(gutter);
        expect(button.right).toBe(width - gutter);
    });
}

for (const where of ["", "in=header", "in=part"]) {
    test(`${where || "on its own"}: upright, the bar reaches the top and its content is below the status bar, once`, async ({ page }) => {
        await page.setViewportSize({ width: 390, height: 844 });
        const before = await measure(page, where, NONE);
        const after = await measure(page, where, UPRIGHT);
        expect(after.brand.top).toBe(before.brand.top + 59);
        expect(after.button.top).toBe(before.button.top + 59);
        expect(after.bar.bottom).toBe(before.bar.bottom + 59);
        expect(after.text.top).toBe(before.text.top + 59);
        if (where !== "in=part") expect(after.bar.top).toBe(0);
    });

    test(`${where || "on its own"}: on its side, the content clears the notch on both edges`, async ({ page }) => {
        await page.setViewportSize({ width: 844, height: 390 });
        const before = await measure(page, where, NONE);
        const after = await measure(page, where, ON_ITS_SIDE);
        expect([after.bar.left, after.bar.right]).toEqual([before.bar.left, before.bar.right]);
        expect(after.brand.left).toBe(before.brand.left + 47);
        expect(after.button.right).toBe(before.button.right - 59);
    });
}

test("in a later part of the header, the room is above the first part alone", async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    const before = await measure(page, "in=later", NONE);
    const after = await measure(page, "in=later", UPRIGHT);
    expect(after.brand.top).toBe(before.brand.top + 59);
    expect(after.bar.bottom - after.bar.top).toBe(before.bar.bottom - before.bar.top);
});

for (const dir of ["ltr", "rtl"] as const) {
    test(`beside a rail, ${dir}: the rail clears its edge of the screen, and the bar and the content only the other`, async ({ page }) => {
        await page.setViewportSize({ width: 1000, height: 390 });
        const query = `in=rail&dir=${dir}`;
        const before = await measure(page, query, NONE);
        const after = await measure(page, query, ON_ITS_SIDE);
        const [start, end] = dir === "ltr" ? (["left", "right"] as const) : (["right", "left"] as const);
        expect(after.brand[start]).toBe(before.brand[start] + (dir === "ltr" ? 47 : -59));
        expect(after.button[end]).toBe(before.button[end] + (dir === "ltr" ? -59 : 47));

        const edges = async (insets: typeof NONE) => {
            await visitAppBar(page, `${query}&bar=app`, insets);
            return page.evaluate(() => {
                const content = document.querySelector("[data-lab-text]")!.getBoundingClientRect();
                const bar = document.querySelector("[data-lab-appbar]")!;
                const { left, right } = bar.getBoundingClientRect();
                const { paddingLeft, paddingRight } = getComputedStyle(bar);
                return { content: [content.left, content.right], bar: [left + parseFloat(paddingLeft), right - parseFloat(paddingRight)] };
            });
        };
        const plain = await edges(NONE);
        const inset = await edges(ON_ITS_SIDE);
        expect(plain.bar).toEqual(plain.content);
        expect(inset.bar).toEqual(inset.content);
        expect(inset.bar).toEqual([plain.bar[0] + 47, plain.bar[1] - 59]);
    });
}

for (const [width, rail] of [[700, false], [844, true]] as const) {
    test(`navigationPlacement="auto" at ${width}px: the bar clears ${rail ? "the edge without the rail" : "both edges"}`, async ({ page }) => {
        await page.setViewportSize({ width, height: 390 });
        const query = "in=rail&placement=auto";
        const before = await measure(page, query, NONE);
        const after = await measure(page, query, ON_ITS_SIDE);
        // With the rail, the 47px are the rail's: the bar itself has moved by them.
        expect(after.bar.left - before.bar.left).toBe(rail ? 47 : 0);
        expect(after.brand.left).toBe(before.brand.left + 47);
        expect(after.button.right).toBe(before.button.right - 59);
    });
}

test("a full-screen layer in a shell with a rail clears the notch on both edges by itself", async ({ page }) => {
    await page.setViewportSize({ width: 844, height: 390 });
    await visit(page, "in=rail&layer", ON_ITS_SIDE);
    const layer = page.locator("[data-lab-layer]");
    await expect(layer).toBeVisible();
    expect(await layer.evaluate((el) => [getComputedStyle(el).paddingLeft, getComputedStyle(el).paddingRight])).toEqual(["47px", "59px"]);
});

test("it still clears the status bar once the page has scrolled", async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    const { brand } = await measure(page, "", UPRIGHT);
    await page.evaluate(() => window.scrollTo(0, 600));
    await expect.poll(() => page.evaluate(() => window.scrollY)).toBe(600);
    const stuck = await page.locator('a[href="#brand"]').first().boundingBox();
    expect(stuck!.y).toBe(brand.top);
});

test("room an app made in `class` is not there twice, and `pt-0` takes it away", async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    const plain = await measure(page, "", UPRIGHT);
    const own = await measure(page, `class=${encodeURIComponent("pt-[env(safe-area-inset-top)]")}`, UPRIGHT);
    expect(own).toEqual(plain);
    const none = await measure(page, "class=pt-0", UPRIGHT);
    expect(none.brand.top).toBe(plain.brand.top - 59);
});

test("padding at the start in `class` still moves the content, with and without a notch", async ({ page }) => {
    await page.setViewportSize({ width: 844, height: 390 });
    for (const insets of [NONE, ON_ITS_SIDE]) {
        const plain = await measure(page, "", insets);
        const own = await measure(page, "class=ps-4", insets);
        expect(own.brand.left).toBe(plain.brand.left + 16);
    }
});

test("the menu under the bar ends inside the screen", async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 500 });
    await measure(page, "menu=inline", UPRIGHT);
    await page.getByRole("button", { name: "Open menu" }).click();
    const panel = page.locator(".topnavbar-menu");
    await expect(panel).toHaveAttribute("data-scrolls", "");
    const { y, height } = (await panel.boundingBox())!;
    expect(y).toBeGreaterThanOrEqual(59 + 64);
    expect(y + height).toBeLessThanOrEqual(500);
});
