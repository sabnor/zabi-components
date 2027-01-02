import { expect, test, type Locator, type Page } from "@playwright/test";

import { gotoHydrated, holdScripts, waitForHydration } from "./helpers/hydration";

/**
 * NumberField in a real browser.
 *
 * jsdom has no caret behaviour worth trusting, no native validation bubble and
 * no form submission, and its `validity` can say a form is fine that Chromium
 * would refuse. What only a browser can show is here: that typing never
 * changes the text or moves the caret, that the right number is submitted on
 * Enter before the field is left, that `required` and a text that is not a
 * number stop a native submit, that a form reset puts the field back, that
 * what was typed before hydration survives it, and how the field lays out at
 * 320px, at 200% text, in a right-to-left page and in forced colours.
 *
 * The lab page is /chaos-lab/number-field. It changes values from outside the
 * field with buttons on the page, not with a hook on `window`.
 */

const LAB = "/chaos-lab/number-field";
const NBSP = " ";

const lab = (page: Page, name: string) => page.getByTestId(`lab-${name}`);
const input = (scope: Locator) => scope.locator("input[data-number-field]");
const output = (page: Page, id: string) => page.getByTestId(id);
const caret = (field: Locator) => field.evaluate((element: HTMLInputElement) => [element.selectionStart, element.selectionEnd]);
const overflow = (page: Page) => page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);


/**
 * A test that says a form was blocked has to show the browser stopped it: an `invalid` event on a control. A click
 * that never happened (a button pushed away by a message, see "the first press" below) also sends no `submit`, and
 * "no submit" alone would pass for it.
 */
const watchInvalid = (page: Page) =>
    page.evaluate(() => {
        const w = window as unknown as { __invalid?: number };
        w.__invalid = 0;
        document.addEventListener("invalid", () => (w.__invalid = (w.__invalid ?? 0) + 1), true);
    });
const sawInvalid = (page: Page) =>
    expect
        .poll(() => page.evaluate(() => (window as unknown as { __invalid?: number }).__invalid ?? 0), {
            message: "the browser stopped the submit: an `invalid` event was sent",
        })
        .toBeGreaterThan(0);

type Logged = { type: string; target: string; top: number | null; key?: string; repeat?: boolean };

/**
 * Logs, on the page, every event that matters to a press on a button: the pointer and mouse events, the click, focus
 * moving, and what the form says (`invalid`, `submit`, `reset`). Each entry says where the button is at that moment, so
 * a message that pushes it down between the press and the release shows. The log lives in this test's page only.
 */
async function startLog(page: Page, buttonId: string) {
    await page.evaluate((id) => {
        const log: Logged[] = [];
        const find = () => document.querySelector(`[data-testid="${id}"]`);
        const label = (node: EventTarget | null) => {
            const element = node as HTMLElement | null;
            return element?.closest?.("[data-testid]")?.getAttribute("data-testid") ?? element?.nodeName ?? "?";
        };
        for (const type of ["pointerdown", "pointerup", "pointercancel", "mousedown", "mouseup", "click", "focusin", "focusout", "invalid", "submit", "reset", "keydown"]) {
            window.addEventListener(type, (event) => log.push({ type, target: label(event.target), top: find()?.getBoundingClientRect().top ?? null, key: (event as KeyboardEvent).key, repeat: (event as KeyboardEvent).repeat }), true);
        }
        (window as unknown as { __press: Logged[] }).__press = log;
    }, buttonId);
    return { read: () => page.evaluate(() => (window as unknown as { __press: Logged[] }).__press) };
}

/**
 * Where to press: scrolls `target` into view (the focus stays where it is), then proves the whole box is inside the
 * window and that what is at the point is `target`, or inside it, or `via` (the control that takes a press for it:
 * the input takes one on its currency). A press outside the window lands on the page and proves nothing, and one on
 * another element tests another element; every pointer press in this spec goes through here.
 * `x` and `y` choose the point from the box; the middle by default.
 */
async function pointOf(
    page: Page,
    target: Locator,
    options: { via?: Locator; x?: (box: { x: number; width: number }) => number; y?: (box: { y: number; height: number }) => number } = {},
) {
    await target.evaluate((element) => element.scrollIntoView({ block: "center", inline: "nearest" }));
    const box = (await target.boundingBox())!;
    const view = page.viewportSize()!;
    expect(box.y, "the whole box is inside the window").toBeGreaterThanOrEqual(0);
    expect(box.y + box.height, "the whole box is inside the window").toBeLessThanOrEqual(view.height);
    expect(box.x).toBeGreaterThanOrEqual(0);
    expect(box.x + box.width).toBeLessThanOrEqual(view.width);
    const x = options.x ? options.x(box) : box.x + box.width / 2;
    const y = options.y ? options.y(box) : box.y + box.height / 2;
    const took = await (options.via ?? target).evaluate(
        (element, point) => {
            const found = document.elementFromPoint(point[0], point[1]);
            return { ok: !!found && (element === found || element.contains(found)), found: found?.outerHTML.slice(0, 80) ?? null };
        },
        [x, y],
    );
    expect(took.ok, `what is at ${Math.round(x)},${Math.round(y)} is ${took.found}`).toBe(true);
    return { x, y, box };
}

/** A real pointer press at the middle of the button as it is when the press starts: down, then up. */
async function press(page: Page, button: Locator, how: "mouse" | "touch") {
    const { x, y } = await pointOf(page, button);
    if (how === "touch") {
        await page.touchscreen.tap(x, y);
        return;
    }
    await page.mouse.move(x, y);
    await page.mouse.down();
    await page.mouse.up();
}

/** Opens the lab with its scripts held: the markup is there and nothing answers yet. */
async function openUnhydrated(page: Page) {
    const release = await holdScripts(page);
    await page.goto(LAB, { waitUntil: "commit" });
    await expect(page.locator("main h1")).toBeVisible();
    expect(await page.evaluate(() => document.documentElement.dataset.zabiHydrated)).toBeUndefined();
    return async () => {
        await release();
        await waitForHydration(page);
    };
}

