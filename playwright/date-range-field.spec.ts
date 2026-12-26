import { expect, test, type Locator, type Page } from "@playwright/test";

import { gotoHydrated } from "./helpers/hydration";

/**
 * DateRangeField in a real browser: what jsdom's constraint validation cannot
 * be trusted for (required, a custom validity that stops a form being sent,
 * reset, the order of two boxes in RTL, stacking).
 *
 * The page is src/routes/chaos-lab/date-range: five copies of the field, each
 * with its own state, its own form and buttons that change the values from
 * outside, so nothing here needs a hook on `window`. This runs in Chromium,
 * with an en-US date format (month, day, year) for the typing test.
 *
 * The message for a reversed range is not said while focus is in the group
 * (a year typed into a native field passes through 0002, 0020, ...), so the
 * tests that expect it move focus out of the group first, as a person does.
 *
 * Confirmed in Chromium 156 against the first version of the component (it
 * failed these, the later ones pass): the hint and the error are described to
 * each field, not the group; both missing dates are one message; the required
 * marker is on the legend; and the timer is gone (Chromium reports 0002-11-17
 * after the first digit of a year, and the timer said so). The "Start date"
 * label test only failed on the new text.
 *
 * "The fields keep a real size" is the regression test for a Chromium 156
 * layout bug: the fields collapsed to 0x0 when the message was inserted into a
 * fieldset that held a size container (`@container`). Versions run: the
 * container inside the fieldset failed; the container outside it, the message
 * outside it, and a wrapping flex row with no container passed. The component
 * uses the flex row. The size tests, the linked-form reset and the two
 * cancelled-reset tests have not been run against the first version.
 *
 * "A mouse/touch press on a button below the field" (Chromium 156): before the
 * press guard (util/press-guard.ts) the four native Send/Reset tests failed:
 * the button moved 28px down between pointerdown and mouseup (272 to 300 with
 * a mouse, 276 to 304 with a touch) when the message was inserted as focus
 * left, and the click went to the buttons' common ancestor. With a touch,
 * pointerup comes BEFORE mousedown and focusout, so the guard waits for the
 * click, with a fallback. With the guard all of them pass.
 * The library baselines, the press on a part of the page that is not a button,
 * and an old press followed by Tab pass with and without the guard: they
 * protect against later changes and do not show the fix.
 */

test.use({ locale: "en-US" });

const REVERSED_SAID =
    "The end date is before the start date. Choose an end date on or after the start date, or an earlier start date.";

const lab = (page: Page, id: string) => page.getByTestId(id);
const fromInput = (page: Page, id: string) => lab(page, id).locator('input[data-range-part="start"]');
const toInput = (page: Page, id: string) => lab(page, id).locator('input[data-range-part="end"]');
const alert = (page: Page, id: string) => lab(page, id).getByRole("alert");
const values = (page: Page, id: string) => lab(page, id).getByTestId(`${id}-values`);
const sent = (page: Page, id: string) => lab(page, id).getByTestId(`${id}-sent`);
const count = (page: Page, id: string) => lab(page, id).getByTestId(`${id}-count`);
const changes = (page: Page, id: string) => lab(page, id).getByTestId(`${id}-changes`);
const press = (page: Page, id: string, name: string) => lab(page, id).getByRole("button", { name, exact: true });

async function open(page: Page) {
    await gotoHydrated(page, "/chaos-lab/date-range");
}

async function box(locator: Locator) {
    const rect = await locator.boundingBox();
    expect(rect, "The element must be laid out").not.toBeNull();
    return rect!;
}

/** What the browser itself says about a control, not what the component says it set. */
const validity = (input: Locator) =>
    input.evaluate((element: HTMLInputElement) => ({
        invalid: element.matches(":invalid"),
        message: element.validationMessage,
        customError: element.validity.customError,
        valueMissing: element.validity.valueMissing,
    }));

type Logged = { type: string; target: string; top: number | null; alerts: number };

/**
 * Starts logging, on the page, every event that matters to a press on a button: the pointer and mouse events, the
 * click, focus moving, and what the form says (`invalid`, `submit`, `reset`). Each entry says where the button
 * named `buttonName` is at that moment, and how many alerts the lab named `lab` has, so a message that pushes it down between the press and the release shows.
 * The log lives in this test's page only; nothing is left on the app.
 */
async function startLog(page: Page, buttonName: string, lab: string) {
    await page.evaluate(({ name, scope }) => {
        const log: Logged[] = [];
        const find = () => [...document.querySelectorAll("button")].find((button) => button.textContent?.trim() === name);
        const label = (node: EventTarget | null) => {
            const element = node as HTMLElement | null;
            return element?.getAttribute?.("data-range-part") ?? element?.textContent?.trim().slice(0, 24) ?? element?.nodeName ?? "?";
        };
        for (const type of ["pointerdown", "pointerup", "pointercancel", "mousedown", "mouseup", "click", "focusin", "focusout", "invalid", "submit", "reset"]) {
            window.addEventListener(
                type,
                (event) =>
                    log.push({
                        type,
                        target: label(event.target),
                        top: find()?.getBoundingClientRect().top ?? null,
                        // Only the lab under test: other labs on the page ("ordered" starts reversed) have alerts of their own.
                        alerts: document.querySelectorAll(`[data-testid="${scope}"] [role="alert"]`).length,
                    }),
                true,
            );
        }
        (window as unknown as { __pressLog: Logged[] }).__pressLog = log;
    }, { name: buttonName, scope: lab });
    return {
        read: () => page.evaluate(() => (window as unknown as { __pressLog: Logged[] }).__pressLog),
    };
}

const types = (log: Logged[]) => log.map((entry) => entry.type);

/** A real pointer press: move, down, up, at the middle of the button, as it is when the press starts. */
async function press_(page: Page, button: Locator, how: "mouse" | "touch") {
    // The target must really be in the window: a press on a button that is below it lands on the page, not on the button.
    await button.scrollIntoViewIfNeeded();
    const rect = await box(button);
    const viewport = page.viewportSize()!;
    expect(rect.y, "the button is below or above the window").toBeGreaterThanOrEqual(0);
    expect(rect.y + rect.height, "the button is below the window").toBeLessThanOrEqual(viewport.height);
    const x = rect.x + rect.width / 2;
    const y = rect.y + rect.height / 2;
    if (how === "touch") {
        await page.touchscreen.tap(x, y);
        return;
    }
    await page.mouse.move(x, y);
    await page.mouse.down();
    await page.mouse.up();
}

