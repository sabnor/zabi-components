import { cleanup, render, screen, waitFor } from "@testing-library/svelte";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";

import Checkbox from "../src/components/atoms/Checkbox.svelte";
import TableRowSelect from "../src/components/atoms/TableRowSelect.svelte";
import { summarizeSelection, TABLE_SELECTION_STRINGS } from "../src/components/util/table-selection";
import TableSelectionHarness from "./fixtures/TableSelectionHarness.svelte";
import ZabiStringsHarness from "./fixtures/ZabiStringsHarness.svelte";

/**
 * What jsdom cannot show (the stacked layout, the 44px targets, forced
 * colours, real focus order) is measured in playwright/table-selection.spec.ts.
 */

afterEach(cleanup);

const all = () => screen.getByRole("checkbox", { name: /select all rows/i }) as HTMLInputElement;
const row = (name: string) => screen.getByRole("checkbox", { name: `Select ${name}` }) as HTMLInputElement;
const statusIn = (scope: ParentNode = document) => scope.querySelector('[role="status"]') as HTMLElement;
const status = () => statusIn(screen.getByTestId("bar"));
const bar = () => screen.getByTestId("bar");

describe("summarizeSelection", () => {
    const rows = [
        { id: "a" },
        { id: "b", disabled: true },
        { id: "c" },
    ];

    it("counts the selected rows that are there and can be selected, in row order", () => {
        expect(summarizeSelection(["c", "a"], rows)).toEqual({ ids: ["a", "c"], count: 2, total: 2, stale: [] });
    });

    it("leaves a selected disabled row out of the count without calling it stale", () => {
        expect(summarizeSelection(new Set(["b"]), rows)).toEqual({ ids: [], count: 0, total: 2, stale: [] });
    });

    it("reports the ids of rows that are gone, and counts none of them", () => {
        const summary = summarizeSelection(new Set(["a", "gone"]), rows);
        expect(summary.stale).toEqual(["gone"]);
        expect(summary.count).toBe(1);
    });

    it("has nothing to select with no rows", () => {
        expect(summarizeSelection(new Set(["a"]), [])).toEqual({ ids: [], count: 0, total: 0, stale: ["a"] });
    });

    it("never changes the set it is given", () => {
        const chosen = new Set(["a", "gone"]);
        summarizeSelection(chosen, rows);
        expect([...chosen]).toEqual(["a", "gone"]);
    });
});

describe("TableSelectAll", () => {
    it("is empty, mixed and ticked with none, some and all of the rows selected", async () => {
        const user = userEvent.setup();
        render(TableSelectionHarness);
        expect(all().checked).toBe(false);
        expect(all().indeterminate).toBe(false);

        await user.click(row("Ada"));
        expect(all().checked).toBe(false);
        expect(all().indeterminate).toBe(true);

        await user.click(row("Bo"));
        await user.click(row("Dan"));
        // The disabled row is not part of "all".
        expect(all().checked).toBe(true);
        expect(all().indeterminate).toBe(false);
    });

    it("selects every enabled row when pressed while empty or mixed, and clears when all are selected", async () => {
        const user = userEvent.setup();
        const onselection = vi.fn();
        render(TableSelectionHarness, { props: { initial: ["a"], onselection } });
        expect(all().indeterminate).toBe(true);

        await user.click(all());
        expect(onselection).toHaveBeenLastCalledWith(["a", "b", "d"]);
        expect(row("Cia").checked).toBe(false);
        expect(all().checked).toBe(true);

        await user.click(all());
        expect(onselection).toHaveBeenLastCalledWith([]);
        expect(all().checked).toBe(false);
    });

    it("is disabled with no row to select, and says so with no rows at all", async () => {
        const user = userEvent.setup();
        render(TableSelectionHarness, { props: { rows: [{ id: "c", name: "Cia", disabled: true }] } });
        expect(all().disabled).toBe(true);
        expect(row("Cia").disabled).toBe(true);
        await user.click(screen.getByTestId("empty"));
        expect(all().disabled).toBe(true);
        expect(all().checked).toBe(false);
    });

    it("is a column header that Table keeps in view", () => {
        render(TableSelectionHarness);
        const cell = all().closest("th")!;
        expect(cell.getAttribute("scope")).toBe("col");
        expect(cell.hasAttribute("data-table-sort")).toBe(true);
        expect(cell.hasAttribute("data-table-select-all")).toBe(true);
    });
});

