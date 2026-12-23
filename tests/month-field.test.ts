import { cleanup, fireEvent, render, screen, waitFor, within } from "@testing-library/svelte";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";

import { formatMonth, isIsoMonth } from "../src/components/util/date";
import {
    MONTH_FIELD_STRINGS,
    clampMonth,
    monthBound,
    monthCellName,
    monthInRange,
    monthKeyTarget,
    monthNames,
    thisMonthIso,
    yearGrid,
} from "../src/components/util/month-field";
import MonthHarness from "./fixtures/MonthHarness.svelte";

/**
 * MonthField: a month and a year as `YYYY-MM`. The library's picker (a grid
 * of months in a sheet) over a native month input that stays as the form
 * control. What the server sends is in month-field-ssr.test.ts; what needs a
 * layout is in playwright/month-field.spec.ts.
 *
 * The visible control is found through its label and judged by what it
 * shows, what the hidden input holds and what the form submits: not by its
 * role, which is PickerField's to decide.
 */

afterEach(() => {
    cleanup();
    vi.restoreAllMocks();
    vi.useRealTimers();
    document.documentElement.removeAttribute("lang");
});

const state = () => screen.getByTestId("state").textContent!;
const native = () => document.querySelector<HTMLInputElement>('input[name="expires"]')!;
/** The control a person presses: the one the visible label is for. */
const control = (label = "Expires") =>
    waitFor(() => {
        const found = [...document.querySelectorAll<HTMLLabelElement>("label[for]")]
            .filter((element) => element.textContent!.trim().startsWith(label))
            .map((element) => document.getElementById(element.htmlFor))
            .find((element) => element && element !== native() && element.getAttribute("aria-hidden") !== "true");
        expect(found, "the field has taken the native input's place").toBeTruthy();
        return found as HTMLElement;
    });
const dialog = () => screen.queryByRole("dialog");
const open = async (label?: string) => {
    await userEvent.click(await control(label));
    return screen.findByRole("dialog");
};
const cell = (sheet: HTMLElement, month: string) => sheet.querySelector<HTMLElement>(`[data-month="${month}"]`)!;
const focusedMonth = () => (document.activeElement as HTMLElement | null)?.dataset.month;
const year = (sheet: HTMLElement) => sheet.querySelector<HTMLElement>("[data-year]")!.dataset.year;