test.describe("native fields", () => {
    test.beforeEach(async ({ page }) => {
        await page.setViewportSize({ width: 800, height: 900 });
        await open(page);
    });

    test("is a group named by its legend, with two labelled date inputs and the hint on the group", async ({ page }) => {
        const group = page.getByRole("group", { name: "Native period" });
        await expect(group).toBeVisible();
        await expect(fromInput(page, "native")).toHaveAttribute("type", "date");
        await expect(lab(page, "native").getByLabel("Start date", { exact: true })).toHaveValue("2026-10-06");
        await expect(lab(page, "native").getByLabel("End date", { exact: true })).toHaveValue("2026-10-20");
        // The hint describes the group, once: neither field repeats it.
        await expect(group).toHaveAccessibleDescription("Both days are included.");
        await expect(group).toHaveAttribute("aria-describedby", "native-range-hint");
        // The start field repeats it (a safety for VoiceOver and other ways in); the end field does not.
        await expect(fromInput(page, "native")).toHaveAccessibleDescription("Both days are included.");
        await expect(toInput(page, "native")).not.toHaveAttribute("aria-describedby", /.+/);
        for (const input of [fromInput(page, "native"), toInput(page, "native")]) {
            await expect(input).toHaveAttribute("min", "2026-01-01");
            await expect(input).toHaveAttribute("max", "2026-12-31");
        }
    });

    test("chooses both dates by keyboard: typing into the segments of the focused field", async ({ page }) => {
        await fromInput(page, "native").focus();
        // en-US: month, day, year. Typing the digits moves on from segment to segment.
        await page.keyboard.type("11032026");
        await expect(fromInput(page, "native")).toHaveValue("2026-11-03");
        await toInput(page, "native").focus();
        await page.keyboard.type("11172026");
        await expect(toInput(page, "native")).toHaveValue("2026-11-17");
        await expect(values(page, "native")).toHaveText("2026-11-03|2026-11-17");
        // Each date reported once, with both as the fields then held them.
        await expect(changes(page, "native")).toContainText("2026-11-03..2026-11-17");
    });

    test("moves the period later, then earlier, in either order, without being held back or told off", async ({ page }) => {
        const to = toInput(page, "native");
        const from = fromInput(page, "native");
        // Later: the start first, past the old end, then the end.
        await from.fill("2026-11-03");
        await to.fill("2026-11-17");
        await expect(values(page, "native")).toHaveText("2026-11-03|2026-11-17");
        // Earlier: the end first, before the old start, then the start.
        await to.fill("2026-09-15");
        await from.fill("2026-09-01");
        await expect(values(page, "native")).toHaveText("2026-09-01|2026-09-15");
        // Nothing was said on the way: the wait before an error is longer than this took.
        await page.waitForTimeout(1_200);
        await expect(alert(page, "native")).toHaveCount(0);
        expect((await validity(to)).invalid).toBe(false);
        expect((await validity(from)).invalid).toBe(false);
    });

    test("an end before the start is said once, marks both, changes nothing and stops the form", async ({ page }) => {
        const from = fromInput(page, "native");
        const to = toInput(page, "native");
        await from.fill("2026-12-01");
        // Held by the browser at once, said when focus leaves the group.
        expect(await validity(to)).toMatchObject({ customError: true });
        await expect(alert(page, "native")).toHaveCount(0);
        const send = press(page, "native", "Send native");
        await send.focus();
        await expect(alert(page, "native")).toHaveCount(1);
        await expect(alert(page, "native")).toHaveText(REVERSED_SAID);
        await expect(from).toHaveAttribute("aria-invalid", "true");
        await expect(to).toHaveAttribute("aria-invalid", "true");
        // Neither date was swapped or cleared.
        await expect(values(page, "native")).toHaveText("2026-12-01|2026-10-20");
        // The message is described to both fields; the hint is the group's, and the start field's.
        await expect(from).toHaveAttribute("aria-describedby", "native-range-hint native-range-message");
        await expect(to).toHaveAttribute("aria-describedby", "native-range-message");
        await expect(lab(page, "native").getByRole("group")).toHaveAttribute("aria-describedby", "native-range-hint");
        // Focus is where the person put it: the message did not take it.
        await expect(send).toBeFocused();
        // The browser's own validation holds the form, in the same words.
        expect(await validity(to)).toMatchObject({ invalid: true, customError: true, message: REVERSED_SAID });
        // The press reached the form, which found the end invalid: an `invalid` event and no `submit`.
        // (Without this, a click that was lost would hold the form just as well.)
        const log = await startLog(page, "Send native", "native");
        await press(page, "native", "Send native").click();
        expect(types(await log.read())).toEqual(expect.arrayContaining(["click", "invalid"]));
        expect(types(await log.read())).not.toContain("submit");
        await expect(count(page, "native")).toHaveText("0");
        await expect(sent(page, "native")).toHaveText("not sent");
        await expect(values(page, "native")).toHaveText("2026-12-01|2026-10-20");
        await expect(alert(page, "native")).toHaveCount(1);
        // Fixing either date takes it away, and the form goes.
        await to.fill("2026-12-15");
        await expect(alert(page, "native")).toHaveCount(0);
        await press(page, "native", "Send native").click();
        await expect(sent(page, "native")).toHaveText('{"native-from":"2026-12-01","native-to":"2026-12-15"}');
    });

    test("the same day twice is a range of one day", async ({ page }) => {
        await fromInput(page, "native").fill("2026-10-20");
        await page.waitForTimeout(1_200);
        await expect(alert(page, "native")).toHaveCount(0);
        await press(page, "native", "Send native").click();
        await expect(sent(page, "native")).toHaveText('{"native-from":"2026-10-20","native-to":"2026-10-20"}');
    });

    test("an open range is sent with an empty string for the missing date, unless required", async ({ page }) => {
        await toInput(page, "native").fill("");
        await expect(values(page, "native")).toHaveText("2026-10-06|-");
        await press(page, "native", "Send native").click();
        await expect(sent(page, "native")).toHaveText('{"native-from":"2026-10-06","native-to":""}');
        await expect(alert(page, "native")).toHaveCount(0);
    });

    test("the outer limits are the browser's: a date past max is invalid, and says nothing of its own", async ({ page }) => {
        await toInput(page, "native").fill("2027-02-01");
        expect(await validity(toInput(page, "native"))).toMatchObject({ invalid: true, customError: false });
        await press(page, "native", "Send native").click();
        await expect(count(page, "native")).toHaveText("0");
    });

    test("changed from outside, it follows and runs no callback", async ({ page }) => {
        await press(page, "native", "Set native from outside").click();
        await expect(fromInput(page, "native")).toHaveValue("2026-11-02");
        await expect(toInput(page, "native")).toHaveValue("2026-11-09");
        await expect(changes(page, "native")).toHaveText("none");
        // A reversed range handed in from outside is said, and left as it is.
        await press(page, "native", "Reverse native from outside").click();
        await expect(alert(page, "native")).toHaveText(REVERSED_SAID);
        await expect(values(page, "native")).toHaveText("2026-12-20|2026-12-10");
        await expect(changes(page, "native")).toHaveText("none");
    });

    test("a form reset puts the dates back and takes the error away", async ({ page }) => {
        await fromInput(page, "native").fill("2026-12-01");
        await press(page, "native", "Send native").focus();
        await expect(alert(page, "native")).toHaveCount(1);
        await press(page, "native", "Reset native").click();
        await expect(alert(page, "native")).toHaveCount(0);
        // What the inputs show is what the page holds, and it is a range that can be sent.
        const from = await fromInput(page, "native").inputValue();
        const to = await toInput(page, "native").inputValue();
        await expect(values(page, "native")).toHaveText(`${from || "-"}|${to || "-"}`);
        expect((await validity(toInput(page, "native"))).customError).toBe(false);
    });
});