test.describe("typing", () => {
    test("never changes the text or moves the caret, and the number follows", async ({ page }) => {
        await gotoHydrated(page, LAB);
        const field = input(lab(page, "form"));
        await field.click();
        // One key at a time, with the text and the caret read after each.
        let typed = "";
        for (const key of ["1", "2", "3", "4", ",", "5"]) {
            await page.keyboard.press(key);
            typed += key;
            await expect(field).toHaveValue(typed);
            expect(await caret(field)).toEqual([typed.length, typed.length]);
        }
        await expect(output(page, "form-value")).toHaveText("1234.5");
        // In the middle of it: nothing is regrouped around the caret, and the caret stays where it was.
        await page.keyboard.press("ArrowLeft");
        await page.keyboard.press("ArrowLeft");
        await page.keyboard.press("ArrowLeft");
        await page.keyboard.type("9");
        await expect(field).toHaveValue("12394,5");
        await expect(output(page, "form-value")).toHaveText("12394.5");
        // The binding has come back by now: the text is as typed and so is the caret.
        await expect(field).toHaveValue("12394,5");
        expect(await caret(field)).toEqual([4, 4]);
        await page.keyboard.type("0");
        await expect(field).toHaveValue("123904,5");
        expect(await caret(field)).toEqual([5, 5]);
    });

    test("a minus can be typed first, and the text is kept as a number is typed", async ({ page }) => {
        await gotoHydrated(page, LAB);
        const field = input(lab(page, "plain"));
        await field.fill("");
        await field.click();
        await page.keyboard.type("-12,");
        await expect(field).toHaveValue("-12,");
        await expect(output(page, "plain-value")).toHaveText("-12");
        await page.keyboard.type("5");
        await expect(output(page, "plain-value")).toHaveText("-12.5");
    });

    test("an empty field is null, never 0", async ({ page }) => {
        await gotoHydrated(page, LAB);
        const field = input(lab(page, "plain"));
        await field.fill("");
        await expect(output(page, "plain-value")).toHaveText("null");
        await field.fill("0");
        await expect(output(page, "plain-value")).toHaveText("0");
    });

    test("is formatted on blur, and not before", async ({ page }) => {
        await gotoHydrated(page, LAB);
        const field = input(lab(page, "plain"));
        await field.fill("");
        await field.click();
        await page.keyboard.type("1234,5");
        await expect(field).toHaveValue("1234,5");
        await page.keyboard.press("Tab");
        await expect(field).toHaveValue(`1${NBSP}234,50`);
        await expect(output(page, "plain-value")).toHaveText("1234.5");
    });

    test("focus leaves the grouping alone, so a tap puts the caret where it was tapped", async ({ page }) => {
        await gotoHydrated(page, LAB);
        const field = input(lab(page, "plain"));
        const text = `1${NBSP}234,50`;
        await expect(field).toHaveValue(text);
        const paddingRight = await field.evaluate((element) => parseFloat(getComputedStyle(element).paddingRight));
        // The text is aligned to the end, so a press at the left edge is before it, and one just short of the currency is after it.
        const left = await pointOf(page, field, { x: (box) => box.x + 4 });
        await page.mouse.click(left.x, left.y);
        await expect(field).toBeFocused();
        await expect(field).toHaveValue(text);
        expect(await caret(field)).toEqual([0, 0]);
        await field.evaluate((element: HTMLInputElement) => element.blur());
        const right = await pointOf(page, field, { x: (box) => box.x + box.width - paddingRight - 2 });
        await page.mouse.click(right.x, right.y);
        await expect(field).toBeFocused();
        await expect(field).toHaveValue(text);
        expect(await caret(field)).toEqual([text.length, text.length]);
        // Editing inside a grouped text works: the grouping is read, not required. The caret is set
        // by script, since End does not move it in a text input on every platform.
        await field.evaluate((element: HTMLInputElement) => element.setSelectionRange(element.value.length, element.value.length));
        expect(await caret(field)).toEqual([text.length, text.length]);
        await page.keyboard.press("Backspace");
        await expect(field).toHaveValue(`1${NBSP}234,5`);
        await expect(output(page, "plain-value")).toHaveText("1234.5");
    });

    test("pressing the currency focuses the field", async ({ page }) => {
        await gotoHydrated(page, LAB);
        const scope = lab(page, "plain");
        // A real press in the middle of the currency, with no force: the input is what is there, and takes it.
        const unit = await pointOf(page, scope.locator("[data-number-unit]"), { via: input(scope) });
        await page.mouse.click(unit.x, unit.y);
        await expect(input(scope)).toBeFocused();
    });
});

test.describe("a change from outside", () => {
    test("shows up in a focused field, and is not reported as the person's change", async ({ page }) => {
        await gotoHydrated(page, LAB);
        const field = input(lab(page, "plain"));
        await field.click();
        await page.keyboard.type("1");
        const before = Number(await output(page, "plain-changes").textContent());
        // A click() from script does not take the focus from the field.
        await page.evaluate(() => document.querySelector<HTMLElement>('[data-testid="plain-set-5"]')!.click());
        // With focus no zeros are added, so the next key goes where it would have; leaving the field writes it in full.
        await expect(field).toHaveValue("5");
        await expect(output(page, "plain-value")).toHaveText("5");
        await expect(field).toBeFocused();
        expect(Number(await output(page, "plain-changes").textContent())).toBe(before);
        await field.press("Tab");
        await expect(field).toHaveValue("5,00");
    });

    test("clears the text", async ({ page }) => {
        await gotoHydrated(page, LAB);
        const field = input(lab(page, "plain"));
        await page.getByTestId("plain-clear").click();
        await expect(field).toHaveValue("");
        await expect(output(page, "plain-value")).toHaveText("null");
    });
});

test.describe("paste", () => {
    /** Copies the text as a person does, from a field with the keyboard: that asks no permission in any browser. */
    async function copy(page: Page, text: string) {
        await page.evaluate((text) => {
            const from = document.createElement("textarea");
            from.value = text;
            document.body.append(from);
            from.select();
        }, text);
        await page.keyboard.press("ControlOrMeta+C");
        await page.evaluate(() => document.body.lastElementChild!.remove());
    }

    test("reads a pasted amount with a currency, no-break spaces and the Unicode minus", async ({ page }) => {
        await gotoHydrated(page, LAB);
        const field = input(lab(page, "plain"));
        await copy(page, `−${"1"}${NBSP}234,50 kr`);
        await field.click();
        await field.press("ControlOrMeta+A");
        await field.press("ControlOrMeta+V");
        await expect(output(page, "plain-value")).toHaveText("-1234.5");
        // As pasted, until the field is left.
        await expect(field).toHaveValue(`−${"1"}${NBSP}234,50 kr`);
        await page.keyboard.press("Tab");
        await expect(field).toHaveValue(`−${"1"}${NBSP}234,50`);
    });

    test("reads a narrow no-break space, and a code before the number", async ({ page }) => {
        await gotoHydrated(page, LAB);
        const field = input(lab(page, "plain"));
        await copy(page, "SEK 9 876,5");
        await field.click();
        await field.press("ControlOrMeta+A");
        await field.press("ControlOrMeta+V");
        await expect(output(page, "plain-value")).toHaveText("9876.5");
    });

    test("does not read another currency as this one", async ({ page }) => {
        await gotoHydrated(page, LAB);
        const field = input(lab(page, "plain"));
        await field.fill("100 USD");
        await expect(output(page, "plain-value")).toHaveText("null");
        await expect(output(page, "plain-issue")).toHaveText("notANumber");
    });
});

