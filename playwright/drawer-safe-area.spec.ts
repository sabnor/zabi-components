import { expect, test, type Page } from "@playwright/test";

import { gotoHydrated } from "./helpers/hydration";

/**
 * Drawer in an app that draws under the status bar, from every side it opens
 * from (G79). The insets are set with CDP, so only Chromium runs this. The lab
 * is /chaos-lab/drawer-safe-area; `side`, `size`, `dir` and `class` (one of
 * the app's own) are in the address.
 */

const LAB = "/chaos-lab/drawer-safe-area";
const NONE = { top: 0, right: 0, bottom: 0, left: 0 };

async function open(page: Page, query: string, insets: typeof NONE) {
    const cdp = await page.context().newCDPSession(page);
    await cdp.send("Emulation.setSafeAreaInsetsOverride", { insets });
    await gotoHydrated(page, `${LAB}?${query}`);
    await page.getByRole("button", { name: "Open", exact: true }).click();
    const panel = page.getByRole("dialog");
    await expect(panel).toBeVisible();
    await expect.poll(() => panel.evaluate((el) => el.getAnimations().length)).toBe(0);
    return panel.evaluate((el) => {
        const box = (target: Element) => {
            const { top, right, bottom, left } = target.getBoundingClientRect();
            return { top, right, bottom, left };
        };
        const { paddingTop, paddingRight, paddingBottom, paddingLeft } = getComputedStyle(el);
        return {
            padding: [paddingTop, paddingRight, paddingBottom, paddingLeft].map(parseFloat),
            panel: box(el),
            title: box(el.querySelector("h2")!),
            close: box(el.querySelector('button[aria-label="Close"]')!),
            text: box(el.querySelector("[data-lab-text]")!),
            save: box(el.querySelector("[data-lab-save]")!),
        };
    });
}

const SIDES = [
    ["side=left", "left"],
    ["side=right", "right"],
    ["side=start", "left"],
    ["side=end", "right"],
    ["side=start&dir=rtl", "right"],
    ["side=end&dir=rtl", "left"],
] as const;

for (const [query, edge] of SIDES) {
    test(`${query}: upright, the header is below the status bar and the footer above the home indicator`, async ({ page }) => {
        await page.setViewportSize({ width: 390, height: 844 });
        const before = await open(page, query, NONE);
        const after = await open(page, query, { ...NONE, top: 59, bottom: 34 });
        expect([after.panel.top, after.panel.bottom]).toEqual([0, 844]);
        expect(after.panel[edge]).toBe(edge === "left" ? 0 : 390);
        // The same room as before, under the bar.
        expect([after.title.top, after.close.top]).toEqual([before.title.top + 59, before.close.top + 59]);
        expect(after.save.bottom).toBe(before.save.bottom - 34);
        expect([after.title.left, after.title.right]).toEqual([before.title.left, before.title.right]);
    });

    test(`${query}: on its side, everything clears the notch on the edge it opens from, and has the width it had`, async ({ page }) => {
        await page.setViewportSize({ width: 844, height: 390 });
        const before = await open(page, query, NONE);
        const after = await open(page, query, { top: 0, bottom: 21, left: 47, right: 59 });
        const inset = edge === "left" ? 47 : -59;
        expect(after.panel[edge]).toBe(edge === "left" ? 0 : 844);
        for (const part of ["title", "close", "text", "save"] as const) {
            expect([after[part].left, after[part].right], part).toEqual([before[part].left + inset, before[part].right + inset]);
        }
    });
}

test("one that fills the screen on its side clears the notch on both edges", async ({ page }) => {
    await page.setViewportSize({ width: 693, height: 320 });
    const { panel, title, text, close } = await open(page, "side=right&size=lg", { top: 0, bottom: 21, left: 44, right: 44 });
    expect([panel.left, panel.right]).toEqual([0, 693]);
    for (const part of [title, text]) expect(part.left).toBeGreaterThanOrEqual(44);
    expect(close.right).toBeLessThanOrEqual(693 - 44);
});