test.describe("required", () => {
    test.beforeEach(async ({ page }) => {
        await page.setViewportSize({ width: 800, height: 900 });
        await open(page);
    });

    test("both dates are required by the browser, and the one that is missing is named", async ({ page }) => {
        expect(await validity(fromInput(page, "required"))).toMatchObject({ valueMissing: true });
        expect(await validity(toInput(page, "required"))).toMatchObject({ valueMissing: true });
        await press(page, "required", "Send required").click();
        await expect(count(page, "required")).toHaveText("0");
        // Both are missing: one message, both fields marked and described by it.
        await expect(alert(page, "required")).toHaveText("Both dates are required. Choose a start date and an end date.");
        await expect(alert(page, "required")).toHaveCount(1);
        for (const input of [fromInput(page, "required"), toInput(page, "required")]) {
            await expect(input).toHaveAttribute("aria-invalid", "true");
            await expect(input).toHaveAttribute("aria-describedby", "required-range-message");
        }
        // Filling one in leaves the other named, and only the other marked.
        await fromInput(page, "required").fill("2026-10-06");
        await expect(alert(page, "required")).toHaveText("The end date is required. Choose an end date.");
        await expect(fromInput(page, "required")).not.toHaveAttribute("aria-invalid", "true");
        await expect(fromInput(page, "required")).not.toHaveAttribute("aria-describedby", /.+/);
        await expect(toInput(page, "required")).toHaveAttribute("aria-describedby", "required-range-message");
        await press(page, "required", "Send required").click();
        await expect(count(page, "required")).toHaveText("0");
        await expect(alert(page, "required")).toHaveText("The end date is required. Choose an end date.");
        await toInput(page, "required").fill("2026-10-20");
        await expect(alert(page, "required")).toHaveCount(0);
        await press(page, "required", "Send required").click();
        await expect(sent(page, "required")).toHaveText('{"required-from":"2026-10-06","required-to":"2026-10-20"}');
    });

    test("a form reset empties both dates, which are required again", async ({ page }) => {
        await fromInput(page, "required").fill("2026-10-06");
        await toInput(page, "required").fill("2026-10-20");
        await press(page, "required", "Reset required").click();
        await expect(fromInput(page, "required")).toHaveValue("");
        await expect(toInput(page, "required")).toHaveValue("");
        await expect(values(page, "required")).toHaveText("-|-");
        expect(await validity(fromInput(page, "required"))).toMatchObject({ valueMissing: true });
    });
});


test.describe("the required marker", () => {
    test("is on the legend once, in native and library mode, and the fields draw none of their own", async ({ page }) => {
        await page.setViewportSize({ width: 800, height: 900 });
        await open(page);
        const marker = (locator: Locator) => locator.evaluate((element) => getComputedStyle(element, "::after").content);
        const hidden = (locator: Locator) => locator.evaluate((element) => getComputedStyle(element, "::after").display);
        const legend = lab(page, "required").locator("legend");
        expect(await marker(legend)).toContain("*");
        // The name has no asterisk in it.
        await expect(lab(page, "required").getByRole("group")).toHaveAccessibleName("Required period");
        for (const label of await lab(page, "required").locator("label").all()) expect(await hidden(label)).toBe("none");
        // Without required, none.
        expect(await marker(lab(page, "native").locator("legend"))).not.toContain("*");
    });
});

test.describe("form reset, in a real browser", () => {
    test.beforeEach(async ({ page }) => {
        await page.setViewportSize({ width: 800, height: 900 });
        await open(page);
    });

    test("a reset cancelled in time (before Svelte looks): dates and message both stay", async ({ page }) => {
        // Set up: one date filled, the form sent, so the other is named.
        await fromInput(page, "required").fill("2026-10-06");
        await press(page, "required", "Send required").click();
        await expect(alert(page, "required")).toHaveText("The end date is required. Choose an end date.");
        // Cancelled in the capture phase on window, which runs before Svelte's listener on the document:
        // Svelte sees it in time and leaves its bound fields alone.
        await page.evaluate(() =>
            window.addEventListener("reset", (event) => event.preventDefault(), { capture: true, once: true }),
        );
        await press(page, "required", "Reset required").click();
        // Checked in a task of its own, after the reset's microtasks.
        await page.evaluate(() => new Promise((resolve) => setTimeout(resolve, 100)));
        // The setup worked: the reset really was cancelled, the date is still there.
        await expect(fromInput(page, "required")).toHaveValue("2026-10-06");
        await expect(values(page, "required")).toHaveText("2026-10-06|-");
        // And the message that is about it is too.
        await expect(alert(page, "required")).toHaveText("The end date is required. Choose an end date.");
        expect(await validity(toInput(page, "required"))).toMatchObject({ valueMissing: true });
        // A reset nothing cancels does take it away.
        await press(page, "required", "Reset required").click();
        await expect(alert(page, "required")).toHaveCount(0);
        await expect(fromInput(page, "required")).toHaveValue("");
    });

    test("a reset cancelled late (after Svelte has looked): message, validity and dates agree, whatever the dates are", async ({ page }) => {
        // Svelte 5 checks `defaultPrevented` in a microtask after its capture listener on the document; a listener
        // that runs after that and cancels is too late for it, and it has already emptied the bound dates.
        // The component cannot undo that; what it owes is a message and a validity that match the dates it has.
        await toInput(page, "required").fill("2026-10-20");
        await press(page, "required", "Send required").click();
        await expect(alert(page, "required")).toHaveText("The start date is required. Choose a start date.");
        await page.evaluate(() => window.addEventListener("reset", (event) => event.preventDefault(), { once: true }));
        await press(page, "required", "Reset required").click();
        await page.evaluate(() => new Promise((resolve) => setTimeout(resolve, 100)));
        // The dates first: whatever they are now is what the rest has to agree with.
        const from = await fromInput(page, "required").inputValue();
        const to = await toInput(page, "required").inputValue();
        test.info().annotations.push({ type: "dates after a late cancellation", description: `${from || "-"}|${to || "-"}` });
        await expect(values(page, "required")).toHaveText(`${from || "-"}|${to || "-"}`);
        const reversed = !!from && !!to && to < from;
        expect(await validity(toInput(page, "required"))).toMatchObject({ customError: reversed, valueMissing: !to });
        expect(await validity(fromInput(page, "required"))).toMatchObject({ valueMissing: !from });
        // A message about a missing start is there only while the start is missing.
        const said = await alert(page, "required").count();
        if (!from) expect(said).toBe(1);
        else expect(said).toBe(0);
    });

    test("a reset that is not cancelled leaves message and validity right for what the dates are after it", async ({ page }) => {
        for (const id of ["native", "ordered"]) {
            // Make the range reversed and said, then reset.
            await fromInput(page, id).fill("2026-12-30");
            await toInput(page, id).fill("2026-12-01");
            await press(page, id, `Send ${id}`).focus();
            await expect(alert(page, id)).toHaveCount(1);
            await press(page, id, `Reset ${id}`).click();
            await page.evaluate(() => new Promise((resolve) => setTimeout(resolve, 100)));
            const from = await fromInput(page, id).inputValue();
            const to = await toInput(page, id).inputValue();
            const reversed = !!from && !!to && to < from;
            expect(await validity(toInput(page, id)), `${id}: ${from}|${to}`).toMatchObject({ customError: reversed });
            await expect(alert(page, id)).toHaveCount(reversed ? 1 : 0);
            await expect(values(page, id)).toHaveText(`${from || "-"}|${to || "-"}`);
        }
    });

    test("fields outside their form answer that form's reset, and not the reset of the form around them", async ({ page }) => {
        await press(page, "linked", "Send linked").click();
        await expect(count(page, "linked")).toHaveText("0");
        // Whichever words: a date the form was sent without is named. (The reset below is what is compared.)
        await expect(alert(page, "linked")).toHaveCount(1);
        await expect(alert(page, "linked")).toContainText(/required/);
        // The form around the fields is not theirs.
        await press(page, "linked", "Reset linked around").click();
        await page.evaluate(() => new Promise((resolve) => setTimeout(resolve, 100)));
        await expect(alert(page, "linked")).toHaveCount(1);
        // The one they belong to is.
        await press(page, "linked", "Reset linked").click();
        await expect(alert(page, "linked")).toHaveCount(0);
    });
});

