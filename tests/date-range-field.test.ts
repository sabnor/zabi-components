import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/svelte";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { TOUCH_WAIT } from "../src/components/util/press-guard";
import DateRangeHarness from "./fixtures/DateRangeHarness.svelte";
import ZabiStringsHarness from "./fixtures/ZabiStringsHarness.svelte";

/**
 * DateRangeField: a fieldset around two DateFields. jsdom's constraint
 * validation is a stand-in (see playwright/date-range-field.spec.ts for the
 * real browser's), so what is asserted here is what the component sets, not
 * what a browser then does with it.
 */

const prototype = HTMLInputElement.prototype as { showPicker?: () => void };

beforeEach(() => {
    delete prototype.showPicker;
});

afterEach(() => {
    cleanup();
    vi.useRealTimers();
    vi.restoreAllMocks();
});

const state = () => screen.getByTestId("state").textContent!;
const fieldset = () => document.querySelector("fieldset")!;
const startInput = () => document.querySelector<HTMLInputElement>('input[data-range-part="start"]')!;
const endInput = () => document.querySelector<HTMLInputElement>('input[data-range-part="end"]')!;
const alerts = () => document.querySelectorAll('[role="alert"]');
const REVERSED = { initialStart: "2026-10-20", initialEnd: "2026-10-06" };
const SAID = "The end date is before the start date. Choose an end date on or after the start date, or an earlier start date.";

async function typeDate(input: HTMLInputElement, value: string) {
    await fireEvent.input(input, { target: { value } });
    await fireEvent.change(input);
}

describe("the group", () => {
    it("is a fieldset named by its legend, around two labelled date inputs", () => {
        render(DateRangeHarness, { props: { initialStart: "2026-10-06", initialEnd: "2026-10-20" } });
        const legend = fieldset().querySelector("legend")!;
        expect(legend.textContent).toBe("Report period");
        expect(screen.getByRole("group", { name: "Report period" })).toBe(fieldset());
        expect(startInput().type).toBe("date");
        expect(endInput().type).toBe("date");
        expect(screen.getByLabelText("Start date")).toBe(startInput());
        expect(screen.getByLabelText("End date")).toBe(endInput());
        expect(document.querySelector(`label[for="${startInput().id}"]`)?.textContent).toBe("Start date");
        expect(startInput().id).not.toBe(endInput().id);
        expect(startInput().value).toBe("2026-10-06");
        expect(endInput().value).toBe("2026-10-20");
    });

    it("submits the two dates under two names, as ISO strings", async () => {
        const onsubmitted = vi.fn();
        render(DateRangeHarness, { props: { initialStart: "2026-10-06", initialEnd: "2026-10-20", onsubmitted } });
        expect(startInput().name).toBe("from");
        expect(endInput().name).toBe("to");
        await userEvent.click(screen.getByRole("button", { name: "Send" }));
        expect(onsubmitted).toHaveBeenCalledWith({ from: "2026-10-06", to: "2026-10-20" });
    });

    it("an open range is empty strings for what is not chosen", async () => {
        const onsubmitted = vi.fn();
        render(DateRangeHarness, { props: { initialStart: "2026-10-06", onsubmitted } });
        expect(state()).toBe("2026-10-06|");
        expect(endInput().required).toBe(false);
        await userEvent.click(screen.getByRole("button", { name: "Send" }));
        expect(onsubmitted).toHaveBeenCalledWith({ from: "2026-10-06", to: "" });
        expect(alerts()).toHaveLength(0);
    });

    it("binds both ways, and a parent that hands back undefined gets empty strings", async () => {
        render(DateRangeHarness, { props: { initialStart: "2026-10-06", initialEnd: "2026-10-20" } });
        await typeDate(startInput(), "2026-10-07");
        await typeDate(endInput(), "2026-10-21");
        expect(state()).toBe("2026-10-07|2026-10-21");
        await userEvent.click(screen.getByTestId("outside"));
        expect(startInput().value).toBe("2026-11-02");
        expect(endInput().value).toBe("2026-11-09");
        await userEvent.click(screen.getByTestId("outside-undefined"));
        await waitFor(() => expect(state()).toBe("|"));
        expect(startInput().value).toBe("");
        expect(endInput().value).toBe("");
    });

    it("passes the outer limits to both fields and links neither to the other", () => {
        render(DateRangeHarness, { props: { ...REVERSED, min: "2026-01-01", max: "2026-12-31" } });
        for (const input of [startInput(), endInput()]) {
            expect(input.min).toBe("2026-01-01");
            expect(input.max).toBe("2026-12-31");
        }
    });

    it("has no limits unless given: the other date's is never one", () => {
        render(DateRangeHarness, { props: { initialStart: "2026-10-06", initialEnd: "2026-10-20" } });
        for (const input of [startInput(), endInput()]) {
            expect(input.hasAttribute("min")).toBe(false);
            expect(input.hasAttribute("max")).toBe(false);
        }
    });

    it("required, disabled and readonly reach both fields", () => {
        render(DateRangeHarness, { props: { required: true, readonly: true } });
        for (const input of [startInput(), endInput()]) {
            expect(input.required).toBe(true);
            expect(input.readOnly).toBe(true);
            expect(input.getAttribute("aria-required")).toBe("true");
        }
        cleanup();
        render(DateRangeHarness, { props: { disabled: true } });
        expect(startInput().disabled).toBe(true);
        expect(endInput().disabled).toBe(true);
    });

    it("hideLabel keeps the legend as the group's name without drawing it", () => {
        render(DateRangeHarness, { props: { hideLabel: true } });
        expect(fieldset().querySelector("legend")!.className).toContain("sr-only");
        expect(screen.getByRole("group", { name: "Report period" })).toBe(fieldset());
    });

    it("wraps two dates of 12rem, so they stack where there is no room and sooner at larger text; no container query", () => {
        render(DateRangeHarness, {});
        const row = fieldset().querySelector(".flex-wrap")!;
        expect(row.className).toContain("flex");
        for (const part of ["start", "end"]) {
            const cell = fieldset().querySelector(`[data-range-part="${part}"]`)!.closest(".flex-wrap > div")!;
            expect(cell.className).toContain("min-w-0");
            expect(cell.className).toContain("flex-[1_1_12rem]");
        }
        expect(fieldset().outerHTML).not.toContain("@container");
        // A fieldset's own minimum width is its content's: the box would not shrink below it.
        expect(fieldset().className).toContain("min-w-0");
        expect(fieldset().className).not.toMatch(/max-w-/);
    });
});

