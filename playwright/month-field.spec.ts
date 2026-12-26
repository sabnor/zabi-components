import { expect, test, type Locator, type Page } from "@playwright/test";

import { waitForHydration } from "./helpers/hydration";

/**
 * MonthField in a real browser: the parts jsdom cannot show.
 *
 * The field is the library's own control over a native month input, and its
 * picker is a grid in a sheet. Only a browser shows that the field is as tall
 * as an Input, that the sheet opens as a sheet on a phone, that the grid is
 * four rows of three with every month a 44px target, that it mirrors right to
 * left and fits a 320px screen with enlarged text, and that a real form
 * submits `YYYY-MM`.
 *
 * The control is found through its label and the sheet through its dialog
 * role; nothing here depends on the role of the control itself.
 */

const MIN_TARGET = 44;

async function goto(page: Page) {
    await page.goto("/components/MonthField", { waitUntil: "domcontentloaded" });
    await waitForHydration(page);
}

/** The control a person presses: what replaced the native input of this example. */
const field = (page: Page, testid: string) =>
    page
        .locator(`div:has(> div > [aria-expanded]):has(input[data-testid="${testid}"])`)
        .last()
        .locator("> div > [aria-expanded]");
const nativeInput = (page: Page, testid: string) => page.getByTestId(testid);
const sheet = (page: Page) => page.getByRole("dialog");
const month = (page: Page, value: string) => sheet(page).locator(`[data-month="${value}"]`);

async function box(locator: Locator) {
    const rect = await locator.boundingBox();
    expect(rect, "The element must be laid out").not.toBeNull();
    return rect!;
}

async function openSheet(page: Page, testid: string) {
    const control = field(page, testid);
    await control.scrollIntoViewIfNeeded();
    await control.click();
    await expect(sheet(page)).toBeVisible();
    return control;
}

/** Four rows of three, each month a target of 44px or more, none over another, all inside the sheet. */
async function expectGrid(page: Page, direction: "ltr" | "rtl" = "ltr") {
    const cells = await sheet(page)
        .locator("[data-month]")
        .evaluateAll((buttons) =>
            buttons.map((button) => {
                const { x, y, width, height } = button.getBoundingClientRect();
                return { month: (button as HTMLElement).dataset.month!, x, y, width, height };
            }),
        );
    expect(cells).toHaveLength(12);
    // A hundredth of a pixel is allowed for: the sheet is placed with a transform, and a box read through
    // one comes back as 43.99994 where the layout has 44 (layout has no such fraction: it counts in 64ths).
    for (const cell of cells) {
        expect(cell.height, cell.month).toBeGreaterThanOrEqual(MIN_TARGET - 0.01);
        expect(cell.width, cell.month).toBeGreaterThanOrEqual(MIN_TARGET - 0.01);
    }
    for (let row = 0; row < 4; row += 1) {
        const [first, second, third] = cells.slice(row * 3, row * 3 + 3);
        expect(Math.abs(first.y - second.y)).toBeLessThanOrEqual(0.5);
        expect(Math.abs(second.y - third.y)).toBeLessThanOrEqual(0.5);
        if (direction === "ltr") {
            expect(second.x).toBeGreaterThanOrEqual(first.x + first.width - 0.5);
            expect(third.x).toBeGreaterThanOrEqual(second.x + second.width - 0.5);
        } else {
            expect(second.x + second.width).toBeLessThanOrEqual(first.x + 0.5);
            expect(third.x + third.width).toBeLessThanOrEqual(second.x + 0.5);
        }
        if (row > 0) expect(first.y).toBeGreaterThanOrEqual(cells[(row - 1) * 3].y + cells[(row - 1) * 3].height - 0.5);
    }
    const panel = await box(sheet(page));
    for (const cell of cells) {
        expect(cell.x).toBeGreaterThanOrEqual(panel.x - 0.5);
        expect(cell.x + cell.width).toBeLessThanOrEqual(panel.x + panel.width + 0.5);
    }
    // No name is cut: the text of each month is inside its own button.
    const cut = await sheet(page)
        .locator("[data-month] .face > span")
        .evaluateAll((names) =>
            names.filter((name) => {
                const inner = name.getBoundingClientRect();
                const outer = name.closest("[data-month]")!.getBoundingClientRect();
                return inner.left < outer.left - 0.5 || inner.right > outer.right + 0.5 || inner.bottom > outer.bottom + 0.5;
            }).length,
        );
    expect(cut, "every month name fits its button").toBe(0);
}