test("padding an app put on the panel for the status bar takes the place of the Drawer's", async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    const insets = { ...NONE, top: 59 };
    const plain = await open(page, "side=left", insets);
    const own = await open(page, `side=left&class=${encodeURIComponent("pt-[env(safe-area-inset-top)]")}`, insets);
    expect(own.title.top).toBe(plain.title.top);
});

test("without insets, each size is as wide as it was in 9, and no wider than the screen", async ({ page }) => {
    await page.setViewportSize({ width: 844, height: 390 });
    for (const [size, width] of [["sm", 320], ["md", 448], ["lg", 672]] as const) {
        const { panel, padding, title } = await open(page, `side=right&size=${size}`, NONE);
        expect([panel.left, panel.right], size).toEqual([844 - width, 844]);
        expect(padding, size).toEqual([0, 0, 0, 0]);
        expect(title.left, size).toBe(panel.left + 24);
    }
    await page.setViewportSize({ width: 390, height: 844 });
    const { panel } = await open(page, "side=right&size=md", NONE);
    expect([panel.left, panel.right]).toEqual([0, 390]);
});

test("a width in the app's class is kept, and what is inside is narrower by the notch", async ({ page }) => {
    await page.setViewportSize({ width: 844, height: 390 });
    const { panel, title, close } = await open(page, "side=right&class=w-[20rem]", { ...NONE, left: 47, right: 59 });
    expect([panel.left, panel.right]).toEqual([844 - 320, 844]);
    expect(title.left).toBe(panel.left + 24);
    expect(close.right).toBeLessThanOrEqual(844 - 59);
});

for (const side of ["left", "right"]) {
    test(`side=${side}: as wide as the screen by --drawer-size, it clears the notch on both edges`, async ({ page }) => {
        await page.setViewportSize({ width: 844, height: 390 });
        const { panel, title, text, save, close } = await open(page, `side=${side}&class=[--drawer-size:100vw]`, { ...NONE, left: 47, right: 59 });
        expect([panel.left, panel.right]).toEqual([0, 844]);
        for (const part of [title, text]) expect(part.left).toBe(47 + 24);
        for (const part of [text, save]) expect(part.right).toBe(844 - 59 - 24);
        expect(close.right).toBeLessThanOrEqual(844 - 59);
    });
}

test("padding all round in the app's class is what the panel has, at the top too", async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    expect((await open(page, "side=right&class=p-4", { ...NONE, top: 59 })).padding.slice(0, 2)).toEqual([16, 16]);
});

for (const side of ["left", "right", "start", "end"]) {
    for (const dir of ["ltr", "rtl"]) {
        test(`side=${side}, ${dir}: padding in the app's class is what the panel has, and moves the content by as much, with and without a notch`, async ({ page }) => {
            await page.setViewportSize({ width: 844, height: 390 });
            const query = `side=${side}&dir=${dir}`;
            const start = dir === "ltr" ? "left" : "right";
            for (const insets of [NONE, { top: 0, bottom: 21, left: 47, right: 59 }]) {
                const plain = await open(page, query, insets);
                expect(plain.padding).toEqual([0, 0, insets.bottom, 0]);
                for (const [name, edge, size] of [["ps-4", start, 16], ["pe-6", start === "left" ? "right" : "left", 24], ["pl-4", "left", 16], ["pr-4", "right", 16]] as const) {
                    const own = await open(page, `${query}&class=${name}`, insets);
                    expect(own.padding, name).toEqual([0, edge === "right" ? size : 0, insets.bottom, edge === "left" ? size : 0]);
                    expect(own.panel, name).toEqual(plain.panel);
                    const moved = edge === "left" ? own.text.left - plain.text.left : plain.text.right - own.text.right;
                    expect(moved, name).toBe(size);
                }
            }
        });
    }
}
