import { expect, test, type Page } from "@playwright/test";

import { gotoHydrated } from "./helpers/hydration";

/**
 * `focusFirstInvalid` in a browser, on a form with every field of the
 * library (/chaos-lab/focus-first-invalid): what jsdom cannot show.
 *
 *   - Each field, alone with an error, takes focus in a control that is
 *     shown, enabled and inside the field, and that control is in view.
 *   - With every field in error, the first in the page takes it.
 *   - A field in a closed panel and a disabled field are passed over.
 *   - The scroll is smooth, and at once where less motion is asked for.
 *   - `required="mark"` on a form that is not `novalidate`: the browser
 *     holds nothing and the submit reaches the page.
 *   - An error given as a list shows its first message only.
 *   - After a submit pressed with a mouse, the field that takes focus shows
 *     a focus ring: where the browser takes `focus({ focusVisible: true })`,
 *     and where it does not. In light and with forced colours.
 */

const LAB = "/chaos-lab/focus-first-invalid";

const send = (page: Page) => page.getByRole("button", { name: "Send" }).click();
const found = (page: Page) => page.getByTestId("found");

/** What has focus, and whether it can be seen and used. */
const focused = (page: Page) =>
    page.evaluate(() => {
        const active = document.activeElement as HTMLElement;
        const box = active.getBoundingClientRect();
        return {
            tag: active.tagName.toLowerCase(),
            name: active.getAttribute("name"),
            role: active.getAttribute("role") ?? (active as HTMLInputElement).type ?? null,
            label: active.getAttribute("aria-label") ?? active.closest("label")?.textContent?.trim() ?? document.querySelector(`label[for="${active.id}"]`)?.textContent?.trim() ?? null,
            disabled: active.matches(":disabled"),
            hidden: active.closest('[aria-hidden="true"], [hidden], [inert]') !== null,
            shown: active.checkVisibility(),
            inView: box.bottom > 0 && box.top < window.innerHeight,
        };
    });

/** For each field alone in error: something that tells the control that must take focus. */
const FIELDS: [name: string, expected: { tag: string; name?: string | null; role?: string }][] = [
    ["name", { tag: "input", name: "name" }],
    ["notes", { tag: "textarea", name: "notes" }],
    ["team", { tag: "button", role: "combobox" }],
    ["city", { tag: "input", name: "city" }],
    ["tags", { tag: "input", role: "combobox" }],
    ["amount", { tag: "input", role: "text" }],
    ["code", { tag: "input", name: "code" }],
    ["date", { tag: "button", role: "combobox" }],
    ["time", { tag: "button", role: "combobox" }],
    ["month", { tag: "button", role: "combobox" }],
    ["period", { tag: "input", role: "date" }],
    ["place", { tag: "button", role: "combobox" }],
    // A plain button takes no aria-invalid: found by data-invalid.
    ["sort", { tag: "button", role: "button" }],
    ["terms", { tag: "input", name: "terms" }],
    // A radio takes no aria-invalid: found by data-invalid.
    ["single", { tag: "input", name: "single" }],
    ["news", { tag: "button", role: "switch" }],
    // The first box is disabled: the second takes focus.
    ["days", { tag: "input", name: "days" }],
    ["size", { tag: "input", name: "size" }],
    ["view", { tag: "input", name: "view" }],
    ["stars", { tag: "input", name: "stars" }],
    ["plan", { tag: "input", name: "plan" }],
    ["extras", { tag: "input", name: "extras" }],
    ["outline", { tag: "input", name: "outline" }],
];

