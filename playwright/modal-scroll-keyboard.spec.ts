import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";

import { gotoHydrated } from "./helpers/hydration";

/**
 * A dialog with more text than fits is read with the keyboard too: the part
 * that scrolls is a Tab stop while it is longer than its box and holds no
 * control. WebKit never stops at such a box by itself, and no browser got past
 * the focus trap to one after the last control.
 */
test.use({ viewport: { width: 1000, height: 600 } });

const dialog = (page: Page) => page.getByRole("dialog", { name: "Terms of play" });
const body = (page: Page) => dialog(page).locator("[data-modal-body], [data-slide-up-content]");
const close = (page: Page) => dialog(page).getByRole("button", { name: "Close" });
const accept = (page: Page) => page.getByTestId("accept");

async function open(page: Page, name: string) {
    await gotoHydrated(page, "/chaos-lab/modal-scroll");
    await page.getByTestId(`open-${name}`).focus();
    await page.keyboard.press("Enter");
    await expect(dialog(page)).toBeVisible();
    await expect.poll(() => dialog(page).evaluate((el) => el.contains(document.activeElement))).toBe(true);
    await dialog(page).evaluate((el) => Promise.all(el.getAnimations().map((one) => one.finished)));
}

/** The box has focus, says whose text it holds, shows a ring and scrolls by key. */
async function readsByKeyboard(page: Page) {
    const box = body(page);
    await expect(box).toBeFocused();
    await expect(box).toHaveAttribute("tabindex", "0");
    await expect(box).toHaveRole("group");
    await expect(box).toHaveAccessibleName("Terms of play");
    await expect(box).toHaveCSS("outline-style", "solid");
    await page.keyboard.press("PageDown");
    await expect.poll(() => box.evaluate((el) => el.scrollTop)).toBeGreaterThan(100);
}

for (const name of ["text", "text-footer", "slide"]) {
    test(`${name}: Tab reaches the text, the keys scroll it, and Tab goes round`, async ({ page }) => {
        await open(page, name);
        await expect(close(page), "Focus starts where it did").toBeFocused();
        await page.keyboard.press("Tab");
        await readsByKeyboard(page);
        if (name !== "text") {
            await page.keyboard.press("Tab");
            await expect(accept(page)).toBeFocused();
        }
        await page.keyboard.press("Tab");
        await expect(close(page)).toBeFocused();
        await page.keyboard.press("Shift+Tab");
        if (name !== "text") {
            await expect(accept(page)).toBeFocused();
            await page.keyboard.press("Shift+Tab");
        }
        await expect(body(page)).toBeFocused();
    });

    test(`${name}: axe finds nothing in the open dialog`, async ({ page }) => {
        await open(page, name);
        const { violations, passes } = await new AxeBuilder({ page }).include('[role="dialog"]').analyze();
        expect(violations.map(({ id }) => id)).toEqual([]);
        expect(passes.map(({ id }) => id), "The rule for boxes that scroll had something to look at").toContain(
            "scrollable-region-focusable",
        );
    });
}

test("without a header focus starts on the button, as it did, and Shift+Tab goes to the text", async ({ page }) => {
    await open(page, "no-header");
    await expect(accept(page)).toBeFocused();
    await page.keyboard.press("Shift+Tab");
    await expect(body(page)).toBeFocused();
    await expect(body(page), "Nothing on the page names it").not.toHaveAttribute("role");
});

for (const name of ["short", "slide-short"]) {
    test(`${name}: text that fits is no stop`, async ({ page }) => {
        await open(page, name);
        await expect(close(page)).toBeFocused();
        await expect(body(page)).not.toHaveAttribute("tabindex");
        await expect(body(page)).not.toHaveAttribute("role");
        await page.keyboard.press("Tab");
        await expect(accept(page)).toBeFocused();
    });
}

for (const name of ["fields", "slide-fields"]) {
    test(`${name}: a long body with a field in it is no stop of its own`, async ({ page, browserName }) => {
        await open(page, name);
        await expect(close(page)).toBeFocused();
        await expect(body(page)).not.toHaveAttribute("tabindex");
        await page.keyboard.press("Tab");
        // Firefox stops at every box that scrolls.
        if (browserName === "firefox") await page.keyboard.press("Tab");
        await expect(dialog(page).getByLabel("Name")).toBeFocused();
    });
}

test("text that grows after the dialog has opened becomes a stop", async ({ page }) => {
    await open(page, "grows");
    await expect(body(page)).not.toHaveAttribute("tabindex");
    await page.getByTestId("late").evaluate((el) => (el as HTMLElement).click());
    await expect(body(page)).toHaveAttribute("tabindex", "0");
    await page.keyboard.press("Tab");
    await readsByKeyboard(page);
});

test("the only field of a long body is disabled, and enabled again: a stop only meanwhile", async ({ page }) => {
    await open(page, "fields");
    await expect(body(page)).not.toHaveAttribute("tabindex");
    const lock = () => page.getByTestId("lock").evaluate((el) => (el as HTMLElement).click());
    await lock();
    await expect(body(page)).toHaveAttribute("tabindex", "0");
    await lock();
    await expect(body(page)).not.toHaveAttribute("tabindex");
});