describe("TableRowSelect", () => {
    it("names every box from its own row, so no two share a name", () => {
        render(TableSelectionHarness);
        const names = screen.getAllByRole("checkbox").map((box) => box.closest("label")?.textContent?.trim());
        expect(names).toEqual(["Select all rows", "Select Ada", "Select Bo", "Select Cia", "Select Dan"]);
        expect(new Set(names).size).toBe(names.length);
    });

    it("does not draw the name, and does not put aria-selected on a row of a plain table", async () => {
        const user = userEvent.setup();
        render(TableSelectionHarness);
        await user.click(row("Ada"));
        expect(row("Ada").closest("label")!.querySelector("span.sr-only")!.textContent).toBe("Select Ada");
        expect(document.querySelector("[aria-selected]")).toBeNull();
        expect(row("Ada").checked).toBe(true);
    });

    it("cannot select a disabled row, by click or by keyboard", async () => {
        const user = userEvent.setup();
        render(TableSelectionHarness);
        await user.click(row("Cia"));
        await user.tab();
        expect(row("Cia").checked).toBe(false);
        expect(row("Cia").disabled).toBe(true);
    });

    it("is a cell that Table's stacked layout can find", () => {
        render(TableSelectionHarness);
        const cell = row("Ada").closest("td")!;
        expect(cell.classList.contains("table-select-cell")).toBe(true);
        expect(cell.className).toContain("justify-start!");
    });
});

describe("rows that disappear while selected", () => {
    it("the app drops their ids; until then the count never claims them", async () => {
        const user = userEvent.setup();
        // Without pruning: the id stays in the app's set, and is not counted.
        render(TableSelectionHarness, { props: { initial: ["a", "b"], prune: false } });
        await user.click(screen.getByTestId("drop-a"));
        expect(screen.getByTestId("raw").textContent).toBe("a,b");
        expect(status().textContent!.trim()).toBe("1 row selected");
        expect(all().indeterminate).toBe(true);
    });

    it("with pruning, the stale id is gone from the app's set", async () => {
        const user = userEvent.setup();
        render(TableSelectionHarness, { props: { initial: ["a", "b"] } });
        await user.click(screen.getByTestId("drop-a"));
        await waitFor(() => expect(screen.getByTestId("raw").textContent).toBe("b"));
        expect(status().textContent!.trim()).toBe("1 row selected");
    });

    it("an emptied table has nothing selected and the bar goes", async () => {
        const user = userEvent.setup();
        render(TableSelectionHarness, { props: { initial: ["a", "b"] } });
        await user.click(screen.getByTestId("empty"));
        await waitFor(() => expect(bar().getAttribute("role")).toBeNull());
        expect(all().disabled).toBe(true);
        expect(all().indeterminate).toBe(false);
    });
});