describe("months as strings", () => {
    it("knows a month from what is not one", () => {
        expect(isIsoMonth("2026-10")).toBe(true);
        expect(isIsoMonth("2026-13")).toBe(false);
        expect(isIsoMonth("2026-00")).toBe(false);
        expect(isIsoMonth("2026-1")).toBe(false);
        expect(isIsoMonth("2026-10-06")).toBe(false);
        expect(isIsoMonth("")).toBe(false);
        expect(isIsoMonth(undefined)).toBe(false);
    });

    it("writes a month in the language asked for, and nothing for what is not a month", () => {
        expect(formatMonth("2026-10", "en-GB")).toBe("October 2026");
        expect(formatMonth("2026-10", "sv")).toBe("oktober 2026");
        expect(formatMonth("2026-10", "de")).toBe("Oktober 2026");
        expect(formatMonth("2026-10", "en-GB", { month: "short", year: "2-digit" })).toBe("Oct 26");
        expect(formatMonth("", "sv")).toBe("");
        expect(formatMonth("2026-13", "sv")).toBe("");
        expect(formatMonth("2026-10-06", "sv")).toBe("");
        // A month is not a moment: December stays December west of Greenwich and January stays January east of it.
        expect(formatMonth("2026-01", "en-GB")).toBe("January 2026");
        expect(formatMonth("2026-12", "en-GB")).toBe("December 2026");
    });

    it("takes its month names from Intl: the name, the short one, and the name with its year", () => {
        expect(monthNames("2026-03", "en-GB")).toEqual({ name: "March", short: "Mar", long: "March 2026" });
        expect(monthNames("2026-03", "sv")).toEqual({ name: "mars", short: "mars", long: "mars 2026" });
        expect(monthNames("2026-03", "fr").long).toBe("mars 2026");
        expect(monthNames("2026-05", "fi").long).toBe("toukokuu 2026");
    });

    /**
     * The value and the grid are Gregorian (`YYYY-MM`, twelve months, years
     * that step by one). So is what is written, whatever calendar the
     * language uses by default: a field that read "Mehr 1405" over a grid
     * titled 2026 would be two different months to the reader.
     */
    it.each([
        ["fa", "۲۰۲۶", "۱۴۰۵"],
        ["th", "2026", "2569"],
        ["ja-JP-u-ca-japanese", "2026", "令和"],
        ["ar-SA", "٢٠٢٦", "١٤٤٨"],
    ])("%s: the month is written in the Gregorian calendar, in the language's own digits", (locale, gregorianYear, otherYear) => {
        const written = formatMonth("2026-10", locale);
        expect(written, written).toContain(gregorianYear);
        expect(written, written).not.toContain(otherYear);
        expect(written).toBe(
            new Intl.DateTimeFormat(locale, { calendar: "gregory", month: "long", year: "numeric", timeZone: "UTC" }).format(
                new Date(Date.UTC(2026, 9, 1)),
            ),
        );
        // The year alone, as the grid's title has it, and the names of the grid.
        expect(formatMonth("2026-01", locale, { year: "numeric" })).toContain(gregorianYear);
        expect(monthNames("2026-10", locale).long).toContain(gregorianYear);
        expect(monthNames("2026-10", locale).long).not.toContain(otherYear);
        expect(monthNames("2026-10", locale).name).toBe(
            new Intl.DateTimeFormat(locale, { calendar: "gregory", month: "long", timeZone: "UTC" }).format(new Date(Date.UTC(2026, 9, 1))),
        );
    });

    it("a calendar the caller names in the format is the caller's", () => {
        expect(formatMonth("2026-10", "th", { month: "long", year: "numeric", calendar: "buddhist" })).toContain("2569");
        expect(formatMonth("2026-10", "en-GB", { month: "long", year: "numeric", calendar: "gregory" })).toBe("October 2026");
    });

    it("where a language writes the month and the year without a space, the long name is the one Intl gives", () => {
        expect(monthNames("2026-10", "ja")).toEqual({ name: "10月", short: "10月", long: "2026年10月" });
        expect(monthNames("2026-01", "ja").long).toBe("2026年1月");
        // Chinese names the month in words alone ("十月") and in figures beside a year ("2026年10月"):
        // the long name keeps the word that is shown, so it is the name and the year.
        expect(monthNames("2026-10", "zh").long).toBe("十月 2026年");
        expect(monthNames("2026-10", "zh-TW").long).toContain(monthNames("2026-10", "zh-TW").name);
        expect(monthNames("2026-10", "ko").long).toBe("2026년 10월");
    });

    it("a bound is a real month or a real day, and nothing else", () => {
        expect(monthBound("2026-02-28")).toBe("2026-02");
        expect(monthBound("2026-02-31")).toBeNull();
        expect(monthBound("2026-13-01")).toBeNull();
        expect(monthBound("2026-02-")).toBeNull();
        expect(monthBound("2026-2")).toBeNull();
        expect(monthBound(" 2026-02")).toBeNull();
        expect(monthBound("")).toBeNull();
        expect(monthBound(null)).toBeNull();
    });

    it("lays a year out as four rows of three", () => {
        expect(yearGrid(2026)).toEqual([
            ["2026-01", "2026-02", "2026-03"],
            ["2026-04", "2026-05", "2026-06"],
            ["2026-07", "2026-08", "2026-09"],
            ["2026-10", "2026-11", "2026-12"],
        ]);
    });

    it("holds a month within min and max, either of which may be missing, wrong, or a day", () => {
        expect(clampMonth("2026-03", "2026-05", "2027-02")).toBe("2026-05");
        expect(clampMonth("2027-06", "2026-05", "2027-02")).toBe("2027-02");
        expect(clampMonth("2026-08", "2026-05", "2027-02")).toBe("2026-08");
        expect(clampMonth("2026-08", undefined, null)).toBe("2026-08");
        expect(clampMonth("2026-08", "nonsense", "2026-99")).toBe("2026-08");
        expect(monthBound("2026-05-17")).toBe("2026-05");
        expect(monthBound("2026-05")).toBe("2026-05");
        expect(monthBound("2026")).toBeNull();
        expect(monthInRange("2026-05", "2026-05-17", "2026-05-20")).toBe(true);
        expect(monthInRange("2026-04", "2026-05", undefined)).toBe(false);
    });

    it("names a month in the grid with what is true of it", () => {
        expect(monthCellName("October 2026", { current: false, selected: false, disabled: false }, MONTH_FIELD_STRINGS)).toBe("October 2026");
        expect(monthCellName("October 2026", { current: true, selected: true, disabled: false }, MONTH_FIELD_STRINGS)).toBe(
            "October 2026, this month, selected",
        );
        expect(monthCellName("October 2026", { current: false, selected: false, disabled: true }, MONTH_FIELD_STRINGS)).toBe(
            "October 2026, unavailable",
        );
    });

    it("reads this month from the local clock", () => {
        expect(thisMonthIso(new Date(2026, 9, 6))).toBe("2026-10");
        expect(thisMonthIso(new Date(2027, 0, 1))).toBe("2027-01");
    });
});

describe("the keys of the grid", () => {
    it("Left and Right move a month, and run on into the next and the previous year", () => {
        expect(monthKeyTarget("ArrowRight", "2026-05")).toBe("2026-06");
        expect(monthKeyTarget("ArrowLeft", "2026-05")).toBe("2026-04");
        expect(monthKeyTarget("ArrowRight", "2026-12")).toBe("2027-01");
        expect(monthKeyTarget("ArrowLeft", "2026-01")).toBe("2025-12");
    });

    it("Left and Right swap right to left", () => {
        expect(monthKeyTarget("ArrowRight", "2026-05", { rtl: true })).toBe("2026-04");
        expect(monthKeyTarget("ArrowLeft", "2026-05", { rtl: true })).toBe("2026-06");
    });

    it("Up and Down move a row of three, in the same column, also across a year", () => {
        expect(monthKeyTarget("ArrowDown", "2026-05")).toBe("2026-08");
        expect(monthKeyTarget("ArrowUp", "2026-05")).toBe("2026-02");
        expect(monthKeyTarget("ArrowDown", "2026-11")).toBe("2027-02");
        expect(monthKeyTarget("ArrowUp", "2026-02")).toBe("2025-11");
        // Up and Down do not swap right to left.
        expect(monthKeyTarget("ArrowDown", "2026-05", { rtl: true })).toBe("2026-08");
    });

    it("Home and End go to the ends of the row; with Ctrl, to January and December", () => {
        expect(monthKeyTarget("Home", "2026-05")).toBe("2026-04");
        expect(monthKeyTarget("End", "2026-05")).toBe("2026-06");
        expect(monthKeyTarget("Home", "2026-04")).toBe("2026-04");
        expect(monthKeyTarget("End", "2026-12")).toBe("2026-12");
        expect(monthKeyTarget("Home", "2026-05", { ctrl: true })).toBe("2026-01");
        expect(monthKeyTarget("End", "2026-05", { ctrl: true })).toBe("2026-12");
    });

    it("Page Up and Page Down move a year, ten with Shift, keeping the month", () => {
        expect(monthKeyTarget("PageUp", "2026-05")).toBe("2025-05");
        expect(monthKeyTarget("PageDown", "2026-05")).toBe("2027-05");
        expect(monthKeyTarget("PageUp", "2026-05", { shift: true })).toBe("2016-05");
        expect(monthKeyTarget("PageDown", "2026-05", { shift: true })).toBe("2036-05");
    });

    it("no other key moves, and nothing moves past year 1 or 9999", () => {
        expect(monthKeyTarget("a", "2026-05")).toBeNull();
        expect(monthKeyTarget("Enter", "2026-05")).toBeNull();
        expect(monthKeyTarget("ArrowLeft", "0001-01")).toBeNull();
        expect(monthKeyTarget("PageDown", "9999-05")).toBeNull();
        expect(monthKeyTarget("ArrowRight", "not a month")).toBeNull();
    });
});