test.describe("focusFirstInvalid: each field", () => {
    for (const [name, expected] of FIELDS) {
        test(`${name} alone in error takes focus`, async ({ page }) => {
            await gotoHydrated(page, `${LAB}?invalid=${name}`);
            await send(page);
            await expect(found(page)).toHaveText("true");
            const active = await focused(page);
            expect(active).toMatchObject({ disabled: false, hidden: false, shown: true });
            expect(active.tag).toBe(expected.tag);
            if (expected.name !== undefined) expect(active.name).toBe(expected.name);
            if (expected.role !== undefined) expect(active.role).toBe(expected.role);
            // The control is inside the field that has the message.
            const insideField = await page.evaluate((field) => {
                const alert = [...document.querySelectorAll('[role="alert"]')].find((element) => element.textContent?.includes(`Check ${field}.`));
                if (!alert) return "no message";
                let host: Element | null = alert;
                while (host && !host.contains(document.activeElement)) host = host.parentElement;
                return host !== null && host.tagName !== "FORM" && host.tagName !== "MAIN" && host.tagName !== "BODY";
            }, name);
            expect(insideField).toBe(true);
            // Scrolled into view, once the smooth scroll has ended.
            await expect.poll(async () => (await focused(page)).inView).toBe(true);
        });
    }

    test("the table has every field of the lab that can take focus", async ({ page }) => {
        await gotoHydrated(page, LAB);
        await send(page);
        const fields = await page.evaluate(() => [...document.querySelectorAll('[role="alert"]')].map((alert) => /Check (\w+)\./.exec(alert.textContent ?? "")?.[1]));
        expect(fields.filter((field) => field !== "tucked" && field !== "off").sort()).toEqual(FIELDS.map(([name]) => name).sort());
    });
});

test.describe("focusFirstInvalid: which field", () => {
    test("with every field in error, the first in the page takes focus", async ({ page }) => {
        await gotoHydrated(page, LAB);
        await send(page);
        await expect(found(page)).toHaveText("true");
        expect(await focused(page)).toMatchObject({ tag: "input", name: "name" });
    });

    test("a radio group gives focus to the chosen radio", async ({ page }) => {
        await gotoHydrated(page, `${LAB}?invalid=size`);
        await send(page);
        await expect(found(page)).toHaveText("true");
        expect(await page.evaluate(() => (document.activeElement as HTMLInputElement).value)).toBe("m");
    });

    test("a group whose first option is disabled gives focus to the next", async ({ page }) => {
        await gotoHydrated(page, `${LAB}?invalid=days`);
        await send(page);
        await expect(found(page)).toHaveText("true");
        expect(await page.evaluate(() => (document.activeElement as HTMLInputElement).value)).toBe("tue");
    });

    test("a field in a closed panel and a disabled field are passed over", async ({ page }) => {
        await gotoHydrated(page, `${LAB}?invalid=tucked,off`);
        await page.getByRole("button", { name: "Send" }).focus();
        await page.keyboard.press("Enter");
        await expect(page.getByTestId("submits")).toHaveText("1");
        await expect(found(page)).toHaveText("false");
        // Focus stayed on the button that sent the form.
        expect(await page.evaluate(() => document.activeElement?.textContent?.trim())).toBe("Send");
    });

    test("with the panel open, its field is found", async ({ page }) => {
        await gotoHydrated(page, `${LAB}?invalid=tucked,off`);
        // Closed, the field is in the page (inside the closed <details>) and not shown.
        await expect(page.locator('input[name="tucked"]')).toHaveCount(1);
        await expect(page.locator('input[name="tucked"]')).toBeHidden();
        await page.locator("summary", { hasText: "More" }).click();
        await expect(page.getByLabel("Tucked away")).toBeVisible();
        await send(page);
        await expect(found(page)).toHaveText("true");
        expect(await focused(page)).toMatchObject({ tag: "input", name: "tucked" });
    });

    test("no field in error: false, and focus is left alone", async ({ page }) => {
        await gotoHydrated(page, `${LAB}?invalid=`);
        await send(page);
        await expect(found(page)).toHaveText("false");
        expect(await page.locator('[role="alert"]').count()).toBe(0);
    });
});