describe("the hint", () => {
    it("describes the group once, and neither field: nothing is read twice", () => {
        render(DateRangeHarness, { props: { hint: "Reports cover whole days." } });
        const hint = screen.getByText("Reports cover whole days.");
        expect(fieldset().getAttribute("aria-describedby")).toBe(hint.id);
        // The start field repeats it as a safety for assistive technology that does not read a group's
        // description on entering it; the end field does not, so tabbing in reads it at most once.
        expect(startInput().getAttribute("aria-describedby")).toBe(hint.id);
        expect(endInput().hasAttribute("aria-describedby")).toBe(false);
    });

    it("comes after the app's own descriptions of the group, and is the same with a locale", async () => {
        render(DateRangeHarness, { props: { hint: "Whole days.", describedBy: "outside-note", locale: "sv" } });
        const hint = screen.getByText("Whole days.");
        expect(fieldset().getAttribute("aria-describedby")).toBe(`outside-note ${hint.id}`);
        await waitFor(() => expect(document.querySelectorAll('button[aria-haspopup="dialog"]')).toHaveLength(2));
        const [startButton, endButton] = document.querySelectorAll('button[aria-haspopup="dialog"]');
        expect(startButton.getAttribute("aria-describedby")).toBe(hint.id);
        expect(endButton.hasAttribute("aria-describedby")).toBe(false);
    });

    it("the message is still described to the fields it concerns, not the group", () => {
        render(DateRangeHarness, { props: { hint: "Whole days.", ...REVERSED } });
        const hint = screen.getByText("Whole days.");
        expect(fieldset().getAttribute("aria-describedby")).toBe(hint.id);
        expect(startInput().getAttribute("aria-describedby")).toBe(`${hint.id} ${alerts()[0].id}`);
        expect(endInput().getAttribute("aria-describedby")).toBe(alerts()[0].id);
    });
});

describe("the required marker", () => {
    it("is on the legend, not said in its name, and the fields' own markers are not drawn", () => {
        render(DateRangeHarness, { props: { required: true } });
        const legend = fieldset().querySelector("legend")!;
        expect(legend.className).toContain("after:content-['*'_/_'']");
        expect(legend.textContent).toBe("Report period");
        expect(fieldset().className).toContain("[&_label]:after:hidden");
        expect(screen.getByRole("group", { name: "Report period" })).toBe(fieldset());
        expect(startInput().required).toBe(true);
        expect(endInput().required).toBe(true);
    });

    it("is not drawn without required, and the fields keep theirs when the legend is hidden", () => {
        render(DateRangeHarness, {});
        expect(fieldset().querySelector("legend")!.className).not.toContain("after:content");
        expect(fieldset().className).not.toContain("after:hidden");
        cleanup();
        render(DateRangeHarness, { props: { required: true, hideLabel: true } });
        expect(fieldset().className).not.toContain("after:hidden");
    });

    it("is the same with a locale, whose buttons have no marker of their own", async () => {
        render(DateRangeHarness, { props: { required: true, locale: "sv" } });
        await waitFor(() => expect(document.querySelectorAll('button[aria-haspopup="dialog"]')).toHaveLength(2));
        expect(fieldset().querySelector("legend")!.className).toContain("after:content-['*'_/_'']");
    });
});