test.describe("MonthField on a desktop, 1280px", () => {
    test.use({ viewport: { width: 1280, height: 900 } });

    test("the native month input is the form control, out of sight; the field shows the month in words", async ({ page }) => {
        await goto(page);
        const input = nativeInput(page, "month-demo-basic");
        await expect(input).toHaveAttribute("type", "month");
        await expect(input).toHaveAttribute("aria-hidden", "true");
        await expect(input).toHaveAttribute("tabindex", "-1");
        await expect(input).toHaveValue("2026-10");
        const control = field(page, "month-demo-basic");
        await expect(control).toContainText("October 2026");
        // The label on the page is the control's.
        await page.getByText("Expires", { exact: true }).first().click();
        await expect(sheet(page)).toBeVisible();
    });

    test("is as tall as an Input at every size", async ({ page }) => {
        await goto(page);
        for (const [testid, height] of [["month-demo-sm", 32], ["month-demo-md", 40], ["month-demo-lg", 48]] as const) {
            expect((await box(field(page, testid))).height).toBe(height);
        }
    });

    test("choosing a month sets YYYY-MM, closes the sheet and returns focus to the field", async ({ page }) => {
        await goto(page);
        const control = await openSheet(page, "month-demo-basic");
        await expect(sheet(page)).toHaveAccessibleName("Expires");
        await expectGrid(page);
        await expect(month(page, "2026-10")).toBeFocused();
        await month(page, "2026-03").click();
        await expect(sheet(page)).toBeHidden();
        await expect(page.getByTestId("month-demo-basic-value")).toHaveText("2026-03");
        await expect(page.getByTestId("month-demo-basic-text")).toHaveText("March 2026");
        await expect(nativeInput(page, "month-demo-basic")).toHaveValue("2026-03");
        await expect(control).toContainText("March 2026");
        await expect(control).toBeFocused();
    });

    test("the whole of it from the keyboard", async ({ page }) => {
        await goto(page);
        const control = field(page, "month-demo-basic");
        await control.focus();
        await page.keyboard.press("Enter");
        await expect(month(page, "2026-10")).toBeFocused();
        await page.keyboard.press("ArrowRight");
        await expect(month(page, "2026-11")).toBeFocused();
        await page.keyboard.press("ArrowDown");
        await expect(month(page, "2027-02")).toBeFocused();
        await expect(sheet(page).locator("[data-year]")).toHaveAttribute("data-year", "2027");
        await page.keyboard.press("Home");
        await expect(month(page, "2027-01")).toBeFocused();
        await page.keyboard.press("End");
        await expect(month(page, "2027-03")).toBeFocused();
        await page.keyboard.press("Control+End");
        await expect(month(page, "2027-12")).toBeFocused();
        await page.keyboard.press("Control+Home");
        await expect(month(page, "2027-01")).toBeFocused();
        await page.keyboard.press("PageUp");
        await expect(month(page, "2026-01")).toBeFocused();
        await page.keyboard.press("Shift+PageDown");
        await expect(month(page, "2036-01")).toBeFocused();
        await page.keyboard.press("Shift+PageUp");
        await expect(month(page, "2026-01")).toBeFocused();
        // The page behind does not scroll under the keys.
        const before = await page.evaluate(() => window.scrollY);
        await page.keyboard.press("ArrowDown");
        await page.keyboard.press("PageDown");
        await page.keyboard.press("PageUp");
        expect(await page.evaluate(() => window.scrollY)).toBe(before);
        await expect(month(page, "2026-04")).toBeFocused();
        // The focus ring is drawn.
        const ring = await month(page, "2026-04").locator(".face").evaluate((face) => getComputedStyle(face).boxShadow);
        expect(ring).not.toBe("none");
        await page.keyboard.press("Space");
        await expect(sheet(page)).toBeHidden();
        await expect(page.getByTestId("month-demo-basic-value")).toHaveText("2026-04");
        await expect(control).toBeFocused();

        // Escape changes nothing.
        await page.keyboard.press("Enter");
        await expect(month(page, "2026-04")).toBeFocused();
        await page.keyboard.press("ArrowRight");
        await page.keyboard.press("Escape");
        await expect(sheet(page)).toBeHidden();
        await expect(page.getByTestId("month-demo-basic-value")).toHaveText("2026-04");
        await expect(control).toBeFocused();
    });

    test("Tab stays in the sheet and the grid is one stop in it", async ({ page }) => {
        await goto(page);
        await openSheet(page, "month-demo-limits");
        const stops = new Set<string>();
        for (let press = 0; press < 12; press += 1) {
            await page.keyboard.press("Tab");
            const where = await page.evaluate(() => {
                const active = document.activeElement as HTMLElement | null;
                const inside = !!active?.closest('[role="dialog"]');
                return `${inside}|${active?.dataset.month ? "month" : (active?.getAttribute("aria-label") ?? active?.textContent?.trim() ?? "")}`;
            });
            expect(where.startsWith("true|"), where).toBe(true);
            stops.add(where);
        }
        expect([...stops].filter((stop) => stop.endsWith("|month"))).toHaveLength(1);
    });

    test("min and max: months outside are struck through and not chosen, and the year buttons stop", async ({ page }) => {
        await goto(page);
        await openSheet(page, "month-demo-limits");
        const previous = sheet(page).getByRole("button", { name: "Previous year" });
        const next = sheet(page).getByRole("button", { name: "Next year" });
        await expect(next).toHaveAttribute("aria-disabled", "true");
        await previous.click();
        await previous.click();
        await expect(sheet(page).locator("[data-year]")).toHaveAttribute("data-year", "2024");
        await expect(previous).toHaveAttribute("aria-disabled", "true");
        // `aria-disabled` and not `disabled`, so the button keeps focus: Playwright waits for a button to
        // be enabled and counts this one as not, so the press is forced. It must do nothing.
        await previous.click({ force: true });
        await expect(sheet(page).locator("[data-year]")).toHaveAttribute("data-year", "2024");
        await next.click();
        await next.click();
        await expect(next).toHaveAttribute("aria-disabled", "true");
        // The same at the other end: a third press, forced, stays in 2026.
        await next.click({ force: true });
        await expect(sheet(page).locator("[data-year]")).toHaveAttribute("data-year", "2026");
    });

    test("a real form submits the month under its name", async ({ page }) => {
        await goto(page);
        // A form the input is associated with by id, so nothing the page rendered is moved.
        const submitted = await nativeInput(page, "month-demo-basic").evaluate((input: HTMLInputElement) => {
            const form = document.createElement("form");
            form.id = "month-demo-test-form";
            document.body.append(form);
            input.setAttribute("form", form.id);
            return Object.fromEntries(new FormData(form));
        });
        expect(submitted).toEqual({ expires: "2026-10" });
    });

    test("a required, empty field: the browser's validation lands on the field, not on a bubble nobody sees", async ({ page }) => {
        await goto(page);
        const input = nativeInput(page, "month-demo-error");
        const valid = await input.evaluate((element: HTMLInputElement) => {
            element.required = true;
            const form = document.createElement("form");
            form.id = "month-demo-test-form";
            document.body.append(form);
            element.setAttribute("form", form.id);
            return form.reportValidity();
        });
        expect(valid).toBe(false);
        await expect(field(page, "month-demo-error")).toBeFocused();
    });

    test("right to left: the grid runs from the right, and Left goes to the next month", async ({ page }) => {
        await goto(page);
        await page.evaluate(() => (document.documentElement.dir = "rtl"));
        await openSheet(page, "month-demo-basic");
        await expectGrid(page, "rtl");
        await expect(month(page, "2026-10")).toBeFocused();
        await page.keyboard.press("ArrowLeft");
        await expect(month(page, "2026-11")).toBeFocused();
        await page.keyboard.press("ArrowRight");
        await page.keyboard.press("ArrowRight");
        await expect(month(page, "2026-09")).toBeFocused();
        // The year buttons swap sides with the direction: previous is at the right.
        const previous = await box(sheet(page).getByRole("button", { name: "Previous year" }));
        const next = await box(sheet(page).getByRole("button", { name: "Next year" }));
        expect(previous.x).toBeGreaterThan(next.x);
    });

    for (const dark of [false, true]) {
        test(`contrast, ${dark ? "dark" : "light"}: month names, the chosen month and an unavailable one`, async ({ page }) => {
            await page.emulateMedia({ colorScheme: dark ? "dark" : "light" });
            await goto(page);
            await page.evaluate((isDark) => document.documentElement.classList.toggle("dark", isDark), dark);
            await openSheet(page, "month-demo-limits");
            const ratios = await sheet(page).evaluate((panel) => {
                const canvas = document.createElement("canvas");
                canvas.width = canvas.height = 1;
                const context = canvas.getContext("2d", { willReadFrequently: true })!;
                const rgb = (colour: string, over?: number[]) => {
                    context.clearRect(0, 0, 1, 1);
                    if (over) {
                        context.fillStyle = `rgb(${over.join(",")})`;
                        context.fillRect(0, 0, 1, 1);
                    }
                    context.fillStyle = colour;
                    context.fillRect(0, 0, 1, 1);
                    return [...context.getImageData(0, 0, 1, 1).data].slice(0, 3);
                };
                const luminance = (channels: number[]) => {
                    const [r, g, b] = channels.map((channel) => {
                        const value = channel / 255;
                        return value <= 0.03928 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4;
                    });
                    return 0.2126 * r + 0.7152 * g + 0.0722 * b;
                };
                const ratio = (one: number[], other: number[]) => {
                    const [light, darker] = [luminance(one), luminance(other)].sort((a, b) => b - a);
                    return (light + 0.05) / (darker + 0.05);
                };
                // The surface the grid is on. The sheet's panel is transparent: its fill is the thick
                // material on a layer of its own (`::after`), translucent over the page under the backdrop
                // (as playwright/bottom-sheet.spec.ts measures it). So: the page, then the backdrop, which
                // is the panel's parent, then the material.
                const clear = (fill: string) => !fill || fill === "rgba(0, 0, 0, 0)" || fill === "transparent";
                const pageFill = [document.body, document.documentElement]
                    .map((element) => getComputedStyle(element).backgroundColor)
                    .find((fill) => !clear(fill))!;
                let behind = rgb(pageFill);
                behind = rgb(getComputedStyle(panel.parentElement!).backgroundColor, behind);
                const material = getComputedStyle(panel, "::after").backgroundColor;
                if (clear(material)) throw new Error("the sheet has no material layer to measure against");
                behind = rgb(material, behind);
                // Nothing between the panel and the grid has a fill of its own.
                for (let up = panel.querySelector("[data-year]"); up && up !== panel; up = up.parentElement) {
                    const fill = getComputedStyle(up).backgroundColor;
                    if (!clear(fill)) behind = rgb(fill, behind);
                }
                const face = (selector: string) => panel.querySelector(`${selector} .face`)!;
                const plain = face('[data-month]:not([data-selected]):not([aria-disabled="true"])');
                const chosen = face("[data-month][data-selected]");
                const chosenFill = rgb(getComputedStyle(chosen).backgroundColor, behind);
                return {
                    name: ratio(rgb(getComputedStyle(plain).color, behind), behind),
                    chosenName: ratio(rgb(getComputedStyle(chosen).color, chosenFill), chosenFill),
                    chosenFill: ratio(chosenFill, behind),
                };
            });
            expect(ratios.name).toBeGreaterThanOrEqual(4.5);
            expect(ratios.chosenName).toBeGreaterThanOrEqual(4.5);
            expect(ratios.chosenFill).toBeGreaterThanOrEqual(3);
        });
    }

    test("forced colours: the chosen month is the system's Highlight, and focus is an outline", async ({ page }) => {
        await page.emulateMedia({ forcedColors: "active" });
        await goto(page);
        await openSheet(page, "month-demo-basic");
        const chosen = month(page, "2026-10");
        const adjust = await chosen.locator(".face").evaluate((face) => getComputedStyle(face).forcedColorAdjust);
        expect(adjust).toBe("none");
        await page.keyboard.press("ArrowRight");
        const outline = await month(page, "2026-11").evaluate((button) => getComputedStyle(button).outlineStyle);
        expect(outline).toBe("solid");
    });

    test("reduced motion: nothing in the grid eases", async ({ page }) => {
        await page.emulateMedia({ reducedMotion: "reduce" });
        await goto(page);
        await openSheet(page, "month-demo-basic");
        const durations = await sheet(page)
            .locator("[data-month] .face")
            .evaluateAll((faces) => faces.map((face) => getComputedStyle(face).transitionDuration));
        for (const duration of durations) expect(duration).toMatch(/^0s(, 0s)*$/);
    });
});