test.describe("focusFirstInvalid: scrolling", () => {
    /** Records how `scrollIntoView` is called on the page. */
    const record = (page: Page) =>
        page.addInitScript(() => {
            const calls: unknown[] = [];
            (window as unknown as { __scrolls: unknown[] }).__scrolls = calls;
            const original = Element.prototype.scrollIntoView;
            Element.prototype.scrollIntoView = function (options) {
                calls.push(options);
                return original.call(this, options);
            };
        });
    const scrolls = (page: Page) => page.evaluate(() => (window as unknown as { __scrolls: unknown[] }).__scrolls);

    test("a field below the fold is brought to the middle, smoothly", async ({ page }) => {
        await record(page);
        await page.setViewportSize({ width: 390, height: 600 });
        await gotoHydrated(page, `${LAB}?invalid=outline`);
        await page.getByRole("button", { name: "Send" }).focus();
        await page.keyboard.press("Enter");
        await expect(found(page)).toHaveText("true");
        expect(await scrolls(page)).toContainEqual({ block: "center", inline: "nearest", behavior: "smooth" });
        await expect.poll(async () => (await focused(page)).inView).toBe(true);
    });

    test("at once where less motion is asked for", async ({ page }) => {
        await record(page);
        await page.emulateMedia({ reducedMotion: "reduce" });
        await page.setViewportSize({ width: 390, height: 600 });
        await gotoHydrated(page, `${LAB}?invalid=name`);
        await page.getByRole("button", { name: "Send" }).scrollIntoViewIfNeeded();
        await send(page);
        await expect(found(page)).toHaveText("true");
        expect(await scrolls(page)).toContainEqual({ block: "center", inline: "nearest", behavior: "instant" });
        // No animation to wait for: the field is in view in the same task.
        expect((await focused(page)).inView).toBe(true);
    });

    test("at once where less motion is asked for, also on a page whose own CSS scrolls smoothly", async ({ page }) => {
        await record(page);
        await page.emulateMedia({ reducedMotion: "reduce" });
        await page.setViewportSize({ width: 390, height: 600 });
        await gotoHydrated(page, `${LAB}?invalid=outline`);
        // `behavior: "auto"` follows this; "instant" does not.
        await page.addStyleTag({ content: "html, body, * { scroll-behavior: smooth !important; }" });
        await page.evaluate(() => window.scrollTo({ top: 0, behavior: "instant" }));
        const moved = await page.evaluate(async () => {
            const form = document.querySelector<HTMLFormElement>('[data-lab="form"]')!;
            form.requestSubmit();
            // The page's handler waits for a tick before it calls focusFirstInvalid.
            await new Promise((resolve) => setTimeout(resolve, 0));
            await Promise.resolve();
            const box = document.activeElement!.getBoundingClientRect();
            return { name: (document.activeElement as HTMLInputElement).name, inView: box.bottom > 0 && box.top < window.innerHeight, y: window.scrollY };
        });
        expect(await scrolls(page)).toContainEqual({ block: "center", inline: "nearest", behavior: "instant" });
        // In the same task as the call: a smooth scroll would still be at the top.
        expect(moved).toMatchObject({ name: "outline", inView: true });
        expect(moved.y).toBeGreaterThan(200);
    });
});

/**
 * A press on the submit button with a mouse, and focus moved by the page to a
 * control that is not a text field: `:focus-visible` does not match there, so
 * the field had focus and showed nothing. The ring is whatever the field draws
 * for keyboard focus: an outline or a box-shadow, on the control, on an
 * element around it or on the one after it. So this reads those while the
 * field has focus and again once it has lost it, and the ring is what differs.
 */
const RING_FIELDS = [
    "team", "date", "time", "month", "place", "sort", "terms", "single", "news", "days", "size", "view", "stars", "plan", "extras", "outline",
    // Text fields: the browser shows the ring by itself. Here so that every field is read.
    "name", "notes", "city", "tags", "amount", "code", "period",
] as const;

/**
 * The chosen row of a RadioGroup wears the ring whether or not it has focus
 * (`chosenRing`, on by default), and the chosen radio is the one that takes
 * focus. So focus adds nothing there to tell by: the ring has to be on the row
 * while it has focus, which is what is read. With forced colours that ring, a
 * box-shadow, is gone, and the outline that focus adds is read as for the rest.
 */
const CHOSEN_ROW_IS_RINGED = new Set<string>(["size"]);

/** The outlines and shadows on the focused control, the five elements around it and their next siblings. */
const ringMarks = (page: Page) =>
    page.evaluate(() => {
        const store = window as unknown as { __ringChain?: Element[] };
        if (!store.__ringChain) {
            const chain: Element[] = [];
            let element: Element | null = document.activeElement;
            for (let level = 0; level < 6 && element && element !== document.body && element.tagName !== "FORM"; level += 1) {
                chain.push(element);
                if (element.nextElementSibling) chain.push(element.nextElementSibling);
                element = element.parentElement;
            }
            // A CodeField draws its ring on the box the caret is in, beside the input.
            chain.push(...(document.activeElement?.parentElement?.querySelectorAll("[data-code-cell]") ?? []));
            store.__ringChain = chain;
        }
        return store.__ringChain.map((element) => {
            const style = getComputedStyle(element);
            const outlined = style.outlineStyle !== "none" && parseFloat(style.outlineWidth) >= 2;
            return { outline: outlined ? `${style.outlineWidth} ${style.outlineStyle} ${style.outlineColor}` : "", shadow: style.boxShadow === "none" ? "" : style.boxShadow };
        });
    });