describe("MonthField", () => {
    it("shows the month in the locale, under its label, and holds YYYY-MM", async () => {
        render(MonthHarness, { props: { locale: "sv", initialValue: "2026-10" } });
        const field = await control();
        expect(field.textContent).toContain("oktober 2026");
        expect(native().value).toBe("2026-10");
        expect(state()).toBe("2026-10");
    });

    it("needs no locale: it writes the page's language, then the browser's", async () => {
        document.documentElement.lang = "de";
        const first = render(MonthHarness, { props: { initialValue: "2026-10" } });
        expect((await control()).textContent).toContain("Oktober 2026");
        first.unmount();
        cleanup();
        document.documentElement.removeAttribute("lang");
        vi.spyOn(navigator, "language", "get").mockReturnValue("fr");
        render(MonthHarness, { props: { initialValue: "2026-10" } });
        expect((await control()).textContent).toContain("octobre 2026");
    });

    it("a given locale wins over the page's, and a list of them is taken in order", async () => {
        document.documentElement.lang = "de";
        render(MonthHarness, { props: { locale: ["sv", "en"], initialValue: "2026-05" } });
        expect((await control()).textContent).toContain("maj 2026");
    });

    it("keeps a month input as the form control, out of sight, the tab order and the accessibility tree", async () => {
        render(MonthHarness, { props: { locale: "sv", initialValue: "2026-10", min: "2026-01", max: "2027-12", required: true } });
        const field = await control();
        const input = native();
        expect(input.type).toBe("month");
        expect(input).not.toBe(field);
        expect(input.getAttribute("aria-hidden")).toBe("true");
        expect(input.tabIndex).toBe(-1);
        expect(input.getAttribute("style")).toContain("clip");
        expect(input.min).toBe("2026-01");
        expect(input.max).toBe("2027-12");
        expect(input.required).toBe(true);
        // One Tab stop for the field: the control, then the form's button.
        await userEvent.tab();
        expect(document.activeElement).toBe(field);
        await userEvent.tab();
        expect(document.activeElement).toBe(screen.getByRole("button", { name: "Send" }));
    });

    it("submits YYYY-MM under its name, and an empty string while empty", async () => {
        const onsubmitted = vi.fn();
        const first = render(MonthHarness, { props: { locale: "sv", initialValue: "2026-10", onsubmitted } });
        await control();
        await userEvent.click(screen.getByRole("button", { name: "Send" }));
        expect(onsubmitted).toHaveBeenLastCalledWith({ expires: "2026-10" });
        first.unmount();
        cleanup();
        render(MonthHarness, { props: { locale: "sv", onsubmitted } });
        await control();
        await userEvent.click(screen.getByRole("button", { name: "Send" }));
        expect(onsubmitted).toHaveBeenLastCalledWith({ expires: "" });
    });

    it("shows the placeholder, in its colour, while empty; and the format the app asked for", async () => {
        const first = render(MonthHarness, { props: { locale: "sv", placeholder: "Välj månad" } });
        const empty = await control();
        expect(empty.textContent).toContain("Välj månad");
        expect(empty.querySelector(".text-input-placeholder")!.textContent).toContain("Välj månad");
        first.unmount();
        cleanup();
        render(MonthHarness, { props: { locale: "en-GB", initialValue: "2026-10", format: { month: "short", year: "2-digit" } } });
        expect((await control()).textContent).toContain("Oct 26");
    });

    it("is a combobox named by its label that controls nothing while closed", async () => {
        render(MonthHarness, { props: { locale: "sv", initialValue: "2026-10" } });
        const field = await control();
        expect(screen.getByRole("combobox", { name: "Expires" })).toBe(field);
        expect(field.getAttribute("aria-expanded")).toBe("false");
        expect(field.hasAttribute("aria-controls")).toBe(false);
    });

    it("opens a sheet named by the label, on the value's year, with the value marked and the locale's names", async () => {
        render(MonthHarness, { props: { locale: "sv", initialValue: "2026-10" } });
        const field = await control();
        await userEvent.click(field);
        const sheet = await screen.findByRole("dialog", { name: "Expires" });
        expect(field.getAttribute("aria-expanded")).toBe("true");
        // A select-only combobox, as DateField and TimeField are: open, it says which sheet it opened.
        expect(field.getAttribute("role")).toBe("combobox");
        expect(field.getAttribute("aria-haspopup")).toBe("dialog");
        expect(field.getAttribute("aria-controls")).toBe(sheet.id);
        expect(sheet.id).toBeTruthy();
        expect(year(sheet)).toBe("2026");
        const grid = within(sheet).getByRole("grid", { name: "2026" });
        expect(within(grid).getAllByRole("gridcell")).toHaveLength(12);
        expect(within(grid).getAllByRole("row")).toHaveLength(4);
        expect(cell(sheet, "2026-10").closest("td")!.getAttribute("aria-selected")).toBe("true");
        expect(grid.querySelectorAll('[aria-selected="true"]')).toHaveLength(1);
        expect(cell(sheet, "2026-10").getAttribute("aria-label")).toBe("oktober 2026, selected");
        // The whole name is shown, so the name that is read out holds the words on the button (WCAG 2.5.3).
        expect(cell(sheet, "2026-10").textContent!.trim()).toBe("oktober");
        expect(cell(sheet, "2026-05").getAttribute("aria-label")).toBe("maj 2026");
    });

    it.each(["en-GB", "sv", "fi", "fr", "de", "es", "pl", "ru", "el", "ar", "ja"])(
        "%s: every month's name holds, as words, what its button shows",
        async (locale) => {
            render(MonthHarness, { props: { locale, initialValue: "2026-10" } });
            const sheet = await open();
            const buttons = [...sheet.querySelectorAll<HTMLElement>("[data-month]")];
            expect(buttons).toHaveLength(12);
            for (const button of buttons) {
                const shown = button.textContent!.trim().toLocaleLowerCase();
                const said = button.getAttribute("aria-label")!.toLocaleLowerCase();
                expect(shown).not.toBe("");
                // Japanese writes the month and the year without a space between words.
                expect(said.split(/[\s,]+/).includes(shown) || (locale === "ja" && said.includes(shown)), `${locale}: "${shown}" in "${said}"`).toBe(true);
            }
        },
    );

    it("has no English month name in it: every name is the locale's", async () => {
        render(MonthHarness, { props: { locale: "fi", initialValue: "2026-10" } });
        const sheet = await open();
        const names = [...sheet.querySelectorAll<HTMLElement>("[data-month]")].map((button) => button.getAttribute("aria-label")!);
        expect(names).toHaveLength(12);
        for (const english of ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"]) {
            for (const name of names) expect(name.toLowerCase()).not.toContain(english.toLowerCase());
        }
        expect(names[0]).toContain("tammikuu");
    });

    it("choosing a month sets YYYY-MM, fires input and change on the form control, closes, and focuses the field again", async () => {
        const onfieldchange = vi.fn();
        const onfieldinput = vi.fn();
        render(MonthHarness, { props: { locale: "sv", initialValue: "2026-10", onfieldchange, onfieldinput } });
        const sheet = await open();
        await userEvent.click(cell(sheet, "2026-03"));
        await waitFor(() => expect(dialog()).toBeNull());
        expect(state()).toBe("2026-03");
        expect(native().value).toBe("2026-03");
        expect(onfieldchange).toHaveBeenCalledTimes(1);
        expect(onfieldinput).toHaveBeenCalledTimes(1);
        expect((onfieldchange.mock.calls[0][0] as Event).target).toBe(native());
        const field = await control();
        await waitFor(() => expect(document.activeElement).toBe(field));
        expect(field.textContent).toContain("mars 2026");
    });

    it("a press on the month that is chosen already closes the sheet and changes nothing", async () => {
        const onfieldchange = vi.fn();
        render(MonthHarness, { props: { locale: "sv", initialValue: "2026-10", onfieldchange } });
        const sheet = await open();
        await userEvent.click(cell(sheet, "2026-10"));
        await waitFor(() => expect(dialog()).toBeNull());
        expect(state()).toBe("2026-10");
        expect(onfieldchange).not.toHaveBeenCalled();
    });

    it("the year buttons move a year at a time, named in the app's words, and the title follows", async () => {
        render(MonthHarness, { props: { locale: "sv", initialValue: "2026-10" } });
        const sheet = await open();
        await userEvent.click(within(sheet).getByRole("button", { name: "Next year" }));
        expect(year(sheet)).toBe("2027");
        expect(within(sheet).getByRole("grid", { name: "2027" })).toBeTruthy();
        expect(sheet.querySelector("[aria-live='polite']")!.textContent!.trim()).toBe("2027");
        // The chosen month is of another year: nothing is marked here.
        expect(sheet.querySelectorAll('[aria-selected="true"]')).toHaveLength(0);
        await userEvent.click(within(sheet).getByRole("button", { name: "Previous year" }));
        await userEvent.click(within(sheet).getByRole("button", { name: "Previous year" }));
        expect(year(sheet)).toBe("2025");
        await userEvent.click(cell(sheet, "2025-02"));
        await waitFor(() => expect(dialog()).toBeNull());
        expect(state()).toBe("2025-02");
    });

    it("opens from the keyboard with focus on the chosen month, the grid's one Tab stop", async () => {
        render(MonthHarness, { props: { locale: "sv", initialValue: "2026-05" } });
        (await control()).focus();
        await userEvent.keyboard("{Enter}");
        const sheet = await screen.findByRole("dialog");
        await waitFor(() => expect(focusedMonth()).toBe("2026-05"));
        expect([...sheet.querySelectorAll("[data-month]")].filter((button) => (button as HTMLElement).tabIndex === 0)).toHaveLength(1);
    });

    it("the arrows, Home and End, Page Up and Page Down move focus; Enter chooses", async () => {
        render(MonthHarness, { props: { locale: "sv", initialValue: "2026-05" } });
        (await control()).focus();
        await userEvent.keyboard("{Enter}");
        const sheet = await screen.findByRole("dialog");
        await waitFor(() => expect(focusedMonth()).toBe("2026-05"));
        const press = async (keys: string, lands: string) => {
            await userEvent.keyboard(keys);
            await waitFor(() => expect(focusedMonth()).toBe(lands));
        };
        await press("{ArrowRight}", "2026-06");
        await press("{ArrowLeft}", "2026-05");
        await press("{ArrowDown}", "2026-08");
        await press("{ArrowUp}", "2026-05");
        await press("{Home}", "2026-04");
        await press("{End}", "2026-06");
        await press("{Control>}{Home}{/Control}", "2026-01");
        await press("{Control>}{End}{/Control}", "2026-12");
        // On into the next year: the grid follows, and one month still takes Tab.
        await press("{ArrowRight}", "2027-01");
        expect(year(sheet)).toBe("2027");
        await press("{ArrowLeft}", "2026-12");
        expect(year(sheet)).toBe("2026");
        await press("{PageDown}", "2027-12");
        await press("{PageUp}", "2026-12");
        await press("{Shift>}{PageDown}{/Shift}", "2036-12");
        expect(year(sheet)).toBe("2036");
        await press("{Shift>}{PageUp}{/Shift}", "2026-12");
        await press("{ArrowUp}", "2026-09");
        expect([...sheet.querySelectorAll("[data-month]")].filter((button) => (button as HTMLElement).tabIndex === 0)).toHaveLength(1);
        // Nothing is chosen by moving.
        expect(state()).toBe("2026-05");
        await userEvent.keyboard("{Enter}");
        await waitFor(() => expect(dialog()).toBeNull());
        expect(state()).toBe("2026-09");
    });

    it("Space chooses too", async () => {
        render(MonthHarness, { props: { locale: "sv", initialValue: "2026-05" } });
        (await control()).focus();
        await userEvent.keyboard("{Enter}");
        await screen.findByRole("dialog");
        await waitFor(() => expect(focusedMonth()).toBe("2026-05"));
        await userEvent.keyboard("{ArrowRight}");
        await waitFor(() => expect(focusedMonth()).toBe("2026-06"));
        await userEvent.keyboard(" ");
        await waitFor(() => expect(dialog()).toBeNull());
        expect(state()).toBe("2026-06");
    });

    it("right to left: Left goes to the next month and Right to the one before", async () => {
        render(MonthHarness, { props: { locale: "ar", initialValue: "2026-05", dir: "rtl" } });
        (await control()).focus();
        await userEvent.keyboard("{Enter}");
        const sheet = await screen.findByRole("dialog");
        // The sheet is rendered in <body>: the direction is the page's there.
        document.documentElement.dir = "rtl";
        try {
            await waitFor(() => expect(focusedMonth()).toBe("2026-05"));
            await userEvent.keyboard("{ArrowLeft}");
            await waitFor(() => expect(focusedMonth()).toBe("2026-06"));
            await userEvent.keyboard("{ArrowRight}{ArrowRight}");
            await waitFor(() => expect(focusedMonth()).toBe("2026-04"));
            expect(sheet).toBeTruthy();
        } finally {
            document.documentElement.removeAttribute("dir");
        }
    });

    it("Escape leaves the value alone and returns focus to the field", async () => {
        const onfieldchange = vi.fn();
        render(MonthHarness, { props: { locale: "sv", initialValue: "2026-10", onfieldchange } });
        await open();
        await userEvent.keyboard("{ArrowRight}{Escape}");
        await waitFor(() => expect(dialog()).toBeNull());
        expect(state()).toBe("2026-10");
        expect(onfieldchange).not.toHaveBeenCalled();
        const field = await control();
        await waitFor(() => expect(document.activeElement).toBe(field));
    });

    it("min and max: months outside say so and cannot be chosen, and years outside cannot be reached", async () => {
        render(MonthHarness, { props: { locale: "en-GB", initialValue: "2026-10", min: "2026-03", max: "2027-02" } });
        const sheet = await open();
        expect(cell(sheet, "2026-02").getAttribute("aria-disabled")).toBe("true");
        expect(cell(sheet, "2026-02").getAttribute("aria-label")).toBe("February 2026, unavailable");
        expect(cell(sheet, "2026-03").getAttribute("aria-disabled")).toBeNull();
        await userEvent.click(cell(sheet, "2026-02"));
        expect(state()).toBe("2026-10");
        expect(dialog()).not.toBeNull();

        const previous = within(sheet).getByRole("button", { name: "Previous year" });
        expect(previous.getAttribute("aria-disabled")).toBe("true");
        await userEvent.click(previous);
        expect(year(sheet)).toBe("2026");

        const next = within(sheet).getByRole("button", { name: "Next year" });
        expect(next.getAttribute("aria-disabled")).toBeNull();
        await userEvent.click(next);
        expect(year(sheet)).toBe("2027");
        expect(next.getAttribute("aria-disabled")).toBe("true");
        expect(cell(sheet, "2027-02").getAttribute("aria-disabled")).toBeNull();
        expect(cell(sheet, "2027-03").getAttribute("aria-disabled")).toBe("true");
    });

    it("the keys stop at the first and the last month that can be chosen", async () => {
        render(MonthHarness, { props: { locale: "en-GB", initialValue: "2026-04", min: "2026-03", max: "2027-02" } });
        (await control()).focus();
        await userEvent.keyboard("{Enter}");
        const sheet = await screen.findByRole("dialog");
        await waitFor(() => expect(focusedMonth()).toBe("2026-04"));
        await userEvent.keyboard("{ArrowLeft}{ArrowLeft}{ArrowLeft}");
        await waitFor(() => expect(focusedMonth()).toBe("2026-03"));
        await userEvent.keyboard("{PageUp}");
        expect(focusedMonth()).toBe("2026-03");
        expect(year(sheet)).toBe("2026");
        await userEvent.keyboard("{Shift>}{PageDown}{/Shift}");
        await waitFor(() => expect(focusedMonth()).toBe("2027-02"));
        expect(year(sheet)).toBe("2027");
    });

    it("an empty field opens on this year, or on the year of openAt, kept within min and max; nothing is chosen by it", async () => {
        vi.useFakeTimers({ toFake: ["Date"], now: new Date(2026, 9, 6) });
        const first = render(MonthHarness, { props: { locale: "en-GB" } });
        let sheet = await open();
        expect(year(sheet)).toBe("2026");
        expect(cell(sheet, "2026-10").getAttribute("aria-current")).toBe("date");
        expect(cell(sheet, "2026-10").getAttribute("aria-label")).toBe("October 2026, this month");
        expect(sheet.querySelectorAll('[aria-selected="true"]')).toHaveLength(0);
        first.unmount();
        cleanup();

        const second = render(MonthHarness, { props: { locale: "en-GB", openAt: "2030-06" } });
        sheet = await open();
        expect(year(sheet)).toBe("2030");
        expect(state()).toBe("");
        second.unmount();
        cleanup();

        render(MonthHarness, { props: { locale: "en-GB", openAt: "2030-06", max: "2028-03" } });
        sheet = await open();
        expect(year(sheet)).toBe("2028");
    });

    it("Clear empties the field, fires change and closes; it is not there when required or empty", async () => {
        const onfieldchange = vi.fn();
        const first = render(MonthHarness, { props: { locale: "sv", initialValue: "2026-10", onfieldchange } });
        let sheet = await open();
        await userEvent.click(within(sheet).getByRole("button", { name: "Clear" }));
        await waitFor(() => expect(dialog()).toBeNull());
        expect(state()).toBe("");
        expect(native().value).toBe("");
        expect(onfieldchange).toHaveBeenCalledTimes(1);
        sheet = await open();
        expect(within(sheet).queryByRole("button", { name: "Clear" })).toBeNull();
        first.unmount();
        cleanup();
        render(MonthHarness, { props: { locale: "sv", initialValue: "2026-10", required: true } });
        sheet = await open();
        expect(within(sheet).queryByRole("button", { name: "Clear" })).toBeNull();
    });

    it("onpick runs once with what was chosen, before the change listener; with an empty string for Clear", async () => {
        const calls: string[] = [];
        const onpick = vi.fn((value: string) => calls.push(`pick:${value}`));
        const onfieldchange = vi.fn(() => calls.push("change"));
        render(MonthHarness, { props: { locale: "sv", initialValue: "2026-10", onpick, onfieldchange } });
        let sheet = await open();
        await userEvent.click(cell(sheet, "2026-11"));
        await waitFor(() => expect(dialog()).toBeNull());
        sheet = await open();
        await userEvent.click(within(sheet).getByRole("button", { name: "Clear" }));
        await waitFor(() => expect(dialog()).toBeNull());
        expect(calls).toEqual(["pick:2026-11", "change", "pick:", "change"]);
    });

    it("the app's words, on the field alone", async () => {
        render(MonthHarness, {
            props: {
                locale: "sv",
                label: "",
                initialValue: "2026-10",
                strings: {
                    clear: "Rensa",
                    chooseMonth: "Välj månad",
                    previousYear: "Föregående år",
                    nextYear: "Nästa år",
                    selected: "vald",
                    unavailable: "kan inte väljas",
                    thisMonth: "denna månad",
                },
                min: "2026-03",
            },
        });
        const field = await waitFor(() => {
            const found = document.querySelector<HTMLElement>("[aria-expanded]");
            expect(found).not.toBeNull();
            return found!;
        });
        await userEvent.click(field);
        const sheet = await screen.findByRole("dialog", { name: "Välj månad" });
        expect(within(sheet).getByRole("button", { name: "Rensa" })).toBeTruthy();
        expect(within(sheet).getByRole("button", { name: "Föregående år" })).toBeTruthy();
        expect(within(sheet).getByRole("button", { name: "Nästa år" })).toBeTruthy();
        expect(cell(sheet, "2026-10").getAttribute("aria-label")).toBe("oktober 2026, vald");
        expect(cell(sheet, "2026-02").getAttribute("aria-label")).toBe("februari 2026, kan inte väljas");
    });

    it("readonly shows the value, submits it and does not open; disabled cannot be pressed and is not submitted", async () => {
        const onsubmitted = vi.fn();
        const first = render(MonthHarness, { props: { locale: "sv", initialValue: "2026-10", readonly: true, onsubmitted } });
        const field = await control();
        expect(field.textContent).toContain("oktober 2026");
        await userEvent.click(field);
        expect(dialog()).toBeNull();
        expect(native().readOnly).toBe(true);
        // It says it cannot be changed, and does not look as if a press would do something.
        expect(field.getAttribute("role")).toBe("combobox");
        expect(field.getAttribute("aria-readonly")).toBe("true");
        const classes = field.className.split(/\s+/);
        expect(classes).toContain("cursor-default");
        expect(classes).not.toContain("cursor-pointer");
        expect(classes).not.toContain("hover:bg-input-hover");
        expect(classes).not.toContain("active:bg-input-active");
        expect(classes).not.toContain("enabled:hover:border-input-border-hover");
        await userEvent.click(screen.getByRole("button", { name: "Send" }));
        expect(onsubmitted).toHaveBeenLastCalledWith({ expires: "2026-10" });
        first.unmount();
        cleanup();

        render(MonthHarness, { props: { locale: "sv", initialValue: "2026-10", disabled: true, onsubmitted } });
        const off = await control();
        expect(off.matches(":disabled, [aria-disabled='true']")).toBe(true);
        await userEvent.click(off);
        expect(dialog()).toBeNull();
        expect(native().disabled).toBe(true);
        await userEvent.click(screen.getByRole("button", { name: "Send" }));
        expect(onsubmitted).toHaveBeenLastCalledWith({});
    });

    it("the hint and the error are on the field, the error marks it, and the hidden input does not repeat them", async () => {
        render(MonthHarness, { props: { locale: "sv", hint: "Printed on the card.", error: "Pick a month." } });
        const field = await control();
        const described = field.getAttribute("aria-describedby")!.split(" ");
        expect(described).toHaveLength(2);
        expect(document.getElementById(described[0])!.textContent).toContain("Printed on the card.");
        expect(document.getElementById(described[1])!.textContent).toContain("Pick a month.");
        expect(document.body.textContent!.match(/Pick a month\./g)).toHaveLength(1);
        expect(document.body.textContent!.match(/Printed on the card\./g)).toHaveLength(1);
        // Marked as wrong, in whichever way the control can say it.
        expect(field.matches('[aria-invalid="true"], [data-invalid="true"]')).toBe(true);
        expect(native().hasAttribute("aria-describedby")).toBe(false);
    });

    it("required: the field says so itself, and the form control is required", async () => {
        render(MonthHarness, { props: { locale: "en-GB", initialValue: "2026-10", required: true } });
        const field = await control();
        // In the way the control can: the property of a field, or the word in its name.
        const name = field.getAttribute("aria-label") ?? "";
        expect(field.getAttribute("aria-required") === "true" || name.includes("(required)")).toBe(true);
        if (name) {
            expect(name).toContain("Expires");
            expect(name).toContain("October 2026");
            expect(name.match(/\(required\)/g) ?? []).toHaveLength(name.includes("(required)") ? 1 : 0);
        }
        expect(native().required).toBe(true);
    });

    it("not required: nothing says it is", async () => {
        render(MonthHarness, { props: { locale: "en-GB", initialValue: "2026-10" } });
        const field = await control();
        expect(field.getAttribute("aria-required")).not.toBe("true");
        expect(field.getAttribute("aria-label") ?? "").not.toContain("(required)");
        expect(native().required).toBe(false);
    });

    it("the browser's own validation on the hidden input is cancelled and moves focus to the field", async () => {
        const oninvalid = vi.fn();
        render(MonthHarness, { props: { locale: "sv", required: true, oninvalid } });
        const field = await control();
        const event = new Event("invalid", { cancelable: true });
        native().dispatchEvent(event);
        expect(event.defaultPrevented).toBe(true);
        expect(oninvalid).toHaveBeenCalledTimes(1);
        expect(document.activeElement).toBe(field);
        expect(native().checkValidity()).toBe(false);
    });

    it("follows a value set from outside, in the field and in the sheet", async () => {
        render(MonthHarness, { props: { locale: "en-GB", initialValue: "2026-10" } });
        const field = await control();
        await fireEvent.click(screen.getByTestId("set-outside"));
        await waitFor(() => expect(field.textContent).toContain("February 2031"));
        expect(native().value).toBe("2031-02");
        const sheet = await open();
        expect(year(sheet)).toBe("2031");
        expect(cell(sheet, "2031-02").closest("td")!.getAttribute("aria-selected")).toBe("true");
    });

    it("works inside a FormField: its label is for the field, and the description and the error describe it", async () => {
        render(MonthHarness, {
            props: { locale: "en-GB", inFormField: true, initialValue: "2026-10", hint: "Printed on the card.", fieldError: "Too early." },
        });
        const field = await control();
        expect(field.textContent).toContain("October 2026");
        const described = (field.getAttribute("aria-describedby") ?? "").split(" ").filter(Boolean);
        const text = described.map((id) => document.getElementById(id)?.textContent ?? "").join(" ");
        expect(text).toContain("Printed on the card.");
        expect(text).toContain("Too early.");
    });

    it("the three sizes are the field's", async () => {
        for (const size of ["sm", "md", "lg"] as const) {
            const { unmount } = render(MonthHarness, { props: { locale: "sv", size } });
            const field = await control();
            expect(field.className).toMatch({ sm: /\bh-8\b|min-h-8/, md: /\bh-10\b|min-h-10/, lg: /\bh-12\b|min-h-12/ }[size]);
            unmount();
            cleanup();
        }
    });

    it.each(["fa", "th", "ja-JP-u-ca-japanese", "ar-SA"])(
        "%s: the field, the title of the grid and the names in it are one calendar, the Gregorian one",
        async (locale) => {
            render(MonthHarness, { props: { locale, initialValue: "2026-10" } });
            const field = await control();
            const gregorian = (options: Intl.DateTimeFormatOptions, month = 9, fullYear = 2026) =>
                new Intl.DateTimeFormat(locale, { calendar: "gregory", timeZone: "UTC", ...options }).format(new Date(Date.UTC(fullYear, month, 1)));
            expect(field.textContent).toContain(gregorian({ month: "long", year: "numeric" }));
            await userEvent.click(field);
            const sheet = await screen.findByRole("dialog");
            expect(year(sheet)).toBe("2026");
            const title = gregorian({ year: "numeric" }, 0);
            expect(within(sheet).getByRole("grid", { name: title })).toBeTruthy();
            expect(cell(sheet, "2026-10").getAttribute("aria-label")).toContain(gregorian({ month: "long", year: "numeric" }));
            // A year forward is the next Gregorian year, in the title too.
            await userEvent.click(within(sheet).getByRole("button", { name: "Next year" }));
            expect(year(sheet)).toBe("2027");
            expect(within(sheet).getByRole("grid", { name: gregorian({ year: "numeric" }, 0, 2027) })).toBeTruthy();
        },
    );

    it.each(["2026-13", "2026-1", "October", "2026-10-06", "2026"])(
        'a value that is not a month ("%s") is an empty field: the placeholder, no Clear, nothing marked, and the value left as the app set it',
        async (bad) => {
            render(MonthHarness, { props: { locale: "en-GB", initialValue: bad, placeholder: "Pick a month", openAt: "2027-03" } });
            const field = await control();
            expect(field.textContent).toContain("Pick a month");
            expect(field.textContent).not.toContain(bad);
            expect(state()).toBe(bad);
            const sheet = await open();
            // As an empty field opens: on `openAt`, with nothing chosen.
            expect(year(sheet)).toBe("2027");
            expect(sheet.querySelectorAll('[aria-selected="true"]')).toHaveLength(0);
            expect(within(sheet).queryByRole("button", { name: "Clear" })).toBeNull();
            expect(state()).toBe(bad);
            // Choosing a month replaces it.
            await userEvent.click(cell(sheet, "2027-05"));
            expect(state()).toBe("2027-05");
        },
    );

    it("min after max is said in a dev build, once, and nothing can be chosen", async () => {
        const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
        render(MonthHarness, { props: { locale: "en-GB", min: "2027-01", max: "2026-06" } });
        await control();
        const said = warn.mock.calls.map((call) => String(call[0])).filter((message) => message.includes("MonthField"));
        expect(said).toHaveLength(1);
        expect(said[0]).toContain("`min` (2027-01) is after `max` (2026-06)");
    });

    it("min before max, or one of them alone or invalid, says nothing", async () => {
        const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
        render(MonthHarness, { props: { locale: "en-GB", min: "2026-01", max: "2026-06" } });
        await control();
        cleanup();
        render(MonthHarness, { props: { locale: "en-GB", min: "2027-01", max: "nonsense" } });
        await control();
        expect(warn.mock.calls.filter((call) => String(call[0]).includes("MonthField"))).toHaveLength(0);
    });

    it("a field that is not readonly says nothing about it and keeps its pointer and hover", async () => {
        render(MonthHarness, { props: { locale: "sv", initialValue: "2026-10" } });
        const field = await control();
        expect(field.hasAttribute("aria-readonly")).toBe(false);
        expect(field.className.split(/\s+/)).toEqual(expect.arrayContaining(["cursor-pointer", "hover:bg-input-hover"]));
    });

    it("readonly without a label: a plain button cannot say aria-readonly, so it does not", async () => {
        render(MonthHarness, { props: { locale: "sv", initialValue: "2026-10", readonly: true, label: "" } });
        await waitFor(() => expect(document.querySelector("[data-readonly]")).not.toBeNull());
        const field = document.querySelector<HTMLElement>("[data-readonly]")!;
        expect(field.getAttribute("role")).toBeNull();
        expect(field.hasAttribute("aria-readonly")).toBe(false);
        expect(field.className.split(/\s+/)).toContain("cursor-default");
    });

    it("the month names say which language they are in: lang on each, the first tag of the locale", async () => {
        render(MonthHarness, { props: { locale: ["fi", "sv"], initialValue: "2026-10" } });
        const sheet = await open();
        const names = [...sheet.querySelectorAll<HTMLElement>("[data-month] [lang]")];
        expect(names).toHaveLength(12);
        for (const name of names) expect(name.getAttribute("lang")).toBe("fi");
        expect(names[9].textContent).toBe("lokakuu");
    });

    it("without a locale the names take the language the field found: the one of the page", async () => {
        document.documentElement.lang = "de";
        render(MonthHarness, { props: { initialValue: "2026-10" } });
        const sheet = await open();
        expect(cell(sheet, "2026-10").querySelector("[lang]")!.getAttribute("lang")).toBe("de");
    });

    it("the sheet has one height: its grip only drags, and is not a button or a Tab stop before the months", async () => {
        render(MonthHarness, { props: { locale: "en-GB", initialValue: "2026-10" } });
        const sheet = await open();
        const grip = sheet.querySelector("[data-sheet-grip]")!;
        expect(grip).not.toBeNull();
        expect(grip.tagName).not.toBe("BUTTON");
        expect(grip.hasAttribute("tabindex")).toBe(false);
        expect(within(sheet).queryByRole("button", { name: "Expand" })).toBeNull();
        expect(within(sheet).queryByRole("button", { name: "Collapse" })).toBeNull();
    });
});