test.describe("text that is not a number", () => {
    test("is kept, flagged once the field is left, and says how to fix it", async ({ page }) => {
        await gotoHydrated(page, LAB);
        const scope = lab(page, "range");
        const field = input(scope);
        await field.fill("12,5");
        // The English field reads "12,5" as neither 125 nor 12.5.
        await expect(output(page, "range-value")).toHaveText("null");
        await expect(field).not.toHaveAttribute("aria-invalid", "true");
        await page.keyboard.press("Tab");
        await expect(field).toHaveValue("12,5");
        await expect(field).toHaveAttribute("aria-invalid", "true");
        await expect(scope.getByRole("alert")).toHaveText(/Enter a number, for example 1,234\.5\./);
        await expect(field).toHaveAccessibleDescription(/Enter a number/);
    });

    test("1.234 in Swedish is refused as unclear, never read as a different amount", async ({ page }) => {
        await gotoHydrated(page, LAB);
        const scope = lab(page, "swedish");
        const field = input(scope);
        await field.fill("1.234");
        await expect(output(page, "swedish-issue")).toHaveText("ambiguous");
        await expect(output(page, "swedish-value")).toHaveText("null");
        await page.keyboard.press("Tab");
        await expect(field).toHaveValue("1.234");
        await expect(scope.getByRole("alert")).toHaveText('"1.234" kan tolkas på två sätt. Skriv decimaltecknet som "," och utelämna tusentalsavgränsare, till exempel 1234,5.');
    });

    test("more decimals than allowed is an error, not a rounding", async ({ page }) => {
        await gotoHydrated(page, LAB);
        const scope = lab(page, "swedish");
        const field = input(scope);
        await field.fill("1,239");
        await page.keyboard.press("Tab");
        await expect(field).toHaveValue("1,239");
        await expect(scope.getByRole("alert")).toHaveText("Använd högst 2 decimaler.");
        await expect(output(page, "swedish-value")).toHaveText("null");
    });

    test("out of range stays in the field and stays the value, with an error", async ({ page }) => {
        await gotoHydrated(page, LAB);
        const scope = lab(page, "range");
        const field = input(scope);
        await field.fill("150");
        await page.keyboard.press("Tab");
        await expect(field).toHaveValue("150.00");
        await expect(output(page, "range-value")).toHaveText("150");
        await expect(scope.getByRole("alert")).toHaveText("Enter 100 or less.");
        await expect(output(page, "range-issue")).toHaveText("aboveMax");
        // Fixed, the error goes.
        await field.fill("50");
        await expect(output(page, "range-issue")).toHaveText("none");
        await expect(scope.getByRole("alert")).toHaveCount(0);
    });

    test("every message is in Swedish under a provider", async ({ page }) => {
        await gotoHydrated(page, LAB);
        const scope = lab(page, "swedish");
        const field = input(scope);
        const said = async (text: string) => {
            await field.fill(text);
            await page.keyboard.press("Tab");
            return (await scope.getByRole("alert").textContent())?.trim();
        };
        expect(await said("abc")).toBe(`Skriv ett tal, till exempel 1${NBSP}234,5.`);
        expect(await said("-1")).toBe("Skriv 0 eller mer.");
        expect(await said("1001")).toBe(`Skriv 1${NBSP}000 eller mindre.`);
        expect(await said("1234567890123456")).toBe("Använd högst 15 siffror totalt, decimaler inräknade. Skriv beloppet igen.");
    });
});

test.describe("in a form", () => {
    test("submits a plain number on Enter, before the field is left", async ({ page }) => {
        await gotoHydrated(page, LAB);
        const field = input(lab(page, "form"));
        await field.click();
        await page.keyboard.type("1234,5");
        await expect(field).toHaveValue("1234,5");
        await page.keyboard.press("Enter");
        await expect(output(page, "form-submits")).toHaveText("1");
        await expect(output(page, "form-sent")).toHaveText(JSON.stringify({ price: "1234.5", note: "" }));
    });

    test("submits the number whatever the text says, and never the local text", async ({ page }) => {
        await gotoHydrated(page, LAB);
        const field = input(lab(page, "form"));
        await field.fill(`1${NBSP}234,50 kr`);
        await page.getByTestId("form-submit").click();
        await expect(output(page, "form-sent")).toHaveText(JSON.stringify({ price: "1234.5", note: "" }));
        // The visible input has no name: only the hidden one is in the form data.
        await expect(field).not.toHaveAttribute("name", /./);
        await expect(lab(page, "form").locator('input[type="hidden"][name="price"]')).toHaveJSProperty("value", "1234.5");
    });

    test("required: an empty field stops the submit, and the browser focuses it", async ({ page }) => {
        await gotoHydrated(page, LAB);
        await watchInvalid(page);
        const field = input(lab(page, "form"));
        expect(await field.evaluate((element: HTMLInputElement) => element.validity.valueMissing)).toBe(true);
        await page.getByTestId("form-submit").click();
        await sawInvalid(page);
        await expect(output(page, "form-submits")).toHaveText("0");
        await expect(field).toBeFocused();
        await expect(field).toHaveAttribute("aria-invalid", "true");
        // Filled in, it is valid again.
        await field.fill("5");
        await expect(field).not.toHaveAttribute("aria-invalid", "true");
    });

    test("a text that is not a number stops the submit, with a message to read", async ({ page }) => {
        await gotoHydrated(page, LAB);
        await watchInvalid(page);
        const field = input(lab(page, "form"));
        await field.fill("12abc");
        const message = await field.evaluate((element: HTMLInputElement) => ({
            valid: element.validity.valid,
            customError: element.validity.customError,
            text: element.validationMessage,
        }));
        expect(message.valid).toBe(false);
        expect(message.customError).toBe(true);
        expect(message.text).toMatch(/Enter a number/);
        await field.press("Enter");
        await sawInvalid(page);
        await expect(output(page, "form-submits")).toHaveText("0");
        await expect(field).toHaveAttribute("aria-invalid", "true");
        await expect(lab(page, "form").getByRole("alert")).toContainText("Enter a number");
        // Put right, it submits.
        await field.fill("12");
        await field.press("Enter");
        await expect(output(page, "form-submits")).toHaveText("1");
        await expect(output(page, "form-sent")).toHaveText(JSON.stringify({ price: "12", note: "" }));
    });

    test("a minimum stops the submit as well", async ({ page }) => {
        await gotoHydrated(page, LAB);
        await watchInvalid(page);
        const field = input(lab(page, "form"));
        await field.fill("-5");
        await expect(output(page, "form-value")).toHaveText("-5");
        await field.press("Enter");
        await sawInvalid(page);
        await expect(output(page, "form-submits")).toHaveText("0");
        await expect(output(page, "form-issue")).toHaveText("belowMin");
    });

    test("a reset puts the field back to where it started, text and value", async ({ page }) => {
        await gotoHydrated(page, LAB);
        const field = input(lab(page, "form"));
        await field.fill("99,5");
        await page.keyboard.press("Tab");
        await expect(field).toHaveValue(`99,50`);
        await expect(output(page, "form-value")).toHaveText("99.5");
        await page.getByTestId("form-reset").click();
        await expect(field).toHaveValue("");
        await expect(output(page, "form-value")).toHaveText("null");
        await expect(lab(page, "form").locator('input[type="hidden"][name="price"]')).toHaveJSProperty("value", "");
        await expect(field).not.toHaveAttribute("aria-invalid", "true");
    });

    test("is named by its label and described by the currency's name", async ({ page }) => {
        await gotoHydrated(page, LAB);
        const field = input(lab(page, "form"));
        await expect(field).toHaveAccessibleName("Pris");
        await expect(field).toHaveAccessibleDescription(/svensk krona/);
    });
});