test.describe("what the browser does with a held form, and with typing", () => {
    test.beforeEach(async ({ page }) => {
        await page.setViewportSize({ width: 800, height: 900 });
        await open(page);
    });

    test("an invalid field before the range keeps the browser's focus when the form is sent; the range does not take it", async ({ page }) => {
        // The range is reversed (said at once) and the text field before it is required and empty.
        await expect(alert(page, "ordered")).toHaveCount(1);
        await press(page, "ordered", "Send ordered").click();
        await expect(count(page, "ordered")).toHaveText("0");
        await expect(lab(page, "ordered").getByLabel("First field of ordered")).toBeFocused();
        // What is announced meanwhile is the message that was already on the page: no new alert came in.
        await expect(alert(page, "ordered")).toHaveCount(1);
        test.info().annotations.push({
            type: "announced",
            description: "On submit the browser focuses the earlier invalid field; the range's alert was already present and is not re-inserted.",
        });
    });

    test("a year typed digit by digit, more than 800ms apart, is not told off on the way", async ({ page }) => {
        const to = toInput(page, "native");
        await fromInput(page, "native").fill("2026-10-06");
        await to.focus();
        // Month and day first, quickly: 11/17. The year comes next, one digit at a time.
        await page.keyboard.type("1117");
        const seen: string[] = [];
        for (const digit of ["2", "0", "2", "6"]) {
            await page.keyboard.type(digit);
            seen.push(await to.inputValue());
            await page.waitForTimeout(900);
            await expect(alert(page, "native"), `after the digit ${digit} (value ${seen.at(-1)})`).toHaveCount(0);
        }
        // What Chromium reported on the way, for the record.
        test.info().annotations.push({ type: "values reported", description: JSON.stringify(seen) });
        expect(seen.at(-1)).toBe("2026-11-17");
    });

    test("a native date input that takes a five digit year is judged by that year", async ({ page }) => {
        const from = fromInput(page, "native");
        await from.focus();
        // 01/01/ then the year 12345.
        await page.keyboard.type("010112345");
        const value = await from.inputValue();
        test.info().annotations.push({ type: "value reported for 010112345", description: value });
        if (/^\d{5,6}-/.test(value)) {
            // Start is after the end (2026-10-20): reversed, held and, once focus leaves, said.
            expect(await validity(toInput(page, "native"))).toMatchObject({ customError: true });
            await press(page, "native", "Send native").click();
            await expect(count(page, "native")).toHaveText("0");
            await expect(alert(page, "native")).toHaveCount(1);
        } else {
            // The input stopped at four digits: nothing longer to judge, and the order is judged as before.
            expect(value).toMatch(/^\d{4}-/);
        }
    });
});

test.describe("the fields keep a real size when the range is reversed and corrected", () => {
    for (const width of [320, 1024]) {
        for (const id of ["native", "library"] as const) {
            test(`${id} at ${width}px: from outside, and by typing or choosing`, async ({ page }) => {
                await page.setViewportSize({ width, height: 900 });
                await open(page);
                const shown = (part: "start" | "end") =>
                    id === "library"
                        ? lab(page, id).getByRole("combobox", { name: part === "start" ? /^Startdatum/ : /^Slutdatum/ })
                        : lab(page, id).locator(`[data-range-part="${part}"]`);
                /** Both fields, and the grid that holds them, are laid out: not 0 by 0 with every display value still normal. */
                async function sized(when: string) {
                    for (const part of ["start", "end"] as const) {
                        const rect = await box(shown(part));
                        expect(rect.width, `${id} ${width}px, ${part}, ${when}: width`).toBeGreaterThan(60);
                        expect(rect.height, `${id} ${width}px, ${part}, ${when}: height`).toBeGreaterThan(20);
                    }
                    const grid = await box(lab(page, id).getByRole("group").locator(".grid, .flex-wrap").first());
                    expect(grid.height, `${id} ${width}px, grid, ${when}`).toBeGreaterThan(20);
                }
                await sized("before");

                // From outside: the app sets a reversed range, then a good one.
                await press(page, id, `Reverse ${id} from outside`).click();
                await expect(alert(page, id)).toHaveCount(1);
                await sized("after reversing from outside");
                await press(page, id, `Set ${id} from outside`).click();
                await expect(alert(page, id)).toHaveCount(0);
                await sized("after correcting from outside");

                // By a person: typing into the native fields, or choosing in the library's sheet.
                if (id === "native") {
                    await fromInput(page, id).fill("2026-12-30");
                    await press(page, id, `Send ${id}`).focus();
                    await expect(alert(page, id)).toHaveCount(1);
                    await sized("after typing a reversed range");
                    await toInput(page, id).fill("2026-12-31");
                    await expect(alert(page, id)).toHaveCount(0);
                    await sized("after typing it right again");
                } else {
                    await shown("start").click();
                    await page.getByRole("dialog").locator('[data-date="2026-11-24"]').click();
                    await expect(alert(page, id)).toHaveCount(1);
                    await sized("after choosing a reversed range");
                    await shown("end").click();
                    await page.getByRole("dialog").locator('[data-date="2026-11-30"]').click();
                    await expect(alert(page, id)).toHaveCount(0);
                    await sized("after choosing it right again");
                }
            });
        }
    }
});