describe("an end before the start", () => {
    it("is not said while focus is in the group, so a year being typed does not flash an error", async () => {
        render(DateRangeHarness, { props: { initialStart: "2026-10-20", initialEnd: "2026-10-21" } });
        endInput().focus();
        for (const typed of ["0002-10-21", "0020-10-21", "0202-10-21"]) {
            await fireEvent.input(endInput(), { target: { value: typed } });
            await fireEvent.change(endInput());
            // Held by the browser all along, said by nothing.
            expect(endInput().validity.customError).toBe(true);
            expect(alerts()).toHaveLength(0);
        }
        await fireEvent.input(endInput(), { target: { value: "2026-10-21" } });
        expect(alerts()).toHaveLength(0);
        expect(endInput().validity.customError).toBe(false);
        // However slowly: no timer decides.
        await new Promise((resolve) => setTimeout(resolve, 900));
        expect(alerts()).toHaveLength(0);
    });

    it("is said once, naming the problem and how to fix it, when focus leaves the group", async () => {
        render(DateRangeHarness, { props: { initialStart: "2026-10-06", initialEnd: "2026-10-20" } });
        endInput().focus();
        await fireEvent.input(endInput(), { target: { value: "2026-10-01" } });
        expect(alerts()).toHaveLength(0);
        await fireEvent.focusOut(endInput(), { relatedTarget: screen.getByRole("button", { name: "Send" }) });
        expect(alerts()).toHaveLength(1);
        expect(alerts()[0].textContent!.trim()).toBe(SAID);
        expect(alerts()[0].textContent).toMatch(/before/);
        expect(alerts()[0].textContent).toMatch(/Choose/);
    });

    it("is said at once when the app sets it while focus is elsewhere", async () => {
        render(DateRangeHarness, { props: { initialStart: "2026-10-06", initialEnd: "2026-10-20" } });
        await userEvent.click(screen.getByTestId("reverse-outside"));
        await waitFor(() => expect(alerts()).toHaveLength(1));
    });

    it("is said at once when the server rendered the range reversed", () => {
        render(DateRangeHarness, { props: REVERSED });
        expect(alerts()).toHaveLength(1);
        expect(alerts()[0].textContent!.trim()).toBe(SAID);
    });

    it("marks both fields invalid and is described to both, not to the group, once", () => {
        render(DateRangeHarness, { props: { ...REVERSED, hint: "A hint." } });
        const message = alerts()[0];
        const hint = screen.getByText("A hint.");
        expect(startInput().getAttribute("aria-invalid")).toBe("true");
        expect(endInput().getAttribute("aria-invalid")).toBe("true");
        expect(startInput().getAttribute("aria-describedby")).toBe(`${hint.id} ${message.id}`);
        expect(endInput().getAttribute("aria-describedby")).toBe(message.id);
        // The hint is the group's, and the start field's as a safety; not the end's.
        expect(fieldset().getAttribute("aria-describedby")).toBe(hint.id);
        // One announcement: the live region is the message.
        expect(document.querySelectorAll("[aria-live]")).toHaveLength(1);
    });

    it("never swaps, clears or changes what was entered", async () => {
        const onrangechange = vi.fn();
        render(DateRangeHarness, { props: { ...REVERSED, onrangechange } });
        expect(state()).toBe("2026-10-20|2026-10-06");
        await userEvent.click(screen.getByRole("button", { name: "Send" }));
        expect(state()).toBe("2026-10-20|2026-10-06");
        expect(onrangechange).not.toHaveBeenCalled();
    });

    it("stops the form being sent: the end field's own validity says the same words", () => {
        render(DateRangeHarness, { props: REVERSED });
        expect(endInput().validationMessage).toBe(SAID);
        expect(endInput().validity.customError).toBe(true);
        expect(startInput().validity.customError).toBe(false);
    });

    it("goes when either date is fixed, in either direction", async () => {
        render(DateRangeHarness, { props: REVERSED });
        await typeDate(startInput(), "2026-10-01");
        await waitFor(() => expect(alerts()).toHaveLength(0));
        expect(endInput().validationMessage).toBe("");
        expect(startInput().hasAttribute("aria-invalid")).toBe(false);
        expect(endInput().hasAttribute("aria-invalid")).toBe(false);
        await typeDate(startInput(), "2026-10-20");
        await waitFor(() => expect(endInput().validationMessage).toBe(SAID));
        await typeDate(endInput(), "2026-10-25");
        await waitFor(() => expect(alerts()).toHaveLength(0));
        expect(endInput().validationMessage).toBe("");
    });

    it("is not an error for the same day, an open range or an empty one", () => {
        for (const props of [
            { initialStart: "2026-10-06", initialEnd: "2026-10-06" },
            { initialStart: "2026-10-06" },
            { initialEnd: "2026-10-06" },
            {},
        ]) {
            render(DateRangeHarness, { props });
            expect(alerts()).toHaveLength(0);
            expect(endInput().validity.customError).toBe(false);
            expect(startInput().hasAttribute("aria-invalid")).toBe(false);
            cleanup();
        }
    });

    it("does not trap a period that is moved later or earlier, whichever date is changed first", async () => {
        render(DateRangeHarness, { props: { initialStart: "2026-10-06", initialEnd: "2026-10-20", min: "2026-01-01", max: "2026-12-31" } });
        await typeDate(startInput(), "2026-11-03");
        expect(state()).toBe("2026-11-03|2026-10-20");
        await typeDate(endInput(), "2026-11-17");
        expect(state()).toBe("2026-11-03|2026-11-17");
        await typeDate(endInput(), "2026-09-15");
        expect(state()).toBe("2026-11-03|2026-09-15");
        await typeDate(startInput(), "2026-09-01");
        expect(state()).toBe("2026-09-01|2026-09-15");
        expect(startInput().max).toBe("2026-12-31");
        expect(endInput().min).toBe("2026-01-01");
    });

    it("does not move focus when it is said", async () => {
        render(DateRangeHarness, { props: { initialStart: "2026-10-06", initialEnd: "2026-10-20" } });
        endInput().focus();
        await fireEvent.input(endInput(), { target: { value: "2026-10-01" } });
        await fireEvent.focusOut(endInput(), { relatedTarget: screen.getByRole("button", { name: "Send" }) });
        expect(alerts()).toHaveLength(1);
        expect(document.activeElement).toBe(endInput());
    });

    it("is not said when focus moves inside the group", async () => {
        render(DateRangeHarness, { props: { initialStart: "2026-10-06", initialEnd: "2026-10-20" } });
        endInput().focus();
        await fireEvent.input(endInput(), { target: { value: "2026-10-01" } });
        await fireEvent.focusOut(endInput(), { relatedTarget: startInput() });
        expect(alerts()).toHaveLength(0);
    });

    it("is not said when the window or tab loses focus", async () => {
        render(DateRangeHarness, { props: { initialStart: "2026-10-06", initialEnd: "2026-10-20" } });
        endInput().focus();
        await fireEvent.input(endInput(), { target: { value: "2026-10-01" } });
        vi.spyOn(document, "hasFocus").mockReturnValue(false);
        await fireEvent.focusOut(endInput(), { relatedTarget: null });
        expect(alerts()).toHaveLength(0);
        vi.spyOn(document, "hasFocus").mockReturnValue(true);
        await fireEvent.focusOut(endInput(), { relatedTarget: null });
        expect(alerts()).toHaveLength(1);
    });

    it("is said when the browser refuses to send the form because of it, without cancelling anything", async () => {
        render(DateRangeHarness, { props: { initialStart: "2026-10-06", initialEnd: "2026-10-20" } });
        endInput().focus();
        await fireEvent.input(endInput(), { target: { value: "2026-10-01" } });
        expect(alerts()).toHaveLength(0);
        const invalid = new Event("invalid", { cancelable: true });
        await fireEvent(endInput(), invalid);
        expect(alerts()).toHaveLength(1);
        expect(invalid.defaultPrevented).toBe(false);
        expect(document.activeElement).toBe(endInput());
    });
});