test.describe("a change of options", () => {
    const hiddenIn = (page: Page) => page.getByTestId("lab-options").locator('input[type="hidden"][name="amount"]');

    test("rewrites a number from its value: the text, the value and the submitted amount stay one amount", async ({ page }) => {
        await gotoHydrated(page, LAB);
        const scope = lab(page, "options");
        const field = input(scope);
        await field.fill("1234567,5");
        await expect(output(page, "options-value")).toHaveText("1234567.5");
        const changes = await output(page, "options-changes").textContent();
        const rows: [string, string | null][] = [
            // A currency: written whole, with the currency's two decimals. Where the group character is the browser's own choice (an apostrophe or U+2019, a thin space), the browser says it.
            ["en", "1,234,567.50"],
            ["de", "1.234.567,50"],
            ["de-CH", null],
            ["fr", null],
            ["sv", `1${NBSP}234${NBSP}567,50`],
        ];
        for (const [tag, literal] of rows) {
            const text =
                literal ??
                (await page.evaluate(
                    (locale) =>
                        new Intl.NumberFormat(locale, { numberingSystem: "latn", minimumFractionDigits: 2, maximumFractionDigits: 3 })
                            .format(1234567.5)
                            .replace(/[\u200e\u200f\u061c]/g, ""),
                    tag,
                ));
            await page.getByTestId(`options-locale-${tag}`).click();
            await expect(field, tag).toHaveValue(text);
            await expect(output(page, "options-value"), tag).toHaveText("1234567.5");
            await expect(hiddenIn(page), tag).toHaveJSProperty("value", "1234567.5");
            await expect(output(page, "options-changes"), tag).toHaveText(changes!);
            expect(await field.evaluate((element: HTMLInputElement) => element.validity.valid), tag).toBe(true);
        }
    });

    test("a field with focus is rewritten too, and typing goes on", async ({ page }) => {
        await gotoHydrated(page, LAB);
        const scope = lab(page, "options");
        const field = input(scope);
        await field.fill("");
        await field.click();
        await page.keyboard.type("1234,5");
        await page.evaluate(() => document.querySelector<HTMLElement>('[data-testid="options-locale-en"]')!.click());
        await expect(field).toBeFocused();
        // With focus: plain digits and the decimal separator, no zeros added and no grouping, so the next key goes where it would have.
        await expect(field).toHaveValue("1234.5");
        await expect(output(page, "options-value")).toHaveText("1234.5");
        expect(await field.evaluate((element: HTMLInputElement) => element.selectionStart)).toBe(6);
        await page.keyboard.type("6");
        await expect(output(page, "options-value")).toHaveText("1234.56");
        await expect(hiddenIn(page)).toHaveJSProperty("value", "1234.56");
    });

    test("a caret in the middle stays at the same digit, and a decimal separator typed last stays", async ({ page }) => {
        await gotoHydrated(page, LAB);
        const scope = lab(page, "options");
        const field = input(scope);
        await field.fill("");
        await field.click();
        await page.keyboard.type("1234,5");
        await field.evaluate((element: HTMLInputElement) => element.setSelectionRange(2, 2));
        await page.evaluate(() => document.querySelector<HTMLElement>('[data-testid="options-locale-en"]')!.click());
        await expect(field).toHaveValue("1234.5");
        expect(await field.evaluate((element: HTMLInputElement) => element.selectionStart)).toBe(2);
        await page.keyboard.type("9");
        await expect(output(page, "options-value")).toHaveText("12934.5");
        await field.fill("");
        await page.keyboard.type("1234,");
        await page.evaluate(() => document.querySelector<HTMLElement>('[data-testid="options-locale-de"]')!.click());
        await expect(field).toHaveValue("1234,");
        await page.keyboard.type("5");
        await expect(output(page, "options-value")).toHaveText("1234.5");
    });

    test("1.234 in one locale is never shown as another amount in the other: text, value and submitted number stay one amount", async ({ page }) => {
        await gotoHydrated(page, LAB);
        const scope = lab(page, "plain-form");
        const field = input(scope);
        const hidden = scope.locator('input[type="hidden"][name="amount"]');
        // The setup is right on the old locale first: "1,234" in German is 1.234.
        await expect(field).toHaveValue("1,234");
        await expect(output(page, "plainForm-value")).toHaveText("1.234");
        await expect(hidden).toHaveJSProperty("value", "1.234");
        await page.getByTestId("plainform-locale-en").click();
        await expect(field).toHaveValue("1.234");
        await expect(output(page, "plainForm-value")).toHaveText("1.234");
        await expect(hidden).toHaveJSProperty("value", "1.234");
        // Read in English, what is shown is the value and the submitted amount.
        const shown = Number((await field.inputValue()).replace(/,/g, ""));
        expect(shown).toBe(1.234);
        expect(Number(await hidden.evaluate((element: HTMLInputElement) => element.value))).toBe(shown);
        expect(await field.evaluate((element: HTMLInputElement) => element.validity.valid)).toBe(true);
        // Focused, edited, left: the same amount, and the text is read again.
        await field.focus();
        await field.press("Tab");
        await expect(output(page, "plainForm-value")).toHaveText("1.234");
        await expect(field).toHaveValue("1.234");
        await page.getByTestId("plainform-submit").click();
        await expect(output(page, "plainform-sent")).toHaveText(JSON.stringify({ amount: "1.234" }));
    });

    test("0,500 in English is unclear: not 500, kept as typed, and it stops the submit", async ({ page }) => {
        await gotoHydrated(page, LAB);
        await watchInvalid(page);
        const scope = lab(page, "plain-form");
        const field = input(scope);
        await page.getByTestId("plainform-locale-en").click();
        await field.fill("0,500");
        await expect(output(page, "plainForm-issue")).toHaveText("ambiguous");
        await expect(output(page, "plainForm-value")).toHaveText("null");
        await expect(scope.locator('input[type="hidden"][name="amount"]')).toHaveJSProperty("value", "");
        await page.getByTestId("plainform-submit").click();
        await sawInvalid(page);
        await expect(output(page, "plainform-submits")).toHaveText("0");
        await expect(field).toBeFocused();
        await expect(field).toHaveValue("0,500");
        await expect(scope.getByRole("alert")).toContainText('can be read two ways');
    });

    test("1.234 that was unclear stays as typed and stays invalid, and stops the submit", async ({ page }) => {
        await gotoHydrated(page, LAB);
        await watchInvalid(page);
        const scope = lab(page, "options");
        const field = input(scope);
        await field.fill("1.234");
        await expect(output(page, "options-issue")).toHaveText("ambiguous");
        await page.getByTestId("options-locale-en").click();
        await expect(field).toHaveValue("1.234");
        await expect(output(page, "options-value")).toHaveText("null");
        await expect(hiddenIn(page)).toHaveJSProperty("value", "");
        await expect(output(page, "options-issue")).toHaveText("notANumber");
        await page.getByTestId("options-submit").click();
        await sawInvalid(page);
        await expect(output(page, "options-sent")).toHaveText("");
        await expect(field).toBeFocused();
        // Typed again, it is read in the options there are now.
        await field.fill("1.234");
        await expect(output(page, "options-value")).toHaveText("1.234");
        await expect(hiddenIn(page)).toHaveJSProperty("value", "1.234");
    });

    test("a currency with fewer decimals shows the amount whole, flags it, and submits nothing different", async ({ page }) => {
        await gotoHydrated(page, LAB);
        await watchInvalid(page);
        const scope = lab(page, "options");
        const field = input(scope);
        await field.fill("1234,5");
        await page.getByTestId("options-currency-jpy").click();
        await expect(field).toHaveValue(`1${NBSP}234,5`);
        await expect(output(page, "options-value")).toHaveText("1234.5");
        await expect(output(page, "options-issue")).toHaveText("tooManyDecimals");
        await expect(hiddenIn(page)).toHaveJSProperty("value", "1234.5");
        await page.getByTestId("options-submit").click();
        await sawInvalid(page);
        await expect(output(page, "options-sent")).toHaveText("");
    });
});