async function ringAfterMouseSubmit(page: Page, name: string, outlineOnly: boolean) {
    await gotoHydrated(page, `${LAB}?invalid=${name}`);
    // A real mouse: the pointer is moved to the button and pressed.
    await page.getByRole("button", { name: "Send" }).scrollIntoViewIfNeeded();
    const box = (await page.getByRole("button", { name: "Send" }).boundingBox())!;
    await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
    await page.mouse.down();
    await page.mouse.up();
    await expect(found(page)).toHaveText("true");
    // Past the scroll and any transition of the ring.
    await expect.poll(async () => (await focused(page)).inView).toBe(true);
    await page.waitForTimeout(350);
    const withFocus = await ringMarks(page);
    await page.evaluate(() => (document.activeElement as HTMLElement).blur());
    await page.waitForTimeout(350);
    const without = await ringMarks(page);
    if (CHOSEN_ROW_IS_RINGED.has(name) && !outlineOnly) {
        // The 2px gap and 2px ring of `.focus-ring`, on the row that holds the focused radio.
        return withFocus.filter((marks) => /0px 0px 0px 2px.*0px 0px 0px 4px/.test(marks.shadow));
    }
    return withFocus.filter((marks, index) => (marks.outline !== "" && marks.outline !== without[index].outline) || (!outlineOnly && marks.shadow !== "" && marks.shadow !== without[index].shadow));
}

/** As a browser that does not know `focusVisible`: the option is dropped before the call. */
const withoutFocusVisibleOption = (page: Page) =>
    page.addInitScript(() => {
        const original = HTMLElement.prototype.focus;
        HTMLElement.prototype.focus = function (options) {
            if (options && "focusVisible" in options) {
                const { focusVisible: _dropped, ...rest } = options as FocusOptions & { focusVisible?: boolean };
                return original.call(this, rest);
            }
            return original.call(this, options);
        };
    });

for (const [mode, forced] of [["light", false], ["forced colours", true]] as const) {
    test.describe(`focusFirstInvalid: the ring after a submit by mouse, ${mode}`, () => {
        test.use({ colorScheme: "light", ...(forced ? { forcedColors: "active" as const } : {}) });

        for (const name of RING_FIELDS) {
            test(`${name} shows a focus ring`, async ({ page }) => {
                const rings = await ringAfterMouseSubmit(page, name, forced);
                expect(rings.length, `no outline or shadow that focus adds, on ${name}`).toBeGreaterThan(0);
            });

            test(`${name} shows a focus ring where focus() takes no focusVisible`, async ({ page }) => {
                await withoutFocusVisibleOption(page);
                const rings = await ringAfterMouseSubmit(page, name, forced);
                expect(rings.length, `no outline or shadow that focus adds, on ${name}`).toBeGreaterThan(0);
            });
        }

        test("the mark the helper leaves where the browser shows no ring is gone when focus leaves", async ({ page }) => {
            await withoutFocusVisibleOption(page);
            await gotoHydrated(page, `${LAB}?invalid=team`);
            await send(page);
            await expect(found(page)).toHaveText("true");
            await expect(page.locator("[data-zabi-focus-visible]")).toHaveCount(1);
            expect(await page.evaluate(() => document.activeElement?.hasAttribute("data-zabi-focus-visible"))).toBe(true);
            await page.keyboard.press("Tab");
            await expect(page.locator("[data-zabi-focus-visible]")).toHaveCount(0);
        });
    });
}

test.describe("focusFirstInvalid: the ring is for focus the page moved", () => {
    test("a control pressed with a mouse shows no ring and has no mark", async ({ page }) => {
        await gotoHydrated(page, `${LAB}?invalid=team`);
        await page.getByRole("combobox", { name: "Team" }).click();
        await page.keyboard.press("Escape");
        await expect(page.locator("[data-zabi-focus-visible]")).toHaveCount(0);
    });
});