describe("leaving the group by a press (util/press-guard.ts)", () => {
    function pointer(type: string, init: { kind?: string; buttons?: number } = {}) {
        const event = new Event(type, { bubbles: true, cancelable: true });
        Object.defineProperties(event, {
            pointerId: { value: 1 },
            pointerType: { value: init.kind ?? "mouse" },
            buttons: { value: init.buttons ?? 0 },
            button: { value: 0 },
        });
        document.body.dispatchEvent(event);
    }
    const task = () => vi.advanceTimersByTimeAsync(0);
    const send = () => screen.getByRole("button", { name: "Send" });

    /** Reversed by typing, focus in the group, nothing said; then a mouse press on Send takes focus away. */
    async function pressedAway(props: Record<string, unknown> = {}) {
        const view = render(DateRangeHarness, { props: { initialStart: "2026-10-06", initialEnd: "2026-10-20", ...props } });
        endInput().focus();
        await fireEvent.input(endInput(), { target: { value: "2026-10-01" } });
        expect(alerts()).toHaveLength(0);
        pointer("pointerdown");
        send().focus();
        await fireEvent.focusOut(endInput(), { relatedTarget: send() });
        return view;
    }

    beforeEach(() => vi.useFakeTimers({ toFake: ["setTimeout", "clearTimeout"] }));

    it("says nothing while the press goes on, and says it once the press is over", async () => {
        await pressedAway();
        expect(alerts()).toHaveLength(0);
        pointer("pointerup");
        document.body.dispatchEvent(new Event("click", { bubbles: true }));
        expect(alerts()).toHaveLength(0);
        await task();
        expect(alerts()).toHaveLength(1);
    });

    it("the browser's hold on the form never waits", async () => {
        await pressedAway();
        expect(endInput().validity.customError).toBe(true);
        expect(endInput().validationMessage).toBe(SAID);
    });

    it("a touch is waited for until its click, and not for ever if none comes", async () => {
        render(DateRangeHarness, { props: { initialStart: "2026-10-06", initialEnd: "2026-10-20" } });
        endInput().focus();
        await fireEvent.input(endInput(), { target: { value: "2026-10-01" } });
        pointer("pointerdown", { kind: "touch" });
        pointer("pointerup", { kind: "touch" });
        send().focus();
        await fireEvent.focusOut(endInput(), { relatedTarget: send() });
        await task();
        expect(alerts()).toHaveLength(0);
        await vi.advanceTimersByTimeAsync(TOUCH_WAIT + 100);
        expect(alerts()).toHaveLength(1);
    });

    it("is not said if the dates were corrected while waiting", async () => {
        await pressedAway();
        await fireEvent.input(endInput(), { target: { value: "2026-10-25" } });
        pointer("pointerup");
        await task();
        await vi.advanceTimersByTimeAsync(1000);
        expect(alerts()).toHaveLength(0);
    });

    it("is not said if focus is back in the group when the press is over", async () => {
        await pressedAway();
        endInput().focus();
        pointer("pointerup");
        await task();
        expect(alerts()).toHaveLength(0);
        // And it is said at the next time the group is left.
        send().focus();
        await fireEvent.focusOut(endInput(), { relatedTarget: send() });
        expect(alerts()).toHaveLength(1);
    });

    it("is not said if a form reset came while waiting: it was about dates that are gone", async () => {
        render(DateRangeHarness, { props: { initialStart: "2026-10-06", initialEnd: "2026-10-20" } });
        endInput().focus();
        await fireEvent.input(endInput(), { target: { value: "2026-10-01" } });
        pointer("pointerdown");
        screen.getByRole("button", { name: "Reset" }).focus();
        await fireEvent.focusOut(endInput(), { relatedTarget: screen.getByRole("button", { name: "Reset" }) });
        document.querySelector("form")!.dispatchEvent(new Event("reset", { bubbles: true, cancelable: true }));
        pointer("pointerup");
        await task();
        await vi.advanceTimersByTimeAsync(1000);
        expect(alerts()).toHaveLength(0);
    });

    it("is not said if the group was made disabled or read only while waiting", async () => {
        for (const change of [{ disabled: true }, { readonly: true }]) {
            const view = await pressedAway();
            await view.rerender({ initialStart: "2026-10-06", initialEnd: "2026-10-20", ...change });
            pointer("pointerup");
            await task();
            expect(alerts(), JSON.stringify(change)).toHaveLength(0);
            cleanup();
        }
    });

    it("nothing is said, and nothing is left running, when the group goes while waiting", async () => {
        const view = await pressedAway();
        const before = vi.getTimerCount();
        view.unmount();
        expect(vi.getTimerCount()).toBeLessThanOrEqual(before);
        pointer("pointerup");
        await task();
        await vi.advanceTimersByTimeAsync(1000);
        expect(document.querySelectorAll('[role="alert"]')).toHaveLength(0);
        // A new one, mounted again, is not held up by the old press.
        render(DateRangeHarness, { props: REVERSED });
        expect(alerts()).toHaveLength(1);
    });

    it("a failed submit says it at once, even during a press", async () => {
        await pressedAway();
        await fireEvent(endInput(), new Event("invalid"));
        expect(alerts()).toHaveLength(1);
    });

    it("a change from the app while focus is elsewhere says it at once, even during a press", async () => {
        render(DateRangeHarness, { props: { initialStart: "2026-10-06", initialEnd: "2026-10-20" } });
        pointer("pointerdown");
        await fireEvent.click(screen.getByTestId("reverse-outside"));
        await waitFor(() => expect(alerts()).toHaveLength(1));
    });

    it("a window that loses focus ends the press, and the message follows; a switch of tab with focus in the group says nothing", async () => {
        await pressedAway();
        window.dispatchEvent(new Event("blur"));
        await task();
        expect(alerts()).toHaveLength(1);
        cleanup();
        render(DateRangeHarness, { props: { initialStart: "2026-10-06", initialEnd: "2026-10-20" } });
        endInput().focus();
        await fireEvent.input(endInput(), { target: { value: "2026-10-01" } });
        vi.spyOn(document, "hasFocus").mockReturnValue(false);
        await fireEvent.focusOut(endInput(), { relatedTarget: null });
        window.dispatchEvent(new Event("blur"));
        await task();
        expect(alerts()).toHaveLength(0);
    });

    it("an old press does not hold up a later Tab", async () => {
        render(DateRangeHarness, { props: { initialStart: "2026-10-06", initialEnd: "2026-10-20" } });
        // A press that ended earlier.
        pointer("pointerdown");
        pointer("pointerup");
        await task();
        endInput().focus();
        await fireEvent.input(endInput(), { target: { value: "2026-10-01" } });
        await fireEvent.focusOut(endInput(), { relatedTarget: send() });
        expect(alerts()).toHaveLength(1);
    });
});