test.describe("a real reset button", () => {
    test("resets a field that is joined to a form outside it by `form`", async ({ page }) => {
        await gotoHydrated(page, LAB);
        const field = input(lab(page, "external"));
        await field.fill("99");
        await expect(output(page, "external-value")).toHaveText("99");
        await page.getByTestId("external-reset").click();
        await expect(output(page, "external-value")).toHaveText("5");
        await expect(field).toHaveValue("5");
    });

    // Svelte empties a bound input in the capture phase, before the form can cancel the reset: the field must not be left empty.
    const cancelled = async (page: Page, text: string) => {
        await gotoHydrated(page, LAB);
        const scope = lab(page, "cancelled");
        const field = input(scope);
        await field.fill(text);
        await page.getByTestId("cancelled-reset").click();
        // The reset would have run by now: it is a task after the event.
        await page.evaluate(() => new Promise((resolve) => setTimeout(resolve, 100)));
        return { field, hidden: scope.locator('input[type="hidden"][name="cancelled"]') };
    };

    test("a reset that is cancelled changes nothing: a number", async ({ page }) => {
        const { field, hidden } = await cancelled(page, "99");
        await expect(output(page, "cancelled-value")).toHaveText("99");
        await expect(field).toHaveValue("99");
        await expect(hidden).toHaveJSProperty("value", "99");
        expect(await field.evaluate((element: HTMLInputElement) => element.validity.valid)).toBe(true);
    });

    test("a reset that is cancelled changes nothing: text that is not a number", async ({ page }) => {
        const { field, hidden } = await cancelled(page, "12abc");
        await expect(field).toHaveValue("12abc");
        await expect(output(page, "cancelled-value")).toHaveText("null");
        await expect(output(page, "cancelled-issue")).toHaveText("notANumber");
        await expect(hidden).toHaveJSProperty("value", "");
        expect(await field.evaluate((element: HTMLInputElement) => element.validity.customError)).toBe(true);
    });

    test("a reset that is cancelled changes nothing: an empty field", async ({ page }) => {
        const { field, hidden } = await cancelled(page, "");
        await expect(field).toHaveValue("");
        await expect(output(page, "cancelled-value")).toHaveText("null");
        await expect(hidden).toHaveJSProperty("value", "");
    });
});