describe("TableBulkBar", () => {
    it("has its status in the page before it has words, and no region while nothing is selected", () => {
        render(TableSelectionHarness);
        expect(bar().getAttribute("role")).toBeNull();
        expect(status()).not.toBeNull();
        expect(status().textContent!.trim()).toBe("");
        expect(screen.queryByRole("button", { name: "Clear selection" })).toBeNull();
    });

    it("says how many are selected, with its own singular, and nothing about which", async () => {
        const user = userEvent.setup();
        render(TableSelectionHarness);
        await user.click(row("Ada"));
        expect(status().textContent!.trim()).toBe("1 row selected");
        await user.click(row("Bo"));
        expect(status().textContent!.trim()).toBe("2 rows selected");
        expect(status().textContent).not.toContain("Ada");
        expect(bar().getAttribute("role")).toBe("region");
        expect(bar().getAttribute("aria-label")).toBe("Actions for selected rows");
        // The count is the only live region: the buttons are outside it.
        expect(bar().querySelectorAll('[role="status"], [aria-live]').length).toBe(1);
        expect(status().querySelector("button")).toBeNull();
    });

    it("says the selection was cleared once, silently when it was never there", async () => {
        const user = userEvent.setup();
        render(TableSelectionHarness);
        expect(status().textContent!.trim()).toBe("");
        await user.click(row("Ada"));
        await user.click(screen.getByRole("button", { name: "Clear selection" }));
        expect(status().textContent!.trim()).toBe("Selection cleared");
        expect(status().className).toContain("sr-only");
        await user.click(row("Bo"));
        expect(status().textContent!.trim()).toBe("1 row selected");
    });

    it("Clear empties the selection and puts focus back on the box it came from", async () => {
        const user = userEvent.setup();
        render(TableSelectionHarness);
        await user.click(row("Ada"));
        await user.click(row("Bo"));
        row("Bo").focus();
        await user.click(screen.getByRole("button", { name: "Clear selection" }));
        await waitFor(() => expect(bar().getAttribute("role")).toBeNull());
        await waitFor(() => expect(document.activeElement).toBe(row("Bo")));
        expect(row("Ada").checked).toBe(false);
    });

    it("goes to the table's named select-all, not to the page, when the box it came from is gone too", async () => {
        const user = userEvent.setup();
        render(TableSelectionHarness);
        await user.click(row("Ada"));
        row("Ada").focus();
        // An action that deletes the rows it acts on.
        await user.click(screen.getByTestId("delete"));
        await waitFor(() => expect(bar().getAttribute("role")).toBeNull());
        await waitFor(() => expect(document.activeElement).toBe(all()));
        expect(document.activeElement).not.toBe(document.body);
    });

    it("leaves focus alone when it is not in the bar as the bar goes", async () => {
        const user = userEvent.setup();
        render(TableSelectionHarness);
        await user.click(row("Ada"));
        // The selection ends from outside the bar: its focus is elsewhere.
        await user.click(screen.getByTestId("empty"));
        await waitFor(() => expect(bar().getAttribute("role")).toBeNull());
        expect(document.activeElement).toBe(screen.getByTestId("empty"));
    });

    it("renders the action buttons the app gives it, before Clear", async () => {
        const user = userEvent.setup();
        render(TableSelectionHarness);
        await user.click(row("Ada"));
        const buttons = [...bar().querySelectorAll("button")].map((button) => button.textContent!.trim());
        expect(buttons).toEqual(["Delete", "Clear selection"]);
    });
});

describe("in a stacked Table", () => {
    it("draws the select-all words beside the box, and hides them in a table that scrolls", () => {
        const words = () =>
            [...all().closest("label")!.querySelectorAll("span")].find(
                (span) => span.children.length === 0 && span.textContent === "Select all rows",
            )!;

        render(TableSelectionHarness, { props: { stacked: true } });
        expect(words().className).not.toContain("sr-only");
        cleanup();

        render(TableSelectionHarness, { props: { stacked: "md" } });
        expect(words().className).toBe("md:sr-only");
        cleanup();

        render(TableSelectionHarness);
        expect(words().className).toBe("sr-only");
    });

    it("keeps the table roles, with the new cells in them", async () => {
        render(TableSelectionHarness, { props: { stacked: true, sortable: true } });
        const table = screen.getByRole("table", { name: "People" });
        await waitFor(() => expect(table.querySelector("tbody tr")!.getAttribute("role")).toBe("row"));
        expect(all().closest("th")!.getAttribute("role")).toBe("columnheader");
        expect(row("Ada").closest("td")!.getAttribute("role")).toBe("cell");
        expect(screen.getAllByRole("columnheader").length).toBe(2);
        expect(screen.getAllByRole("row").length).toBe(5);
    });

    it("keeps today's markup for a table without selection", async () => {
        const { default: TableHarness } = await import("./fixtures/TableHarness.svelte");
        const { container } = render(TableHarness, { props: { stacked: "sm" } });
        expect(container.querySelector(".table-select-cell")).toBeNull();
        expect(container.querySelector("[data-table-select-all]")).toBeNull();
    });
});