describe("a reset pressed while the message waits for the press", () => {
    function pointer(type: string) {
        const event = new Event(type, { bubbles: true, cancelable: true });
        Object.defineProperties(event, {
            pointerId: { value: 1 },
            pointerType: { value: "mouse" },
            buttons: { value: 0 },
            button: { value: 0 },
        });
        document.body.dispatchEvent(event);
    }
    const task = () => vi.advanceTimersByTimeAsync(0);
    const resetButton = () => screen.getByRole("button", { name: "Reset" });
    const form = () => document.querySelector("form")!;

    /** Reversed by typing, then Reset pressed with a mouse: focus has left, the message waits, the click has not come. */
    async function pressingReset() {
        render(DateRangeHarness, { props: { initialStart: "2026-10-06", initialEnd: "2026-10-20" } });
        endInput().focus();
        await fireEvent.input(endInput(), { target: { value: "2026-10-01" } });
        pointer("pointerdown");
        resetButton().focus();
        await fireEvent.focusOut(endInput(), { relatedTarget: resetButton() });
        // The setup worked: reversed, the message is waiting, nothing is said before the click.
        expect(endInput().validity.customError).toBe(true);
        expect(alerts()).toHaveLength(0);
    }

    /** The release, the click and what the click does: the form's `reset` event. */
    function releaseAndReset() {
        pointer("pointerup");
        document.body.dispatchEvent(new Event("click", { bubbles: true }));
        const reset = new Event("reset", { bubbles: true, cancelable: true });
        form().dispatchEvent(reset);
        return reset;
    }

    beforeEach(() => vi.useFakeTimers({ toFake: ["setTimeout", "clearTimeout"] }));

    it("cancelled early: nothing is said before the click, and after it the message is said, for the dates that stayed", async () => {
        await pressingReset();
        const cancel = (event: Event) => event.preventDefault();
        window.addEventListener("reset", cancel, true);
        const reset = releaseAndReset();
        window.removeEventListener("reset", cancel, true);
        // The reset was sent and cancelled; the message has not appeared yet, as nothing has run after the click.
        expect(reset.defaultPrevented).toBe(true);
        expect(alerts()).toHaveLength(0);
        await task();
        await task();
        expect(state()).toBe("2026-10-06|2026-10-01");
        expect(alerts()).toHaveLength(1);
        expect(endInput().validity.customError).toBe(true);
    });

    it("cancelled late, the dates emptied by something that could not wait: no message about a range that is no longer reversed", async () => {
        await pressingReset();
        const cancel = (event: Event) => event.preventDefault();
        window.addEventListener("reset", cancel);
        const reset = releaseAndReset();
        window.removeEventListener("reset", cancel);
        expect(reset.defaultPrevented).toBe(true);
        // Svelte, looking in a microtask between the listeners, had emptied the bound dates.
        await fireEvent.input(startInput(), { target: { value: "" } });
        await fireEvent.input(endInput(), { target: { value: "" } });
        await task();
        await task();
        expect(alerts()).toHaveLength(0);
        expect(endInput().validity.customError).toBe(false);
    });

    it("cancelled, then the group disabled before the task: nothing is said", async () => {
        const view = render(DateRangeHarness, { props: { initialStart: "2026-10-06", initialEnd: "2026-10-20" } });
        endInput().focus();
        await fireEvent.input(endInput(), { target: { value: "2026-10-01" } });
        pointer("pointerdown");
        resetButton().focus();
        await fireEvent.focusOut(endInput(), { relatedTarget: resetButton() });
        const cancel = (event: Event) => event.preventDefault();
        window.addEventListener("reset", cancel, true);
        releaseAndReset();
        window.removeEventListener("reset", cancel, true);
        await view.rerender({ initialStart: "2026-10-06", initialEnd: "2026-10-20", disabled: true });
        await task();
        await task();
        expect(alerts()).toHaveLength(0);
    });

    it("cancelled, and the group gone before the task: nothing is said and nothing is left", async () => {
        await pressingReset();
        const cancel = (event: Event) => event.preventDefault();
        window.addEventListener("reset", cancel, true);
        releaseAndReset();
        window.removeEventListener("reset", cancel, true);
        cleanup();
        await task();
        await task();
        expect(document.querySelectorAll('[role="alert"]')).toHaveLength(0);
        expect(vi.getTimerCount()).toBe(0);
    });

    it("two resets in a row, both cancelled: one decision is left, the last one's, and it says the message once", async () => {
        await pressingReset();
        const cancel = (event: Event) => event.preventDefault();
        window.addEventListener("reset", cancel, true);
        releaseAndReset();
        const afterFirst = vi.getTimerCount();
        form().dispatchEvent(new Event("reset", { bubbles: true, cancelable: true }));
        window.removeEventListener("reset", cancel, true);
        // The first one's timer was replaced, not added to.
        expect(vi.getTimerCount()).toBe(afterFirst);
        await task();
        await task();
        expect(alerts()).toHaveLength(1);
        expect(vi.getTimerCount()).toBe(0);
    });

    it("two resets in a row, the first cancelled and the second not: the second decides and nothing is said", async () => {
        await pressingReset();
        const cancel = (event: Event) => event.preventDefault();
        window.addEventListener("reset", cancel, true);
        releaseAndReset();
        window.removeEventListener("reset", cancel, true);
        const afterFirst = vi.getTimerCount();
        form().dispatchEvent(new Event("reset", { bubbles: true, cancelable: true }));
        expect(vi.getTimerCount()).toBe(afterFirst);
        await fireEvent.input(startInput(), { target: { value: "" } });
        await fireEvent.input(endInput(), { target: { value: "" } });
        await task();
        await task();
        expect(alerts()).toHaveLength(0);
        expect(endInput().validity.customError).toBe(false);
    });

    it("cancelled, and focus is back in the group before the task runs: it waits for the next time the group is left", async () => {
        await pressingReset();
        const cancel = (event: Event) => event.preventDefault();
        window.addEventListener("reset", cancel, true);
        releaseAndReset();
        window.removeEventListener("reset", cancel, true);
        endInput().focus();
        await task();
        await task();
        expect(alerts()).toHaveLength(0);
        resetButton().focus();
        await fireEvent.focusOut(endInput(), { relatedTarget: resetButton() });
        expect(alerts()).toHaveLength(1);
    });

    it("not cancelled: no old message, however the dates are after it", async () => {
        await pressingReset();
        releaseAndReset();
        await fireEvent.input(startInput(), { target: { value: "" } });
        await fireEvent.input(endInput(), { target: { value: "" } });
        await task();
        await task();
        expect(alerts()).toHaveLength(0);
        expect(endInput().validity.customError).toBe(false);
    });

    it("not cancelled, and the dates are reversed again after it: the usual rules, said at once (focus is outside)", async () => {
        await pressingReset();
        releaseAndReset();
        // Past the microtask in which Svelte puts its bound dates back, and the task that decides.
        await task();
        await task();
        // The reset puts back a reversed pair (a default that is reversed).
        await fireEvent.input(startInput(), { target: { value: "2026-12-20" } });
        await fireEvent.input(endInput(), { target: { value: "2026-12-10" } });
        await task();
        await task();
        expect(alerts()).toHaveLength(1);
    });
});

describe("required is said once, by the fields, in every mode", () => {
    const buttons = () => [...document.querySelectorAll<HTMLButtonElement>('button[aria-haspopup="dialog"]')];

    it("the legend is the group's name alone, whatever the mode", async () => {
        render(DateRangeHarness, { props: { required: true } });
        expect(screen.getByRole("group", { name: "Report period" })).toBe(fieldset());
        expect(fieldset().querySelector("legend .sr-only")).toBeNull();
        cleanup();
        render(DateRangeHarness, { props: { required: true, locale: "sv" } });
        await waitFor(() => expect(buttons()).toHaveLength(2));
        expect(screen.getByRole("group", { name: "Report period" })).toBe(fieldset());
        expect(fieldset().querySelector("legend .sr-only")).toBeNull();
    });

    it("native inputs say it themselves", () => {
        render(DateRangeHarness, { props: { required: true } });
        expect(screen.getByLabelText("Start date")).toHaveProperty("required", true);
    });

    it("the library's controls say it, each with aria-required, so a field reached directly says it too", async () => {
        render(DateRangeHarness, { props: { required: true, locale: "sv" } });
        await waitFor(() => expect(buttons()).toHaveLength(2));
        // Each is a combobox named by its label; the word is not in a name.
        expect(screen.getByRole("combobox", { name: "Start date" })).toBe(buttons()[0]);
        expect(screen.getByRole("combobox", { name: "End date" })).toBe(buttons()[1]);
        for (const button of buttons()) expect(button.getAttribute("aria-required")).toBe("true");
        expect(document.body.textContent).not.toContain("(required)");
        expect(screen.queryAllByRole("textbox")).toHaveLength(0);
        for (const input of [startInput(), endInput()]) expect(input.getAttribute("aria-hidden")).toBe("true");
    });

    it("so do the controls of the platform's own picker, where there is one", async () => {
        prototype.showPicker = vi.fn();
        render(DateRangeHarness, { props: { required: true, locale: "sv", picker: "native" } });
        await waitFor(() => expect(buttons()).toHaveLength(2));
        for (const button of buttons()) expect(button.getAttribute("aria-required")).toBe("true");
        expect(fieldset().querySelector("legend .sr-only")).toBeNull();
    });

    it("where the platform's picker is missing the native inputs are what is there, and say it", async () => {
        render(DateRangeHarness, { props: { required: true, locale: "sv", picker: "native" } });
        await new Promise((resolve) => setTimeout(resolve, 20));
        expect(buttons()).toHaveLength(0);
        expect(startInput().required).toBe(true);
        expect(screen.getByRole("group", { name: "Report period" })).toBe(fieldset());
    });

    it("not without required, and not on the legend when it is hidden", async () => {
        render(DateRangeHarness, { props: { locale: "sv" } });
        await waitFor(() => expect(buttons()).toHaveLength(2));
        expect(document.body.textContent).not.toContain("(required)");
        cleanup();
        render(DateRangeHarness, { props: { required: true, locale: "sv", hideLabel: true } });
        await waitFor(() => expect(buttons()).toHaveLength(2));
        expect(screen.getByRole("group", { name: "Report period" })).toBe(fieldset());
        expect(buttons().every((button) => button.getAttribute("aria-required") === "true")).toBe(true);
        expect(document.body.textContent).not.toContain("(required)");
    });

    it("the provider's word for required is not needed: the attribute says it in the user's own language", async () => {
        render(ZabiStringsHarness, { kind: "DateRangeField", strings: { common: { required: "(obligatoriskt)" } } });
        await waitFor(() => expect(buttons()).toHaveLength(2));
        expect(buttons().every((button) => button.getAttribute("aria-required") === "true")).toBe(true);
        expect(buttons().some((button) => /obligatoriskt/.test(button.getAttribute("aria-label") ?? ""))).toBe(false);
    });
});