for (const how of ["mouse", "touch"] as const) {
    test.describe(`a ${how} press on a button below the field, while the reversed range has not been said`, () => {
        test.use({ hasTouch: how === "touch" });
        test.beforeEach(async ({ page }) => {
            await page.setViewportSize({ width: 800, height: 900 });
            await open(page);
        });

        /**
         * The start state, native: the range is made reversed by typing, so focus is inside the group and nothing is
         * said yet. Then the button right below the field is pressed for real. Moving focus out of the group says the
         * message, and a message that is inserted above the button moves it before the press is released.
         */
        for (const name of ["Send native", "Reset native"]) {
            test(`native, ${name}: the press is a click, and the form hears it`, async ({ page }) => {
                await fromInput(page, "native").fill("2026-10-06");
                await toInput(page, "native").fill("2026-10-01");
                // The setup worked: reversed, held by the browser, focus in the group, nothing said.
                expect(await validity(toInput(page, "native"))).toMatchObject({ customError: true });
                await expect(toInput(page, "native")).toBeFocused();
                await expect(alert(page, "native")).toHaveCount(0);

                const log = await startLog(page, name, "native");
                const button = press(page, "native", name);
                const before = await box(button);
                await press_(page, button, how);
                await page.waitForTimeout(300);
                const entries = await log.read();
                const after = await box(button);
                test.info().annotations.push({
                    type: `${how} press on ${name}`,
                    description: `${entries.map((entry) => `${entry.type}@${entry.target}:${entry.top === null ? "?" : Math.round(entry.top)}`).join(" ")}; button top ${Math.round(before.y)} -> ${Math.round(after.y)}`,
                });
                // The press landed: a click, on the button, whatever else moved.
                const clicks = entries.filter((entry) => entry.type === "click");
                expect(clicks.length, `no click: ${types(entries).join(" ")}`).toBeGreaterThan(0);
                expect(clicks[0].target).toContain(name.split(" ")[0]);
                if (name.startsWith("Send")) {
                    // Held by the browser: `invalid`, never `submit`; the message is said.
                    expect(types(entries)).toContain("invalid");
                    expect(types(entries)).not.toContain("submit");
                    await expect(count(page, "native")).toHaveText("0");
                    await expect(alert(page, "native")).toHaveCount(1);
                } else {
                    expect(types(entries)).toContain("reset");
                }
                // Where the button was when the press started and when it was let go is the same place.
                const down = entries.find((entry) => entry.type === "mousedown")!;
                const up = entries.find((entry) => entry.type === "mouseup")!;
                expect(Math.round(up.top!), `the button moved between press and release: ${down.top} -> ${up.top}`).toBe(Math.round(down.top!));
            });
        }


        // A reset that something cancels, pressed while the message waits for the press. The message is said after
        // the click, not before; a reset cancelled in time leaves the dates, one cancelled too late for Svelte
        // (which looks in a microtask after its capture listener on the document) finds them emptied.
        for (const when of ["early", "late"] as const) {
            test(`native, Reset native, the reset cancelled ${when}: the click lands, nothing is said before it, and what is said agrees with the dates`, async ({ page }) => {
                await fromInput(page, "native").fill("2026-10-06");
                await toInput(page, "native").fill("2026-10-01");
                // The setup worked: reversed, held by the browser, focus in the group, nothing said.
                expect(await validity(toInput(page, "native"))).toMatchObject({ customError: true });
                await expect(toInput(page, "native")).toBeFocused();
                await expect(alert(page, "native")).toHaveCount(0);

                await page.evaluate((timing) => {
                    const state = window as unknown as { __resetPrevented: boolean | null };
                    state.__resetPrevented = null;
                    // Early: in the capture phase on window, before Svelte's listener on the document.
                    // Late: in the bubble phase, after it (and after the microtask in which it looked).
                    window.addEventListener("reset", (event) => event.preventDefault(), { capture: timing === "early", once: true });
                    window.addEventListener("reset", (event) => (state.__resetPrevented = event.defaultPrevented), { once: true });
                }, when);
                const log = await startLog(page, "Reset native", "native");
                const button = press(page, "native", "Reset native");
                await press_(page, button, how);
                await page.waitForTimeout(300);
                const entries = await log.read();
                const prevented = await page.evaluate(() => (window as unknown as { __resetPrevented: boolean | null }).__resetPrevented);
                test.info().annotations.push({
                    type: `${how}, cancelled ${when}`,
                    description: entries.map((entry) => `${entry.type}@${entry.target}:alerts=${entry.alerts}`).join(" "),
                });
                // The press landed and the form was reset, and the reset was cancelled.
                const clickIndex = entries.findIndex((entry) => entry.type === "click");
                expect(clickIndex, `no click: ${types(entries).join(" ")}`).toBeGreaterThanOrEqual(0);
                expect(types(entries)).toContain("reset");
                expect(prevented, "the reset was not cancelled").toBe(true);
                // The button did not move between the press and the release; nothing was said up to the click.
                const down = entries.find((entry) => entry.type === "mousedown")!;
                const up = entries.find((entry) => entry.type === "mouseup")!;
                expect(Math.round(up.top!), `the button moved: ${down.top} -> ${up.top}`).toBe(Math.round(down.top!));
                for (const entry of entries.slice(0, clickIndex + 1)) expect(entry.alerts, `said before the click: ${entry.type}`).toBe(0);
                // After the click: the dates, and a message that agrees with them.
                const from = await fromInput(page, "native").inputValue();
                const to = await toInput(page, "native").inputValue();
                test.info().annotations.push({ type: `dates after the reset cancelled ${when}`, description: `${from || "-"}|${to || "-"}` });
                const reversed = !!from && !!to && to < from;
                if (when === "early") {
                    // Nothing was reset: the same reversed dates, and now the message for them.
                    expect(`${from}|${to}`).toBe("2026-10-06|2026-10-01");
                    await expect(alert(page, "native"), "the message was never said after the cancelled reset").toHaveCount(1);
                    await expect(alert(page, "native")).toHaveText(REVERSED_SAID);
                } else {
                    await expect(alert(page, "native"), `the message must match the dates ${from || "-"}|${to || "-"}`).toHaveCount(reversed ? 1 : 0);
                    if (reversed) await expect(alert(page, "native")).toHaveText(REVERSED_SAID);
                }
                expect((await validity(toInput(page, "native"))).customError).toBe(reversed);
            });
        }

        // Library mode: a date chosen in the sheet says the message at once, so the start state above cannot be
        // reached from the page. What can be: the message already said, then the press on the buttons below.
        for (const name of ["Send library", "Reset library"]) {
            test(`library, ${name}: with the message already there, the press is a click and the form hears it`, async ({ page }) => {
                await press(page, "library", "Reverse library from outside").click();
                await expect(alert(page, "library")).toHaveCount(1);
                const log = await startLog(page, name, "library");
                await press_(page, press(page, "library", name), how);
                await page.waitForTimeout(300);
                const entries = await log.read();
                test.info().annotations.push({ type: `${how} press on ${name}`, description: types(entries).join(" ") });
                expect(types(entries)).toContain("click");
                if (name.startsWith("Send")) {
                    expect(types(entries)).toContain("invalid");
                    expect(types(entries)).not.toContain("submit");
                    await expect(count(page, "library")).toHaveText("0");
                } else {
                    expect(types(entries)).toContain("reset");
                }
            });
        }
    });
}