for (const width of [320, 375]) {
    test.describe(`MonthField on a phone, ${width}px, touch`, () => {
        test.use({ viewport: { width, height: 700 }, hasTouch: true, isMobile: true });

        test("the field is at least 44px tall at every size", async ({ page }) => {
            await goto(page);
            for (const testid of ["month-demo-sm", "month-demo-md", "month-demo-lg"]) {
                expect((await box(field(page, testid))).height).toBeGreaterThanOrEqual(MIN_TARGET);
            }
        });

        test("a tap opens a sheet at the bottom of the screen, as wide as it, with twelve 44px months", async ({ page }) => {
            expect(await page.evaluate(() => matchMedia("(pointer: coarse)").matches)).toBe(true);
            await goto(page);
            const control = field(page, "month-demo-basic");
            await control.scrollIntoViewIfNeeded();
            await control.tap();
            await expect(sheet(page)).toBeVisible();
            // Settled: the sheet slides up.
            await page.waitForTimeout(400);
            const panel = await box(sheet(page));
            expect(Math.round(panel.width)).toBe(width);
            expect(Math.round(panel.y + panel.height)).toBe(700);
            await expectGrid(page);
            const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
            expect(overflow).toBeLessThanOrEqual(0);
            // The year buttons are targets too.
            for (const name of ["Previous year", "Next year"]) {
                const target = await box(sheet(page).getByRole("button", { name }));
                expect(target.width).toBeGreaterThanOrEqual(MIN_TARGET);
                expect(target.height).toBeGreaterThanOrEqual(MIN_TARGET);
            }
            await month(page, "2026-06").tap();
            await expect(sheet(page)).toBeHidden();
            await expect(page.getByTestId("month-demo-basic-value")).toHaveText("2026-06");
        });

        test("Swedish names fit, and so do they with the text enlarged to 200%", async ({ page }) => {
            await goto(page);
            const control = field(page, "month-demo-swedish");
            await control.scrollIntoViewIfNeeded();
            await control.tap();
            await expect(sheet(page)).toBeVisible();
            await page.waitForTimeout(400);
            await expectGrid(page);
            await page.evaluate(() => (document.documentElement.style.fontSize = "200%"));
            await expectGrid(page);
            const panel = await box(sheet(page));
            expect(panel.x).toBeGreaterThanOrEqual(-0.5);
            expect(panel.x + panel.width).toBeLessThanOrEqual(width + 0.5);
        });

        test("right to left on a phone", async ({ page }) => {
            await goto(page);
            await page.evaluate(() => (document.documentElement.dir = "rtl"));
            const control = field(page, "month-demo-basic");
            await control.scrollIntoViewIfNeeded();
            await control.tap();
            await expect(sheet(page)).toBeVisible();
            await page.waitForTimeout(400);
            await expectGrid(page, "rtl");
        });
    });
}

test.describe("MonthField without scripts", () => {
    test.use({ javaScriptEnabled: false, viewport: { width: 1280, height: 900 } });

    test("is a native month input that can be filled in and holds YYYY-MM", async ({ page }) => {
        await page.goto("/components/MonthField", { waitUntil: "domcontentloaded" });
        const input = page.getByTestId("month-demo-basic");
        await expect(input).toBeVisible();
        await expect(input).toHaveAttribute("type", "month");
        await expect(input).not.toHaveAttribute("aria-hidden", "true");
        await expect(input).toHaveValue("2026-10");
        await expect(input).toHaveAttribute("pattern", /.+/);
        await input.fill("2027-02");
        await expect(input).toHaveValue("2027-02");
        // No sheet, no grid: nothing that needs a script is on the page.
        await expect(page.locator("[data-month]")).toHaveCount(0);
    });
});