describe("an error from the app", () => {
    it("shows at once, marks both fields, is announced once, and wins over the reversed range", () => {
        render(DateRangeHarness, { props: { ...REVERSED, error: "Reports older than a year are archived." } });
        expect(alerts()).toHaveLength(1);
        expect(alerts()[0].textContent!.trim()).toBe("Reports older than a year are archived.");
        expect(startInput().getAttribute("aria-invalid")).toBe("true");
        expect(endInput().getAttribute("aria-invalid")).toBe("true");
        expect(startInput().getAttribute("aria-describedby")).toBe(alerts()[0].id);
        expect(endInput().getAttribute("aria-describedby")).toBe(alerts()[0].id);
    });

    it("with a locale the comboboxes that stand in for the inputs are the invalid ones a form finds (G2)", async () => {
        render(DateRangeHarness, { props: { ...REVERSED, locale: "sv", error: "Reports older than a year are archived." } });
        const controls = () => [...document.querySelectorAll<HTMLButtonElement>('button[aria-haspopup="dialog"]')];
        await waitFor(() => expect(controls()).toHaveLength(2));
        for (const control of controls()) {
            expect(control.getAttribute("role")).toBe("combobox");
            expect(control.getAttribute("aria-invalid")).toBe("true");
            expect(control.getAttribute("data-invalid")).toBe("true");
        }
        // The hidden native inputs are out of the tree, so the first match a form focuses is one a person can use.
        const first = [...document.querySelectorAll('[aria-invalid="true"]')].find((element) => element.getAttribute("aria-hidden") !== "true");
        expect(first).toBe(controls()[0]);
    });

    it("is the app's: on its own it does not stop the form being sent", () => {
        render(DateRangeHarness, { props: { initialStart: "2026-10-06", initialEnd: "2026-10-20", error: "No." } });
        expect(endInput().validity.customError).toBe(false);
    });

    it("on a reversed range, the browser says the same words as the page", () => {
        render(DateRangeHarness, { props: { ...REVERSED, error: "Reports older than a year are archived." } });
        expect(endInput().validationMessage).toBe("Reports older than a year are archived.");
    });
});

describe("required", () => {
    it("says which date a sent form lacked, to that field only, and clears it when that date is filled in", async () => {
        render(DateRangeHarness, { props: { required: true, initialStart: "2026-10-06" } });
        expect(alerts()).toHaveLength(0);
        await fireEvent(endInput(), new Event("invalid"));
        expect(alerts()).toHaveLength(1);
        expect(alerts()[0].textContent!.trim()).toBe("The end date is required. Choose an end date.");
        expect(endInput().getAttribute("aria-invalid")).toBe("true");
        expect(endInput().getAttribute("aria-describedby")).toBe(alerts()[0].id);
        expect(startInput().hasAttribute("aria-invalid")).toBe(false);
        expect(startInput().hasAttribute("aria-describedby")).toBe(false);
        await typeDate(endInput(), "2026-10-20");
        await waitFor(() => expect(alerts()).toHaveLength(0));
        expect(endInput().hasAttribute("aria-invalid")).toBe(false);
    });

    it("with both missing, says so in one message and marks both fields", async () => {
        render(DateRangeHarness, { props: { required: true } });
        await fireEvent(startInput(), new Event("invalid"));
        await fireEvent(endInput(), new Event("invalid"));
        expect(alerts()).toHaveLength(1);
        expect(alerts()[0].textContent!.trim()).toBe("Both dates are required. Choose a start date and an end date.");
        expect(startInput().getAttribute("aria-invalid")).toBe("true");
        expect(endInput().getAttribute("aria-invalid")).toBe("true");
        expect(startInput().getAttribute("aria-describedby")).toBe(alerts()[0].id);
        await typeDate(startInput(), "2026-10-06");
        await waitFor(() => expect(alerts()[0].textContent!.trim()).toBe("The end date is required. Choose an end date."));
    });

    it("an invalid event for another reason says nothing of its own", async () => {
        render(DateRangeHarness, { props: { min: "2026-10-01", initialStart: "2026-10-06" } });
        await fireEvent(startInput(), new Event("invalid"));
        expect(alerts()).toHaveLength(0);
    });

    it("is forgotten when required is turned off, or the field becomes disabled or read only", async () => {
        for (const change of [{ required: false }, { disabled: true }, { readonly: true }]) {
            const { rerender } = render(DateRangeHarness, { props: { required: true } });
            await fireEvent(startInput(), new Event("invalid"));
            expect(alerts()).toHaveLength(1);
            await rerender({ required: true, ...change });
            await waitFor(() => expect(alerts()).toHaveLength(0));
            cleanup();
        }
    });
});