test.describe("presses that are not on a button, and old presses", () => {
    test.beforeEach(async ({ page }) => {
        await page.setViewportSize({ width: 800, height: 900 });
        await open(page);
    });

    test("a press on a part of the page that is not a button takes focus away, and the message is said after it", async ({ page }) => {
        await fromInput(page, "native").fill("2026-10-06");
        await toInput(page, "native").fill("2026-10-01");
        await expect(alert(page, "native")).toHaveCount(0);
        const heading = page.getByRole("heading", { name: "Date range lab" });
        await press_(page, heading, "mouse");
        await expect(alert(page, "native")).toHaveCount(1);
        await expect(alert(page, "native")).toHaveText(REVERSED_SAID);
    });

    test("an old press does not hold up a later Tab", async ({ page }) => {
        // A press that is long over.
        await press_(page, page.getByRole("heading", { name: "Date range lab" }), "mouse");
        await page.waitForTimeout(100);
        await fromInput(page, "native").fill("2026-10-06");
        await toInput(page, "native").fill("2026-10-01");
        await expect(alert(page, "native")).toHaveCount(0);
        // Tab on until focus is out of the group: the segments of the date, then the buttons below.
        const group = lab(page, "native").getByRole("group");
        for (let i = 0; i < 8; i += 1) {
            if (!(await group.evaluate((element) => element.contains(document.activeElement)))) break;
            await page.keyboard.press("Tab");
        }
        expect(await group.evaluate((element) => element.contains(document.activeElement))).toBe(false);
        // At once, with a keyboard: not after a wait for a press that is not there.
        await expect(alert(page, "native")).toHaveCount(1, { timeout: 300 });
    });
});

test.describe("the legend and the group's name", () => {
    test("the group's name is the legend alone in every mode; the fields say required, each once", async ({ page }) => {
        await page.setViewportSize({ width: 800, height: 900 });
        await open(page);
        await expect(page.getByRole("group", { name: "Required period", exact: true })).toBeVisible();
        await expect(page.getByRole("group", { name: "Required library period", exact: true })).toBeVisible();
        await expect(page.getByRole("group", { name: "Native period", exact: true })).toBeVisible();
        await expect(page.getByRole("group", { name: "Rapportperiod", exact: true })).toBeVisible();
        // Native inputs: Chromium's own "required" is in their state.
        await expect(fromInput(page, "required")).toHaveAttribute("required", "");
        // The library's controls are comboboxes: each says required itself (aria-required), named by its label alone,
        // and the word is in no name.
        await expect(lab(page, "libreq").getByRole("combobox", { name: "Start date", exact: true })).toHaveAttribute("aria-required", "true");
        await expect(lab(page, "libreq").getByRole("combobox", { name: "End date", exact: true })).toHaveAttribute("aria-required", "true");
        await expect(lab(page, "libreq").getByRole("combobox")).toHaveCount(2);
        await expect(lab(page, "libreq").getByText("(required)")).toHaveCount(0);
        // Not without required.
        await expect(lab(page, "library").getByRole("combobox", { name: /^Startdatum/ })).toHaveCount(1);
        await expect(lab(page, "library").getByRole("combobox", { name: /^Startdatum/ })).not.toHaveAttribute("aria-required", "true");
    });
});

test.describe("the end date's calendar opens near the start", () => {
    test("with a start chosen in a later month and no end, the end's calendar shows that month", async ({ page }) => {
        await page.setViewportSize({ width: 800, height: 900 });
        await open(page);
        const group = lab(page, "libreq");
        await group.getByRole("combobox", { name: /^Start date/ }).click();
        const sheet = page.getByRole("dialog");
        await sheet.getByRole("button", { name: "Next month" }).click();
        await sheet.getByRole("button", { name: "Next month" }).click();
        const day = sheet.locator("[data-date]:not([disabled])").nth(10);
        const chosen = (await day.getAttribute("data-date"))!;
        await day.click();
        await expect(sheet).toBeHidden();
        await expect(values(page, "libreq")).toHaveText(`${chosen}|-`);
        await group.getByRole("combobox", { name: /^End date/ }).click();
        // The same month as the start's, two months on from today's: the chosen day is on the page.
        await expect(page.getByRole("dialog").locator(`[data-date="${chosen}"]`)).toBeVisible();
        // Nothing was chosen by opening it.
        await expect(values(page, "libreq")).toHaveText(`${chosen}|-`);
    });
});