describe("Checkbox's mixed state", () => {
    it("is the native indeterminate property, drawn as a dash that is not the tick", () => {
        render(Checkbox, { props: { label: "Some", indeterminate: true } });
        const input = screen.getByRole("checkbox") as HTMLInputElement;
        expect(input.indeterminate).toBe(true);
        expect(input.checked).toBe(false);
        const dash = input.closest("label")!.querySelector(".selection-control-mixed")!;
        expect(dash.getAttribute("aria-hidden")).toBe("true");
        expect(dash.querySelector("path")!.getAttribute("d")).toBe("M6 12h12");
    });

    it("a checkbox that never asks for it is not mixed", () => {
        render(Checkbox, { props: { label: "Plain" } });
        expect((screen.getByRole("checkbox") as HTMLInputElement).indeterminate).toBe(false);
    });
});

describe("the box's hit area has no reach on the end side", () => {
    it("the box's row reaches 16px to the start only, and the cell keeps its own px padding", () => {
        render(TableSelectionHarness);
        for (const input of [all(), row("Ada")]) {
            const host = input.closest("label")!.parentElement!;
            for (const name of ["[&>label]:-ms-4", "[&>label]:ps-4", "[&>label]:me-0", "[&>label]:pe-0"]) {
                expect(host.className).toContain(name);
            }
            const cell = input.closest("th, td")!;
            expect(cell.className).toMatch(/(^|\s)px-4(\s|$)/);
            expect(cell.className).not.toMatch(/(^|\s)p[se]-/);
        }
    });

    it("a px-* class on the cell replaces px-4, as it did before (no ps-/pe- is left to win over it)", () => {
        render(TableRowSelect, { props: { label: "Flush", class: "px-0" } });
        const cell = screen.getByRole("checkbox").closest("td")!;
        expect(cell.className).toMatch(/(^|\s)px-0(\s|$)/);
        expect(cell.className).not.toMatch(/(^|\s)px-4(\s|$)/);
        expect(cell.className).not.toMatch(/(^|\s)p[se]-/);
    });

    it("a plain Checkbox keeps its reach on every side", () => {
        render(Checkbox, { props: { label: "Plain" } });
        const label = screen.getByRole("checkbox").closest("label")!;
        expect(label.className).toContain("-m-2");
        expect(label.parentElement!.className).not.toContain("me-0");
    });
});

describe("words", () => {
    it("come from a ZabiStringsProvider, with the plural in the app's language", async () => {
        render(ZabiStringsHarness, {
            kind: "TableSelection",
            strings: {
                tableSelection: {
                    selectAll: "Markera alla rader",
                    selectRow: (label: string) => `Markera ${label}`,
                    selected: (count: number) => (count === 1 ? "1 rad vald" : `${count} rader valda`),
                    cleared: "Markeringen rensades",
                    clear: "Rensa markering",
                    actions: "Åtgärder för markerade rader",
                    nothingSelected: "Ingenting markerat",
                },
            },
        });
        expect(screen.getByRole("checkbox", { name: "Markera alla rader" })).toBeTruthy();
        expect(screen.getByRole("checkbox", { name: "Markera Ada" })).toBeTruthy();
        expect(screen.getByRole("region", { name: "Åtgärder för markerade rader" })).toBeTruthy();
        expect(statusIn(screen.getByRole("region")).textContent!.trim()).toBe("2 rader valda");
        expect(screen.getByRole("button", { name: "Rensa markering" })).toBeTruthy();
        const user = userEvent.setup();
        await user.click(screen.getByRole("checkbox", { name: "Markera Bo" }));
        expect(statusIn(screen.getByRole("region")).textContent!.trim()).toBe("1 rad vald");
    });

    it("are today's English without a provider", () => {
        expect(TABLE_SELECTION_STRINGS.selectAll).toBe("Select all rows");
        expect(TABLE_SELECTION_STRINGS.selectRow("Ada")).toBe("Select Ada");
        expect(TABLE_SELECTION_STRINGS.selected(1)).toBe("1 row selected");
        expect(TABLE_SELECTION_STRINGS.selected(0)).toBe("0 rows selected");
        expect(TABLE_SELECTION_STRINGS.selected(12)).toBe("12 rows selected");
    });
});