describe("form reset", () => {
    const wait = () => new Promise((resolve) => setTimeout(resolve, 20));

    it("puts the dates back to empty and takes what was said about them away", async () => {
        render(DateRangeHarness, { props: { ...REVERSED } });
        expect(alerts()).toHaveLength(1);
        await userEvent.click(screen.getByRole("button", { name: "Reset" }));
        await waitFor(() => expect(state()).toBe("|"));
        expect(startInput().value).toBe("");
        expect(endInput().value).toBe("");
        await waitFor(() => expect(alerts()).toHaveLength(0));
        expect(endInput().validationMessage).toBe("");
    });

    it("takes a missing-date message away too", async () => {
        render(DateRangeHarness, { props: { required: true } });
        await fireEvent(startInput(), new Event("invalid"));
        expect(alerts()).toHaveLength(1);
        await userEvent.click(screen.getByRole("button", { name: "Reset" }));
        await waitFor(() => expect(alerts()).toHaveLength(0));
    });

    it("a reset that something cancels takes nothing away: the message stays with the dates it is about", async () => {
        const cancel = (event: Event) => event.preventDefault();
        render(DateRangeHarness, { props: { required: true } });
        await fireEvent(startInput(), new Event("invalid"));
        expect(alerts()).toHaveLength(1);
        window.addEventListener("reset", cancel);
        try {
            await userEvent.click(screen.getByRole("button", { name: "Reset" }));
            await wait();
        } finally {
            window.removeEventListener("reset", cancel);
        }
        expect(alerts()).toHaveLength(1);
        expect(startInput().getAttribute("aria-invalid")).toBe("true");
    });

    it("a cancelled reset leaves a reversed range's message and validity both in place", async () => {
        const cancel = (event: Event) => event.preventDefault();
        render(DateRangeHarness, { props: { ...REVERSED } });
        window.addEventListener("reset", cancel);
        try {
            await userEvent.click(screen.getByRole("button", { name: "Reset" }));
            await wait();
        } finally {
            window.removeEventListener("reset", cancel);
        }
        expect(state()).toBe("2026-10-20|2026-10-06");
        expect(alerts()).toHaveLength(1);
        expect(endInput().validationMessage).toBe(SAID);
    });

    it("answers the form the fields belong to by `form`, not the one around the fieldset", async () => {
        render(DateRangeHarness, { props: { required: true, formMode: "other" } });
        await fireEvent(startInput(), new Event("invalid"));
        expect(alerts()).toHaveLength(1);
        await userEvent.click(screen.getByRole("button", { name: "Reset f2" }));
        await wait();
        expect(alerts()).toHaveLength(1);
        await userEvent.click(screen.getByRole("button", { name: "Reset f1" }));
        await waitFor(() => expect(alerts()).toHaveLength(0));
    });

    it("answers a form the fields are outside of", async () => {
        render(DateRangeHarness, { props: { required: true, formMode: "outside" } });
        expect(startInput().form).toBe(document.getElementById("f1"));
        await fireEvent(startInput(), new Event("invalid"));
        expect(alerts()).toHaveLength(1);
        await userEvent.click(screen.getByRole("button", { name: "Reset f1" }));
        await waitFor(() => expect(alerts()).toHaveLength(0));
    });

    it("leaves nothing pending when it goes while a reset is being decided, and a new one works", async () => {
        vi.useFakeTimers({ toFake: ["setTimeout", "clearTimeout"] });
        const first = render(DateRangeHarness, { props: { required: true } });
        await fireEvent(startInput(), new Event("invalid"));
        const before = vi.getTimerCount();
        document.querySelector("form")!.dispatchEvent(new Event("reset", { bubbles: true, cancelable: true }));
        expect(vi.getTimerCount()).toBe(before + 1);
        first.unmount();
        expect(vi.getTimerCount()).toBeLessThan(before + 1);
        vi.useRealTimers();
        render(DateRangeHarness, { props: { required: true } });
        await fireEvent(startInput(), new Event("invalid"));
        expect(alerts()).toHaveLength(1);
        await userEvent.click(screen.getByRole("button", { name: "Reset" }));
        await waitFor(() => expect(alerts()).toHaveLength(0));
    });
});

describe("changing the locale or the picker while the range is reversed", () => {
    it("keeps the message, said once, and the browser's hold on the form", async () => {
        const { rerender } = render(DateRangeHarness, { props: { ...REVERSED } });
        const before = endInput();
        await rerender({ ...REVERSED, locale: "sv" });
        await waitFor(() => expect(document.querySelectorAll('button[aria-haspopup="dialog"]')).toHaveLength(2));
        expect(alerts()).toHaveLength(1);
        expect(endInput().validationMessage).toBe(SAID);
        expect(endInput().validity.customError).toBe(true);
        expect(endInput()).toBe(before);
        await rerender({ ...REVERSED, locale: "sv", picker: "native" });
        expect(alerts()).toHaveLength(1);
        expect(endInput().validationMessage).toBe(SAID);
        await rerender({ ...REVERSED, picker: "native" });
        expect(alerts()).toHaveLength(1);
        expect(endInput().validationMessage).toBe(SAID);
    });
});

describe("going and coming again", () => {
    it("a new copy starts from its dates, as a new one", () => {
        const first = render(DateRangeHarness, { props: { ...REVERSED } });
        expect(alerts()).toHaveLength(1);
        first.unmount();
        expect(alerts()).toHaveLength(0);
        render(DateRangeHarness, { props: { initialStart: "2026-10-06", initialEnd: "2026-10-20" } });
        expect(alerts()).toHaveLength(0);
        expect(endInput().validity.customError).toBe(false);
    });
});

describe("onrangechange", () => {
    it("runs once for each change a person makes, after the values are updated, with both dates", async () => {
        const seen: { start: string; end: string; state: string }[] = [];
        const onrangechange = (range: { start: string; end: string }) => seen.push({ ...range, state: state() });
        render(DateRangeHarness, { props: { initialStart: "2026-10-06", initialEnd: "2026-10-20", onrangechange } });
        await typeDate(startInput(), "2026-10-07");
        expect(seen).toEqual([{ start: "2026-10-07", end: "2026-10-20", state: "2026-10-07|2026-10-20" }]);
        await typeDate(endInput(), "2026-10-25");
        expect(seen[1]).toEqual({ start: "2026-10-07", end: "2026-10-25", state: "2026-10-07|2026-10-25" });
        expect(seen).toHaveLength(2);
    });

    it("reports a reversed or half-empty range as it is, and an emptied date as empty", async () => {
        const onrangechange = vi.fn();
        render(DateRangeHarness, { props: { initialStart: "2026-10-06", initialEnd: "2026-10-20", onrangechange } });
        await typeDate(endInput(), "2026-10-01");
        expect(onrangechange).toHaveBeenLastCalledWith({ start: "2026-10-06", end: "2026-10-01" });
        await typeDate(startInput(), "");
        expect(onrangechange).toHaveBeenLastCalledWith({ start: "", end: "2026-10-01" });
    });

    it("does not run for the app's own change, a reset, or at mount", async () => {
        const onrangechange = vi.fn();
        render(DateRangeHarness, { props: { initialStart: "2026-10-06", initialEnd: "2026-10-20", onrangechange } });
        expect(onrangechange).not.toHaveBeenCalled();
        await userEvent.click(screen.getByTestId("outside"));
        await userEvent.click(screen.getByRole("button", { name: "Reset" }));
        await userEvent.click(screen.getByTestId("outside-undefined"));
        expect(onrangechange).not.toHaveBeenCalled();
    });
});