// Measured in Chromium 156: the sheet is removed (and focus returns to the start button) before the alert is
// inserted, and nothing hides the alert from assistive technology when it is, so nothing needs changing. The test
// keeps printing the order, and fails if the alert ends up hidden or focus does not come back.
test.describe("the alert, and a sheet that is open", () => {
    test("a date chosen in the sheet that reverses the range: when the alert is inserted, when the sheet closes, what is hidden, where focus is", async ({ page }) => {
        await page.setViewportSize({ width: 800, height: 900 });
        await open(page);
        await page.evaluate(() => {
            const events: string[] = [];
            const start = performance.now();
            const describe = (node: Element | null) => (node ? `${node.nodeName.toLowerCase()}${node.id ? "#" + node.id : ""}${node.getAttribute("data-range-part") ? "[" + node.getAttribute("data-range-part") + "]" : ""}` : "none");
            const stamp = (what: string) => events.push(`${Math.round(performance.now() - start)}ms ${what}`);
            const hiddenFromAT = (node: Element) => !!node.closest('[inert], [aria-hidden="true"]');
            new MutationObserver((records) => {
                for (const record of records) {
                    for (const node of record.addedNodes) {
                        if (!(node instanceof Element)) continue;
                        const found = node.matches('[role="alert"]') ? node : node.querySelector('[role="alert"]');
                        if (found) stamp(`alert inserted; sheet open=${!!document.querySelector('[role="dialog"]')}; hidden from AT=${hiddenFromAT(found)}; focus on ${describe(document.activeElement)}`);
                    }
                    for (const node of record.removedNodes) {
                        if (node instanceof Element && (node.matches('[role="dialog"]') || node.querySelector('[role="dialog"]'))) stamp(`sheet removed; focus on ${describe(document.activeElement)}`);
                    }
                    if (record.type === "attributes") {
                        const target = record.target as Element;
                        stamp(`${record.attributeName} on ${describe(target)} is now ${target.getAttribute(record.attributeName!)}`);
                    }
                }
            }).observe(document.documentElement, { subtree: true, childList: true, attributes: true, attributeFilter: ["inert", "aria-hidden"] });
            (window as unknown as { __sheetLog: string[] }).__sheetLog = events;
        });
        const startButton = lab(page, "library").getByRole("combobox", { name: /^Startdatum/ });
        await startButton.click();
        await page.getByRole("dialog").locator('[data-date="2026-11-24"]').click();
        await expect(alert(page, "library")).toHaveCount(1);
        await page.waitForTimeout(500);
        const events = await page.evaluate(() => (window as unknown as { __sheetLog: string[] }).__sheetLog);
        test.info().annotations.push({ type: "order", description: events.join(" | ") });
        // At the end: the alert is reachable, nothing hides it, focus is back on the button that opened the sheet.
        const hidden = await alert(page, "library").evaluate((node) => !!node.closest('[inert], [aria-hidden="true"]'));
        expect(hidden, `the alert is hidden from assistive technology at the end: ${events.join(" | ")}`).toBe(false);
        await expect(startButton).toBeFocused();
    });
});

test.describe("read only and disabled", () => {
    test("read only is shown and sent; disabled is neither changeable nor sent", async ({ page }) => {
        await page.setViewportSize({ width: 800, height: 900 });
        await open(page);
        await expect(fromInput(page, "readonly")).toHaveJSProperty("readOnly", true);
        await expect(toInput(page, "readonly")).toHaveJSProperty("readOnly", true);
        await press(page, "readonly", "Send readonly").click();
        await expect(sent(page, "readonly")).toHaveText('{"readonly-from":"2026-10-06","readonly-to":"2026-10-20"}');
        await expect(fromInput(page, "disabled")).toBeDisabled();
        await expect(toInput(page, "disabled")).toBeDisabled();
        await press(page, "disabled", "Send disabled").click();
        await expect(sent(page, "disabled")).toHaveText("{}");
    });
});

test.describe("with a locale: the library's own picker, in Swedish", () => {
    test.beforeEach(async ({ page }) => {
        await page.setViewportSize({ width: 800, height: 900 });
        await open(page);
    });

    const trigger = (page: Page, name: string) => lab(page, "library").getByRole("combobox", { name: new RegExp(`^${name}`) });

    test("chooses both dates with the picker, and each choice is reported once with both dates", async ({ page }) => {
        await expect(trigger(page, "Startdatum")).toContainText("10 nov. 2026");
        await expect(trigger(page, "Slutdatum")).toContainText("20 nov. 2026");
        await trigger(page, "Slutdatum").click();
        const sheet = page.getByRole("dialog");
        await expect(sheet).toBeVisible();
        await sheet.locator('[data-date="2026-11-25"]').click();
        await expect(sheet).toBeHidden();
        await expect(values(page, "library")).toHaveText("2026-11-10|2026-11-25");
        await expect(trigger(page, "Slutdatum")).toBeFocused();
        await expect(changes(page, "library")).toHaveText("2026-11-10..2026-11-25");
        await trigger(page, "Startdatum").click();
        await page.getByRole("dialog").locator('[data-date="2026-11-03"]').click();
        await expect(values(page, "library")).toHaveText("2026-11-03|2026-11-25");
        await expect(changes(page, "library")).toHaveText("2026-11-10..2026-11-25 2026-11-03..2026-11-25");
        await press(page, "library", "Send library").click();
        await expect(sent(page, "library")).toHaveText('{"library-from":"2026-11-03","library-to":"2026-11-25"}');
    });

    test("chooses a date by keyboard: Enter opens the sheet, the arrows move by day and week, Enter chooses", async ({ page }) => {
        await trigger(page, "Slutdatum").focus();
        await page.keyboard.press("Enter");
        const sheet = page.getByRole("dialog");
        await expect(sheet).toBeVisible();
        // The sheet opens on the selected day: 20 November. A week on is the 27th, a day more the 28th.
        await expect(sheet.locator('[data-date="2026-11-20"]')).toBeFocused();
        await page.keyboard.press("ArrowDown");
        await page.keyboard.press("ArrowRight");
        await page.keyboard.press("Enter");
        await expect(sheet).toBeHidden();
        await expect(values(page, "library")).toHaveText("2026-11-10|2026-11-28");
        await expect(trigger(page, "Slutdatum")).toBeFocused();
    });

    test("moves the period later, then earlier, by picking: the end's calendar allows days before the start", async ({ page }) => {
        // Later: start past the old end, then the end.
        await trigger(page, "Startdatum").click();
        await page.getByRole("dialog").locator('[data-date="2026-11-24"]').click();
        await trigger(page, "Slutdatum").click();
        await page.getByRole("dialog").locator('[data-date="2026-11-30"]').click();
        await expect(values(page, "library")).toHaveText("2026-11-24|2026-11-30");
        // Earlier: end first, before the start, then the start.
        await trigger(page, "Slutdatum").click();
        const early = page.getByRole("dialog").locator('[data-date="2026-11-03"]');
        await expect(early).toBeEnabled();
        await early.click();
        await trigger(page, "Startdatum").click();
        await page.getByRole("dialog").locator('[data-date="2026-11-01"]').click();
        await expect(values(page, "library")).toHaveText("2026-11-01|2026-11-03");
        await page.waitForTimeout(1_200);
        await expect(alert(page, "library")).toHaveCount(0);
    });

    test("an end before the start is said in Swedish, once, without moving focus, and the form is held", async ({ page }) => {
        const edgeOf = (name: string) => trigger(page, name).evaluate((element) => getComputedStyle(element).borderTopColor);
        const normal = await edgeOf("Startdatum");
        await trigger(page, "Startdatum").click();
        await page.getByRole("dialog").locator('[data-date="2026-11-24"]').click();
        await expect(trigger(page, "Startdatum")).toBeFocused();
        await expect(alert(page, "library")).toHaveCount(1);
        await expect(alert(page, "library")).toContainText("Slutdatumet ligger före startdatumet.");
        await expect(trigger(page, "Startdatum")).toBeFocused();
        await expect(values(page, "library")).toHaveText("2026-11-24|2026-11-20");
        await press(page, "library", "Send library").click();
        await expect(count(page, "library")).toHaveText("0");
        await expect(alert(page, "library")).toHaveCount(1);
        // The edge colour is a transition (focus has just left the first button for Send): read both
        // once every transition on them has ended, not at two moments of one.
        for (const name of ["Startdatum", "Slutdatum"]) {
            await trigger(page, name).evaluate((element) =>
                Promise.all(element.getAnimations().map((animation) => animation.finished)),
            );
        }
        // The error edge is on what is shown, the two buttons, and not only on the hidden inputs.
        expect(await edgeOf("Startdatum")).not.toBe(normal);
        expect(await edgeOf("Slutdatum")).not.toBe(normal);
        expect(await edgeOf("Startdatum")).toBe(await edgeOf("Slutdatum"));
    });
});