test.describe("when a message is shown", () => {
    test("only on leaving the field or a stopped submit, and not for typing after that", async ({ page }) => {
        await gotoHydrated(page, LAB);
        const scope = lab(page, "range");
        const field = input(scope);
        await field.fill("150");
        await expect(scope.getByRole("alert")).toHaveCount(0);
        await page.keyboard.press("Tab");
        await expect(scope.getByRole("alert")).toHaveText("Enter 100 or less.");
        await field.fill("50");
        await expect(scope.getByRole("alert")).toHaveCount(0);
        await field.focus();
        await field.press("ControlOrMeta+A");
        await page.keyboard.type("150");
        await expect(output(page, "range-issue")).toHaveText("aboveMax");
        await expect(scope.getByRole("alert")).toHaveCount(0);
    });

    test("Enter with invalid text before the field was left says why", async ({ page }) => {
        await gotoHydrated(page, LAB);
        const scope = lab(page, "form");
        const field = input(scope);
        await watchInvalid(page);
        await field.fill("12abc");
        await expect(scope.getByRole("alert")).toHaveCount(0);
        await field.press("Enter");
        await sawInvalid(page);
        await expect(output(page, "form-submits")).toHaveText("0");
        await expect(scope.getByRole("alert")).toContainText("Enter a number");
    });

    test("a required field left empty says so after a stopped submit", async ({ page }) => {
        await gotoHydrated(page, LAB);
        const scope = lab(page, "form");
        await watchInvalid(page);
        await page.getByTestId("form-submit").click();
        await sawInvalid(page);
        await expect(scope.getByRole("alert")).toHaveText("Enter a number.");
        await input(scope).fill("5");
        await expect(scope.getByRole("alert")).toHaveCount(0);
        await page.getByTestId("form-submit").click();
        await expect(output(page, "form-submits")).toHaveText("1");
    });
});

// A press on a button below the field takes focus from it on mousedown. A message that appears then pushes the button
// down before the mouse button is up, and the click goes to an ancestor of the two, or nowhere: the first press on
// Send, Reset or a locale button did nothing. Measured in Chromium on the version before the fix, with the button
// scrolled into view first (Reset: its top moves 482 to 510 with a mouse and 490 to 518 with a touch, and the click
// goes to the form):
//   mouse  pointerdown, mousedown, focusout, [message: the button moves], pointerup, mouseup, click on an ancestor
//   touch  pointerdown, pointerup, mousedown, focusout, [message: the button moves], mouseup, click on an ancestor
// Every press below goes through `pointOf`, which proves the press is inside the window and on the right element: an
// earlier version of these tests pressed below the window, on the page, and "failed" on the old and the new code alike.
// Confirmed in Chromium: on the version before the fix the six tests of Send, Reset and the locale button (mouse and
// touch) fail, with the button moved 28px or 68px under the pointer, so they are proof of the bug and of the fix; the
// "0,500" test fails there (no `invalid` event: the click was lost) and so does "1.234 that was unclear" (the locale
// click was lost). All of them pass after. The press on something that is not a button, and an old press not delaying a
// later keyboard blur, pass either way and only guard the future.
for (const how of ["mouse", "touch"] as const) {
    test.describe(`the first press on a button below the field, with a ${how}`, () => {
        test.use({ hasTouch: how === "touch" });

        /** The events of the press, each with where the button was; the click must be on the right button. */
        async function pressed(page: Page, scope: Locator, text: string, buttonId: string) {
            const field = input(scope);
            await field.fill(text);
            // The field has focus and no message is showing: the press is what takes focus away.
            await expect(field).toBeFocused();
            await expect(scope.getByRole("alert")).toHaveCount(0);
            const log = await startLog(page, buttonId);
            await press(page, page.getByTestId(buttonId), how);
            const entries = await log.read();
            const first = (type: string) => entries.find((entry) => entry.type === type);
            return { entries, first };
        }

        test("Send: the click is on Send, the button does not move under the pointer, the browser stops the submit, and the message follows", async ({ page }) => {
            await gotoHydrated(page, LAB);
            await watchInvalid(page);
            const scope = lab(page, "plain-form");
            const field = input(scope);
            const { entries, first } = await pressed(page, scope, "12abc", "plainform-submit");
            // The press was a press on Send, start to end.
            expect(first("click")?.target, JSON.stringify(entries)).toBe("plainform-submit");
            expect(first("mousedown")?.target).toBe("plainform-submit");
            expect(first("mouseup")?.target, JSON.stringify(entries)).toBe("plainform-submit");
            expect(first("mouseup")?.top, JSON.stringify(entries)).toBe(first("mousedown")?.top);
            // The field lost focus, and the browser stopped the submit.
            expect(entries.map((entry) => entry.type)).toContain("focusout");
            await sawInvalid(page);
            expect(entries.map((entry) => entry.type)).not.toContain("submit");
            await expect(field).toBeFocused();
            await expect(output(page, "plainform-submits")).toHaveText("0");
            // And the message is there, announced, after the press.
            const alert = scope.getByRole("alert");
            await expect(alert).toContainText("Enter a number");
            await expect(alert).toHaveAttribute("aria-live", "assertive");
            await expect(field).toHaveAccessibleDescription(/Enter a number/);
        });

        test("Reset: the click is on Reset and the form is reset", async ({ page }) => {
            await gotoHydrated(page, LAB);
            const scope = lab(page, "form");
            const field = input(scope);
            const { entries, first } = await pressed(page, scope, "12abc", "form-reset");
            expect(first("click")?.target, JSON.stringify(entries)).toBe("form-reset");
            expect(first("mouseup")?.top, JSON.stringify(entries)).toBe(first("mousedown")?.top);
            expect(entries.map((entry) => entry.type)).toContain("reset");
            await expect(field).toHaveValue("");
            await expect(output(page, "form-value")).toHaveText("null");
            await expect(scope.getByRole("alert")).toHaveCount(0);
        });

        test("a locale button: the click is on it and the locale changes", async ({ page }) => {
            await gotoHydrated(page, LAB);
            const scope = lab(page, "options");
            const field = input(scope);
            const { entries, first } = await pressed(page, scope, "1.234", "options-locale-en");
            expect(first("click")?.target, JSON.stringify(entries)).toBe("options-locale-en");
            expect(first("mouseup")?.top, JSON.stringify(entries)).toBe(first("mousedown")?.top);
            // The locale changed: the text that was unclear is out of date and stays invalid, not the unclear it was.
            await expect(output(page, "options-issue")).toHaveText("notANumber");
            await expect(field).toHaveValue("1.234");
        });

        test("the message still appears after a press on something that is not a button", async ({ page }) => {
            await gotoHydrated(page, LAB);
            const scope = lab(page, "plain-form");
            const field = input(scope);
            await field.fill("12abc");
            await expect(field).toBeFocused();
            // The heading scrolled into view: a press on the page, not on a control.
            const heading = await pointOf(page, page.getByRole("heading", { name: "NumberField lab" }), { x: (box) => box.x + 4 });
            if (how === "touch") await page.touchscreen.tap(heading.x, heading.y);
            else await page.mouse.click(heading.x, heading.y);
            await expect(scope.getByRole("alert")).toContainText("Enter a number");
        });
    });
}