describe("with a locale", () => {
    const buttons = () => document.querySelectorAll<HTMLButtonElement>('button[aria-haspopup="dialog"]');

    it("each date is a field button of its own, in the locale, over its native input", async () => {
        render(DateRangeHarness, { props: { locale: "sv", initialStart: "2026-11-10", initialEnd: "2026-11-20" } });
        await waitFor(() => expect(buttons()).toHaveLength(2));
        expect(buttons()[0].textContent).toContain("10 nov. 2026");
        expect(buttons()[1].textContent).toContain("20 nov. 2026");
        expect(startInput().getAttribute("tabindex")).toBe("-1");
        expect(endInput().getAttribute("tabindex")).toBe("-1");
        expect(startInput().name).toBe("from");
        expect(endInput().name).toBe("to");
    });

    it("choosing a day in the calendar sets that date, keeps the other, and reports it once", async () => {
        const onrangechange = vi.fn();
        render(DateRangeHarness, { props: { locale: "sv", initialStart: "2026-11-10", initialEnd: "2026-11-20", onrangechange } });
        await waitFor(() => expect(buttons()).toHaveLength(2));
        await userEvent.click(buttons()[1]);
        const sheet = await screen.findByRole("dialog");
        await userEvent.click(sheet.querySelector<HTMLElement>('[data-date="2026-11-25"]')!);
        await waitFor(() => expect(state()).toBe("2026-11-10|2026-11-25"));
        expect(onrangechange).toHaveBeenCalledTimes(1);
        expect(onrangechange).toHaveBeenCalledWith({ start: "2026-11-10", end: "2026-11-25" });
        // Focus is back on the button that opened the sheet, not on the other date.
        await waitFor(() => expect(document.activeElement).toBe(buttons()[1]));
    });

    it("the calendar of the end does not forbid days before the start", async () => {
        render(DateRangeHarness, { props: { locale: "sv", initialStart: "2026-11-10", initialEnd: "2026-11-20" } });
        await waitFor(() => expect(buttons()).toHaveLength(2));
        await userEvent.click(buttons()[1]);
        const sheet = await screen.findByRole("dialog");
        const early = sheet.querySelector<HTMLElement>('[data-date="2026-11-03"]')!;
        expect(early.hasAttribute("disabled")).toBe(false);
        expect(early.getAttribute("aria-disabled")).not.toBe("true");
    });

    it("a day chosen in the sheet that reverses the range is said at once: it is one act, not a year being typed", async () => {
        render(DateRangeHarness, { props: { locale: "sv", initialStart: "2026-11-10", initialEnd: "2026-11-20" } });
        await waitFor(() => expect(buttons()).toHaveLength(2));
        expect(alerts()).toHaveLength(0);
        await userEvent.click(buttons()[0]);
        const sheet = await screen.findByRole("dialog");
        await userEvent.click(sheet.querySelector<HTMLElement>('[data-date="2026-11-24"]')!);
        await waitFor(() => expect(alerts()).toHaveLength(1));
        expect(endInput().validationMessage).toBe(SAID);
    });

    it("the reversed range is said once, in the group, however many controls the fields have", async () => {
        render(DateRangeHarness, { props: { locale: "sv", ...REVERSED } });
        await waitFor(() => expect(buttons()).toHaveLength(2));
        expect(alerts()).toHaveLength(1);
        expect(endInput().validationMessage).toBe(SAID);
    });
});

describe("the end date's calendar opens near the start", () => {
    const buttons = () => document.querySelectorAll<HTMLButtonElement>('button[aria-haspopup="dialog"]');
    const openEnd = async () => {
        await waitFor(() => expect(buttons()).toHaveLength(2));
        await userEvent.click(buttons()[1]);
        return screen.findByRole("dialog");
    };

    it("with a start and no end it shows the start's month, and chooses nothing", async () => {
        render(DateRangeHarness, { props: { locale: "sv", initialStart: "2027-03-14" } });
        const sheet = await openEnd();
        expect(sheet.querySelector('[data-date="2027-03-14"]')).not.toBeNull();
        expect(state()).toBe("2027-03-14|");
    });

    it("an end that is there decides the month; the start's own calendar is not moved by the end", async () => {
        render(DateRangeHarness, { props: { locale: "sv", initialStart: "2027-03-14", initialEnd: "2027-05-02" } });
        const sheet = await openEnd();
        expect(sheet.querySelector('[data-date="2027-05-02"]')).not.toBeNull();
        cleanup();
        render(DateRangeHarness, { props: { locale: "sv", initialEnd: "2027-05-02" } });
        await waitFor(() => expect(buttons()).toHaveLength(2));
        await userEvent.click(buttons()[0]);
        const today = await screen.findByRole("dialog");
        expect(today.querySelector('[data-date="2027-05-02"]')).toBeNull();
    });

    it("without a start it opens as any date field does", async () => {
        render(DateRangeHarness, { props: { locale: "sv", min: "2027-02-01", max: "2027-02-28" } });
        const sheet = await openEnd();
        expect(sheet.querySelector('[data-date="2027-02-15"]')).not.toBeNull();
    });
});

describe("the words", () => {
    it("strings replace the labels and the messages", () => {
        render(DateRangeHarness, {
            props: { ...REVERSED, strings: { start: "Incheckning", end: "Utcheckning", endBeforeStart: "Utcheckningen är före incheckningen." } },
        });
        expect(screen.getByLabelText("Incheckning")).toBe(startInput());
        expect(screen.getByLabelText("Utcheckning")).toBe(endInput());
        expect(alerts()[0].textContent!.trim()).toBe("Utcheckningen är före incheckningen.");
        expect(endInput().validationMessage).toBe("Utcheckningen är före incheckningen.");
    });

    it("a ZabiStringsProvider says them in Swedish", () => {
        render(ZabiStringsHarness, {
            kind: "DateRangeField",
            strings: { dateRangeField: { start: "Startdatum", end: "Slutdatum", endBeforeStart: "Slutdatumet ligger före startdatumet." } },
        });
        expect(screen.getByLabelText("Startdatum")).toBeTruthy();
        expect(screen.getByLabelText("Slutdatum")).toBeTruthy();
        expect(alerts()[0].textContent!.trim()).toBe("Slutdatumet ligger före startdatumet.");
    });
});