test.describe("layout", () => {
    /*
     * The root is a fieldset, and it reset every margin (`m-0`) to take away
     * the 2px a browser puts at a fieldset's sides. That also took away the
     * space a parent gives its children with `space-y-*`, which is a margin
     * under each of them: the message of a period lay against the label of
     * the next field. Only the sides are reset now.
     */
    test("in a stack of fields the period keeps the space the stack puts under each field", async ({ page }) => {
        await gotoHydrated(page, "/chaos-lab/focus-first-invalid");
        const send = page.getByRole("button", { name: "Send", exact: true });
        await send.scrollIntoViewIfNeeded();
        await send.click();
        const period = page.getByRole("group", { name: /Period/ });
        await expect(period.getByRole("alert")).toHaveText("Check period.");
        const gaps = await period.evaluate((fieldset) => {
            const box = fieldset.getBoundingClientRect();
            const before = fieldset.previousElementSibling!.getBoundingClientRect();
            const after = fieldset.nextElementSibling!.getBoundingClientRect();
            const message = fieldset.querySelector('[role="alert"]')!.getBoundingClientRect();
            const style = getComputedStyle(fieldset);
            return {
                above: Math.round(box.top - before.bottom),
                below: Math.round(after.top - box.bottom),
                underMessage: Math.round(after.top - message.bottom),
                sides: [style.marginLeft, style.marginRight],
            };
        });
        expect(gaps.above).toBeGreaterThanOrEqual(16);
        expect(gaps.below).toBe(gaps.above);
        expect(gaps.underMessage).toBe(gaps.above);
        expect(gaps.sides).toEqual(["0px", "0px"]);
    });

    test("side by side where there is room, the first at the inline start; one above the other where there is not", async ({ page }) => {
        await page.setViewportSize({ width: 800, height: 900 });
        await open(page);
        const wide = { from: await box(fromInput(page, "native")), to: await box(toInput(page, "native")) };
        expect(Math.abs(wide.from.y - wide.to.y)).toBeLessThan(2);
        expect(wide.from.x).toBeLessThan(wide.to.x);

        // RTL: the same order, mirrored. The start is at the right.
        await page.evaluate(() => document.documentElement.setAttribute("dir", "rtl"));
        const rtl = { from: await box(fromInput(page, "native")), to: await box(toInput(page, "native")) };
        expect(Math.abs(rtl.from.y - rtl.to.y)).toBeLessThan(2);
        expect(rtl.from.x).toBeGreaterThan(rtl.to.x);
        await page.evaluate(() => document.documentElement.removeAttribute("dir"));

        await page.setViewportSize({ width: 360, height: 900 });
        const narrow = { from: await box(fromInput(page, "native")), to: await box(toInput(page, "native")) };
        expect(narrow.to.y).toBeGreaterThan(narrow.from.y + narrow.from.height - 1);
        expect(Math.abs(narrow.from.x - narrow.to.x)).toBeLessThan(2);
    });

    test("RTL stacks start above end as well", async ({ page }) => {
        await page.setViewportSize({ width: 360, height: 900 });
        await open(page);
        await page.evaluate(() => document.documentElement.setAttribute("dir", "rtl"));
        const from = await box(fromInput(page, "native"));
        const to = await box(toInput(page, "native"));
        expect(to.y).toBeGreaterThan(from.y + from.height - 1);
    });

    for (const id of ["native", "library"] as const) {
        for (const percent of [100, 200]) {
            test(`${id}: nothing runs off the side at 320px with the text at ${percent}%`, async ({ page }) => {
                await page.setViewportSize({ width: 320, height: 800 });
                await open(page);
                await page.evaluate((value) => (document.documentElement.style.fontSize = `${value}%`), percent);
                // Reversed, so the message is in the layout too.
                await press(page, id, `Reverse ${id} from outside`).click();
                await expect(alert(page, id)).toHaveCount(1);
                const metrics = await page.evaluate(() => ({
                    scroll: document.documentElement.scrollWidth,
                    client: document.documentElement.clientWidth,
                }));
                expect(metrics.scroll, `MEASURED ${id} ${percent}%: page ${metrics.scroll} of ${metrics.client}`).toBeLessThanOrEqual(metrics.client);
                const group = await box(lab(page, id).getByRole("group"));
                expect(group.x).toBeGreaterThanOrEqual(0);
                expect(group.x + group.width).toBeLessThanOrEqual(320 + 0.5);
                for (const part of ["start", "end"]) {
                    const shown =
                        id === "library"
                            ? lab(page, id).getByRole("combobox", { name: part === "start" ? /^Startdatum/ : /^Slutdatum/ })
                            : lab(page, id).locator(`[data-range-part="${part}"]`);
                    const rect = await box(shown);
                    expect(rect.x + rect.width, `${part} reaches ${rect.x + rect.width}px`).toBeLessThanOrEqual(320 + 0.5);
                }
                // Stacked, and the message under both.
                const from = await box(id === "library" ? lab(page, id).getByRole("combobox", { name: /^Startdatum/ }) : fromInput(page, id));
                const to = await box(id === "library" ? lab(page, id).getByRole("combobox", { name: /^Slutdatum/ }) : toInput(page, id));
                expect(to.y).toBeGreaterThan(from.y + from.height - 1);
                const message = await box(alert(page, id));
                expect(message.y).toBeGreaterThan(to.y + to.height - 1);
                expect(message.x + message.width).toBeLessThanOrEqual(320 + 0.5);
            });
        }
    }
});