test.describe("a key held during a mouse press", () => {
    // A held modifier repeats its keydown. A helper that a repeating Shift ended the press for would let the message in
    // before the click, and the click would be lost. For that to show, a repeated keydown has to come AFTER pointerdown,
    // mousedown and the field's focusout and BEFORE the release, with time for a task, the message and a repaint in
    // between: the log is checked for that order, so the test cannot pass for a repeat that came at another time.
    // Playwright sends `repeat: true` for a key that is already down. Send is the lab's plain submit button: a
    // Shift-click on it behaves as a click (it only opens a window on a link). Confirmed in Chromium: with a helper that
    // a repeated keydown ended the press for, this test failed 3 times out of 3 (Send moved from 338 to 366 and the
    // click landed on the form); with the helper that ignores a repeated key and a modifier alone it passes.
    test("a Shift that is held and repeating, in the middle of the press, does not end it: the click is on Send and the button did not move", async ({ page }) => {
        await gotoHydrated(page, LAB);
        await watchInvalid(page);
        const scope = lab(page, "plain-form");
        const field = input(scope);
        await field.fill("12abc");
        await expect(field).toBeFocused();
        await expect(scope.getByRole("alert")).toHaveCount(0);
        const log = await startLog(page, "plainform-submit");
        const { x, y } = await pointOf(page, page.getByTestId("plainform-submit"));
        await page.keyboard.down("Shift");
        await page.mouse.move(x, y);
        await page.mouse.down();
        // The press has begun and the field has lost focus: now the repeat, and time for what it would cause.
        await page.keyboard.down("Shift");
        await page.evaluate(() => new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(() => setTimeout(resolve, 50)))));
        await page.mouse.up();
        await page.keyboard.up("Shift");
        const entries = await log.read();
        const at = (type: string, match: (entry: Logged) => boolean = () => true) => entries.findIndex((entry) => entry.type === type && match(entry));
        const order = {
            pointerdown: at("pointerdown"),
            mousedown: at("mousedown"),
            focusout: at("focusout"),
            repeat: at("keydown", (entry) => entry.key === "Shift" && entry.repeat === true),
            pointerup: at("pointerup"),
            mouseup: at("mouseup"),
            click: at("click"),
        };
        const sequence = Object.values(order);
        expect(sequence.every((index) => index >= 0), JSON.stringify(entries)).toBe(true);
        expect(sequence, JSON.stringify(entries)).toEqual([...sequence].sort((a, b) => a - b));
        const first = (type: string) => entries.find((entry) => entry.type === type);
        expect(first("click")?.target, JSON.stringify(entries)).toBe("plainform-submit");
        expect(first("mouseup")?.top, JSON.stringify(entries)).toBe(first("mousedown")?.top);
        await sawInvalid(page);
        await expect(scope.getByRole("alert")).toContainText("Enter a number");
    });
});

test.describe("a keyboard user sees no change", () => {
    test("Tab shows the message at once, and Enter on Send is stopped by the browser", async ({ page }) => {
        await gotoHydrated(page, LAB);
        await watchInvalid(page);
        const scope = lab(page, "plain-form");
        const field = input(scope);
        await field.fill("12abc");
        await field.press("Tab");
        // No pointer is down: nothing waits.
        await expect(scope.getByRole("alert")).toBeVisible({ timeout: 1000 });
        await page.getByTestId("plainform-submit").focus();
        await page.keyboard.press("Enter");
        await sawInvalid(page);
        await expect(output(page, "plainform-submits")).toHaveText("0");
        await expect(field).toBeFocused();
    });

    test("an old pointer press does not delay a later keyboard blur", async ({ page }) => {
        await gotoHydrated(page, LAB);
        const scope = lab(page, "plain-form");
        const field = input(scope);
        // A press that ended long ago, with its click: nothing is pending. At the top of the page, where nothing is.
        const hit = await page.evaluate(() => document.elementFromPoint(5, 5)?.nodeName);
        expect(["INPUT", "BUTTON", "A"]).not.toContain(hit);
        await page.mouse.click(5, 5);
        await field.fill("12abc");
        await field.press("Tab");
        await expect(scope.getByRole("alert")).toBeVisible({ timeout: 1000 });
    });
});

test.describe("hydration", () => {
    test("the server's text is the browser's: nothing changes when the page becomes interactive", async ({ page }) => {
        const hydrate = await openUnhydrated(page);
        const field = input(lab(page, "plain"));
        const before = await field.inputValue();
        expect(before).toBe(`1${NBSP}234,50`);
        await hydrate();
        await expect(field).toHaveValue(before);
        await expect(output(page, "plain-changes")).toHaveText("0");
        await expect(output(page, "plain-value")).toHaveText("1234.5");
    });

    test("nothing is submitted before the page runs: no hidden input, and no name on the text", async ({ page }) => {
        const hydrate = await openUnhydrated(page);
        const scope = lab(page, "form");
        await expect(scope.locator('input[type="hidden"]')).toHaveCount(0);
        await expect(input(scope)).not.toHaveAttribute("name", /./);
        await hydrate();
        await expect(scope.locator('input[type="hidden"][name="price"]')).toHaveCount(1);
    });

    test("what was typed before hydration is kept, is the value, and is reported once", async ({ page }) => {
        const hydrate = await openUnhydrated(page);
        const field = input(lab(page, "plain"));
        await field.fill("42,5");
        await expect(field).toHaveValue("42,5");
        await hydrate();

        await expect(field).toHaveValue("42,5");
        await expect(output(page, "plain-value")).toHaveText("42.5");
        await expect(output(page, "plain-changes")).toHaveText("1");
        // And it goes on working: left, it is written the way the locale writes it.
        await field.click();
        await page.keyboard.press("Tab");
        await expect(field).toHaveValue("42,50");
        // No name, no hidden input: this field is not in a form.
        await expect(lab(page, "plain").locator('input[type="hidden"]')).toHaveCount(0);
    });

    test("a text that was not a number before hydration is kept and flagged", async ({ page }) => {
        const hydrate = await openUnhydrated(page);
        const scope = lab(page, "swedish");
        const field = input(scope);
        await field.fill("1.234");
        await hydrate();
        await expect(field).toHaveValue("1.234");
        await expect(output(page, "swedish-issue")).toHaveText("ambiguous");
        await expect(output(page, "swedish-value")).toHaveText("null");
    });

    test("a number typed before hydration is what the form submits", async ({ page }) => {
        const hydrate = await openUnhydrated(page);
        const field = input(lab(page, "form"));
        await field.fill("77,25");
        await hydrate();
        await expect(output(page, "form-value")).toHaveText("77.25");
        await field.press("Enter");
        await expect(output(page, "form-sent")).toHaveText(JSON.stringify({ price: "77.25", note: "" }));
    });
});