test.describe('required="mark" and error as a list', () => {
    test("a form that is not novalidate is sent with every marked field empty", async ({ page }) => {
        await gotoHydrated(page, `${LAB}?required=mark&invalid=name`);
        const form = page.locator('[data-lab="form"]');
        expect(await form.evaluate((element: HTMLFormElement) => element.noValidate)).toBe(false);
        expect(await form.locator("[required]").count()).toBe(0);
        expect(await form.evaluate((element: HTMLFormElement) => element.checkValidity())).toBe(true);
        await send(page);
        // The browser held nothing: the page's own handler ran and gave its message.
        await expect(page.getByTestId("submits")).toHaveText("1");
        await expect(page.getByRole("alert")).toHaveText("Check name.");
        await expect(page.getByLabel("Name")).toHaveAttribute("aria-required", "true");
        await expect(page.getByRole("textbox", { name: "Name" })).toBeFocused();
    });

    test("the marked fields say required in the browser's accessibility tree", async ({ page }) => {
        await gotoHydrated(page, `${LAB}?required=mark&invalid=`);
        for (const name of ["Name", "Notes", "Amount"]) await expect(page.getByRole("textbox", { name, exact: true })).toHaveAttribute("aria-required", "true");
        await expect(page.getByRole("combobox", { name: "Team" })).toHaveAttribute("aria-required", "true");
        await expect(page.getByRole("radiogroup", { name: "Size" })).toHaveAttribute("aria-required", "true");
        // A file input takes no aria-required: the word is in its name.
        await expect(page.locator('input[type="file"]')).toHaveAccessibleName("Outline (required)");
    });

    test("a list of messages shows the first, and the field is found by it", async ({ page }) => {
        await gotoHydrated(page, `${LAB}?list=1&invalid=notes,days`);
        await send(page);
        await expect(found(page)).toHaveText("true");
        await expect(page.getByRole("alert")).toHaveText(["Check notes.", "Check days."]);
        await expect(page.getByText("A second message")).toHaveCount(0);
        expect(await focused(page)).toMatchObject({ tag: "textarea", name: "notes" });
    });
});

/**
 * CodeField draws its focus ring itself, as a box-shadow on the box the caret
 * is in; the input over the boxes is transparent, caret and all. Forced colours
 * drop every box-shadow, so with them on the field had nothing to show for
 * focus. The box has an outline there.
 */
test.describe("CodeField: the focus indicator with forced colours", () => {
    test.use({ forcedColors: "active", colorScheme: "light" });

    test("the box the caret is in has an outline, with the keyboard and after a press", async ({ page }) => {
        await gotoHydrated(page, `${LAB}?invalid=`);
        const input = page.locator('input[name="code"]');
        const outlined = () =>
            page.evaluate(() =>
                [...document.querySelectorAll("[data-code-cell]")].map((cell) => {
                    const style = getComputedStyle(cell);
                    return style.outlineStyle !== "none" && parseFloat(style.outlineWidth) >= 2;
                }),
            );
        expect((await outlined()).some(Boolean)).toBe(false);

        await input.focus();
        await expect.poll(outlined).toEqual([true, false, false, false, false, false]);
        const highlight = await page.evaluate(() => {
            const probe = document.createElement("span");
            probe.style.forcedColorAdjust = "none";
            probe.style.color = "Highlight";
            document.body.append(probe);
            const colour = getComputedStyle(probe).color;
            probe.remove();
            return colour;
        });
        // The colour of the box is animated, its outline's with it: read once that has ended.
        await expect.poll(() => page.locator("[data-code-cell]").first().evaluate((cell) => getComputedStyle(cell).outlineColor)).toBe(highlight);
        // The outline follows the caret.
        await page.keyboard.type("12");
        await expect.poll(outlined).toEqual([false, false, true, false, false, false]);
        await page.keyboard.press("Tab");
        await expect.poll(async () => (await outlined()).some(Boolean)).toBe(false);

        // A press on a box: the input lies over the boxes and takes it.
        const second = (await page.locator("[data-code-cell]").nth(1).boundingBox())!;
        await page.mouse.click(second.x + second.width / 2, second.y + second.height / 2);
        await expect(input).toBeFocused();
        await expect.poll(async () => (await outlined()).filter(Boolean).length).toBe(1);
    });
});