for (const name of ["fieldset", "inert", "hidden"]) {
    test(`${name}: the part with the only field is taken out: the text is a stop, and Tab stays in the dialog`, async ({ page }) => {
        await open(page, name);
        await expect(body(page)).not.toHaveAttribute("tabindex");
        await page.getByTestId("lock").evaluate((el) => (el as HTMLElement).click());
        await expect(body(page)).toHaveAttribute("tabindex", "0");
        await expect(close(page)).toBeFocused();
        for (let round = 0; round < 2; round += 1) {
            await page.keyboard.press("Tab");
            await expect(body(page)).toBeFocused();
            await page.keyboard.press("Tab");
            await expect(close(page)).toBeFocused();
        }
        await page.keyboard.press("Shift+Tab");
        await expect(body(page)).toBeFocused();
    });
}

test("a box of the app's own that scrolls after the last control is reached where the browser stops at one", async ({
    page,
    browserName,
}) => {
    await open(page, "nested");
    const box = page.getByTestId("box");
    await page.keyboard.press("Tab");
    await expect(page.getByTestId("last")).toBeFocused();
    await page.keyboard.press("Tab");
    if (browserName !== "webkit") {
        await expect(box).toBeFocused();
        await page.keyboard.press("PageDown");
        await expect.poll(() => box.evaluate((el) => el.scrollTop)).toBeGreaterThan(40);
        await page.keyboard.press("Tab");
    }
    await expect(close(page)).toBeFocused();
    await page.keyboard.press("Shift+Tab");
    await expect(browserName === "webkit" ? page.getByTestId("last") : box).toBeFocused();
});

/** The order Tab goes in, from the close button and back to it. */
const ORDERS: Record<string, string[]> = {
    svg: ["Close", "a", "s1", "s2", "z"],
    collapsible: ["Close", "a", "SUMMARY", "z"],
    "collapsible-last": ["Close", "a", "SUMMARY"],
    radios: ["Close", "a", "r1"],
    "fieldset-last": ["Close", "a"],
    "inert-last": ["Close", "a"],
    "hidden-last": ["Close", "a"],
    editable: ["Close", "a", "text", "text2"],
    "editable-nested": ["Close", "a", "text"],
    "radios-behind": ["Close", "a"],
    "radios-hidden": ["Close", "a", "r1"],
    "radios-inert": ["Close", "a", "r1"],
    "radios-inert-z": ["Close", "a", "r1", "z"],
};

const focused = (page: Page) =>
    page.evaluate(() => {
        const el = document.activeElement;
        return el?.getAttribute("data-testid") ?? el?.getAttribute("aria-label") ?? el?.tagName ?? "";
    });

for (const [name, order] of Object.entries(ORDERS)) {
    test(`${name}: Tab stops at every control and stays in the dialog, both ways`, async ({ page }) => {
        await open(page, name);
        await expect(close(page)).toBeFocused();
        const walk = async (key: string) => {
            const seen: string[] = [];
            for (let step = 0; step < order.length * 2; step += 1) {
                await page.keyboard.press(key);
                seen.push(await focused(page));
            }
            return seen;
        };
        const round = [...order.slice(1), order[0]];
        expect(await walk("Tab")).toEqual([...round, ...round]);
        const back = [...order].reverse();
        expect(await walk("Shift+Tab")).toEqual([...back, ...back]);
    });
}

test("radios-empty: with no choice made, Tab goes past the group and stays in the dialog", async ({ page }) => {
    await open(page, "radios-empty");
    for (const [key, at] of [["Tab", "a"], ["Tab", "r1"], ["Tab", "Close"], ["Tab", "a"], ["Shift+Tab", "Close"]]) {
        await page.keyboard.press(key);
        expect(await focused(page)).toBe(at);
    }
});

test("radios-empty-z: going back past a group with no choice made, no control is skipped", async ({ page }) => {
    await open(page, "radios-empty-z");
    await page.keyboard.press("Shift+Tab");
    expect(await focused(page)).toBe("z");
    await page.keyboard.press("Shift+Tab");
    // The last radio, or the first: browsers differ.
    expect(await focused(page)).toMatch(/^r[12]$/);
    await page.keyboard.press("Shift+Tab");
    expect(await focused(page)).toBe("a");
});

test("radio-first: initialFocus can name a radio that Tab goes past", async ({ page }) => {
    await open(page, "radio-first");
    expect(await focused(page)).toBe("r2");
    await page.keyboard.press("Tab");
    await expect(close(page)).toBeFocused();
});

test("hands-on: a last control that hands focus to a field inside it is reached going back", async ({ page }) => {
    await open(page, "hands-on");
    await page.keyboard.press("Shift+Tab");
    expect(await focused(page)).toBe("inside");
});