test.describe("layout", () => {
    test("at 320px nothing overflows and the currency does not sit on the number", async ({ page }) => {
        await page.setViewportSize({ width: 320, height: 700 });
        await gotoHydrated(page, LAB);
        expect(await overflow(page)).toBeLessThanOrEqual(0);
        for (const name of ["plain", "form", "range", "unit", "swedish", "narrow"]) {
            const scope = lab(page, name);
            const field = input(scope);
            const box = await field.boundingBox();
            expect(box, name).not.toBeNull();
            expect(box!.x, name).toBeGreaterThanOrEqual(0);
            expect(box!.x + box!.width, name).toBeLessThanOrEqual(320);
            expect(box!.height, name).toBeGreaterThanOrEqual(40);
        }
        // The text stops short of the currency: the padding is as wide as it.
        const scope = lab(page, "narrow");
        const unit = await scope.locator("[data-number-unit]").boundingBox();
        const field = await input(scope).boundingBox();
        const padding = await input(scope).evaluate((element) => parseFloat(getComputedStyle(element).paddingRight));
        expect(unit!.x + unit!.width).toBeLessThanOrEqual(field!.x + field!.width);
        expect(padding).toBeGreaterThanOrEqual(unit!.width);
        // The long label wraps; the field is not wider for it.
        await expect(input(scope)).toHaveValue(`${"−"}1${NBSP}234${NBSP}567,89`);
    });

    test("at 200% text it wraps and does not overflow", async ({ page }) => {
        await page.setViewportSize({ width: 320, height: 700 });
        await gotoHydrated(page, LAB);
        await page.addStyleTag({ content: "html { font-size: 200% !important; }" });
        // The page is laid out again by the resize it observes, a frame after the text has grown.
        await expect.poll(() => overflow(page)).toBeLessThanOrEqual(0);
        const scope = lab(page, "plain");
        const field = input(scope);
        const box = await field.boundingBox();
        expect(box!.x + box!.width).toBeLessThanOrEqual(320);
        const unit = await scope.locator("[data-number-unit]").boundingBox();
        const padding = await field.evaluate((element) => parseFloat(getComputedStyle(element).paddingRight));
        expect(padding).toBeGreaterThanOrEqual(unit!.width);
    });

    test("the number is aligned to the end, next to the currency, in tabular figures", async ({ page }) => {
        await gotoHydrated(page, LAB);
        const scope = lab(page, "plain");
        const field = input(scope);
        const style = await field.evaluate((element) => {
            const computed = getComputedStyle(element);
            return { align: computed.textAlign, direction: computed.direction, bidi: computed.unicodeBidi, numeric: computed.fontVariantNumeric };
        });
        expect(style.align).toBe("end");
        expect(style.direction).toBe("ltr");
        expect(style.bidi).toBe("plaintext");
        expect(style.numeric).toContain("tabular-nums");
        const fieldBox = await field.boundingBox();
        const unitBox = await scope.locator("[data-number-unit]").boundingBox();
        expect(unitBox!.x - fieldBox!.x).toBeGreaterThan(fieldBox!.width / 2);
    });

    test("in a right-to-left page the currency is at the end (the left), the padding on the same side, and a minus stays in front", async ({ page }) => {
        await gotoHydrated(page, LAB);
        const scope = lab(page, "rtl");
        const field = input(scope);
        await field.click();
        await page.keyboard.type("-5");
        await expect(field).toHaveValue("-5");
        await expect(output(page, "rtl-value")).toHaveText("-5");
        expect(await field.evaluate((element) => getComputedStyle(element).direction)).toBe("rtl");
        const fieldBox = await field.boundingBox();
        const unitBox = await scope.locator("[data-number-unit]").boundingBox();
        expect(unitBox!.x - fieldBox!.x).toBeLessThan(fieldBox!.width / 2);
        // The room kept for the currency is on its side of the field.
        const padding = await field.evaluate((element) => {
            const computed = getComputedStyle(element);
            return { left: parseFloat(computed.paddingLeft), right: parseFloat(computed.paddingRight) };
        });
        expect(padding.left).toBeGreaterThanOrEqual(unitBox!.width);
        expect(padding.left).toBeGreaterThan(padding.right);
        // The characters are laid out as a paragraph of their own, left to right: the minus stays in front.
        expect(await field.evaluate((element) => getComputedStyle(element).unicodeBidi)).toBe("plaintext");
    });
});

test.describe("forced colours", () => {
    test.use({ forcedColors: "active" });

    test("the field keeps its edge and its text is readable", async ({ page }) => {
        await gotoHydrated(page, LAB);
        expect(await page.evaluate(() => matchMedia("(forced-colors: active)").matches)).toBe(true);
        const scope = lab(page, "plain");
        const field = input(scope);
        const style = await field.evaluate((element) => {
            const computed = getComputedStyle(element);
            return { border: computed.borderTopWidth, color: computed.color, background: computed.backgroundColor };
        });
        expect(parseFloat(style.border)).toBeGreaterThan(0);
        expect(style.color).not.toBe(style.background);
        const unit = await scope.locator("[data-number-unit] [aria-hidden]").evaluate((element) => {
            const computed = getComputedStyle(element);
            return computed.color;
        });
        expect(unit).not.toBe(style.background);
    });

    test("an error is not told by colour alone", async ({ page }) => {
        await gotoHydrated(page, LAB);
        const scope = lab(page, "range");
        const field = input(scope);
        await field.fill("150");
        await page.keyboard.press("Tab");
        const alert = scope.getByRole("alert");
        await expect(alert).toBeVisible();
        // An icon and words, not only a colour.
        await expect(alert.locator("svg")).toHaveCount(1);
        await expect(alert).toHaveText("Enter 100 or less.");
    });
});
