import { cleanup, render, screen, waitFor } from "@testing-library/svelte";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";

import Checkbox from "../src/components/atoms/Checkbox.svelte";
import TableBulkBar from "../src/components/molecules/TableBulkBar.svelte";
import { FOCUS_FOLLOW_MS } from "../src/components/util/table-selection.js";
import TableSelectionHarness from "./fixtures/TableSelectionHarness.svelte";

afterEach(cleanup);

const all = () => screen.getByRole("checkbox", { name: /select all rows/i }) as HTMLInputElement;
const row = (name: string) => screen.getByRole("checkbox", { name: `Select ${name}` }) as HTMLInputElement;
const bar = () => screen.getByTestId("bar");
const status = () => bar().querySelector('[role="status"]') as HTMLElement;
const words = () => status().textContent!.trim();
const clear = () => screen.getByRole("button", { name: "Clear selection" });

describe("Checkbox's mixed mark", () => {
    it("is not in a Checkbox that is not given indeterminate", () => {
        const { container } = render(Checkbox, { props: { label: "Plain" } });
        expect(container.querySelector(".selection-control-mixed")).toBeNull();
        expect((screen.getByRole("checkbox") as HTMLInputElement).indeterminate).toBe(false);
    });

    it("is there for indeterminate true or false, follows it, and appears if it is given later", async () => {
        const { container, rerender } = render(Checkbox, { props: { label: "A" } });
        expect(container.querySelector(".selection-control-mixed")).toBeNull();
        await rerender({ label: "A", indeterminate: false });
        expect(container.querySelector(".selection-control-mixed")).not.toBeNull();
        const input = screen.getByRole("checkbox") as HTMLInputElement;
        expect(input.indeterminate).toBe(false);
        await rerender({ label: "A", indeterminate: true });
        expect(input.indeterminate).toBe(true);
        await rerender({ label: "A", indeterminate: false });
        expect(input.indeterminate).toBe(false);
    });

    it("without the prop, a native indeterminate set by the page is the browser's mixed but draws no dash", () => {
        const { container } = render(Checkbox, { props: { label: "Page" } });
        const input = screen.getByRole("checkbox") as HTMLInputElement;
        input.indeterminate = true;
        expect(input.indeterminate).toBe(true);
        expect(container.querySelector(".selection-control-mixed")).toBeNull();
    });
});

describe("TableBulkBar keeps what makes it a bar", () => {
    it("runs the app's onfocusin as well as its own, and keeps tabindex -1", async () => {
        const onfocusin = vi.fn();
        render(TableBulkBar, { props: { count: 2, onfocusin, tabindex: 0, "data-testid": "own" } as never });
        const host = screen.getByTestId("own");
        expect(host.getAttribute("tabindex")).toBe("-1");
        const button = screen.getByRole("button", { name: "Clear selection" });
        button.focus();
        expect(onfocusin).toHaveBeenCalledTimes(1);
    });

    it("an undefined word in strings does not replace the default", () => {
        render(TableBulkBar, { props: { count: 1, strings: { clear: undefined, cleared: "Rensad" } } });
        expect(screen.getByRole("button", { name: "Clear selection" })).toBeTruthy();
        expect(screen.getByRole("region", { name: "Actions for selected rows" })).toBeTruthy();
    });
});

describe("Selection cleared", () => {
    it("is said when Clear was pressed here", async () => {
        const user = userEvent.setup();
        render(TableSelectionHarness);
        await user.click(row("Ada"));
        await user.click(clear());
        expect(words()).toBe("Selection cleared");
    });

    it("is not said when the selection goes to none by unticking, by Delete, or by a loss of rows", async () => {
        const user = userEvent.setup();
        render(TableSelectionHarness);
        await user.click(row("Ada"));
        await user.click(row("Ada"));
        expect(words(), "unticked").toBe("");

        await user.click(row("Bo"));
        expect(words()).toBe("1 row selected");
        await user.click(screen.getByTestId("delete"));
        await waitFor(() => expect(bar().getAttribute("role")).toBeNull());
        expect(words(), "deleted").toBe("");

        await user.click(screen.getByTestId("back"));
        await user.click(row("Dan"));
        expect(words()).toBe("1 row selected");
        await user.click(screen.getByTestId("empty"));
        await waitFor(() => expect(bar().getAttribute("role")).toBeNull());
        expect(words(), "the rows went").toBe("");
    });

    it("is not left over from an earlier Clear: select again, then delete", async () => {
        const user = userEvent.setup();
        render(TableSelectionHarness);
        await user.click(row("Ada"));
        await user.click(clear());
        expect(words()).toBe("Selection cleared");
        await user.click(row("Bo"));
        expect(words(), "replaced by the count").toBe("1 row selected");
        await user.click(screen.getByTestId("delete"));
        await waitFor(() => expect(bar().getAttribute("role")).toBeNull());
        expect(words()).toBe("");
    });

    it("a Clear the app ignored does not make a later delete say it", async () => {
        const user = userEvent.setup();
        // An app that does not clear on onclear: the count stays.
        const { rerender } = render(TableBulkBar, { props: { count: 2, onclear: () => {} } });
        const text = () => screen.getByRole("status").textContent!.trim();
        expect(text()).toBe("2 rows selected");
        await user.click(clear());
        expect(text(), "the count is still true").toBe("2 rows selected");
        // The selection later goes some other way.
        await rerender({ count: 0, onclear: () => {} });
        expect(text()).toBe("");
    });
});

describe("where focus goes when the bar goes", () => {
    it("is not the box of an earlier visit when focus came into the bar from nowhere", async () => {
        const user = userEvent.setup();
        render(TableSelectionHarness);
        await user.click(row("Ada"));
        await user.click(row("Bo"));
        // Visit one: from Bo, then away to the page.
        row("Bo").focus();
        clear().focus();
        screen.getByTestId("back").focus();
        expect(document.body.contains(row("Bo")), "the old box is still there").toBe(true);
        // Visit two: from nowhere (a mouse focus with no related target).
        (document.activeElement as HTMLElement).blur();
        clear().focus();
        expect(bar().contains(document.activeElement)).toBe(true);
        await user.keyboard("{Enter}");
        await waitFor(() => expect(bar().getAttribute("role")).toBeNull());
        await waitFor(() => expect(document.activeElement).toBe(all()));
        expect(document.activeElement).not.toBe(row("Bo"));
    });

    it("is not a box that has become inert or hidden", async () => {
        const user = userEvent.setup();
        render(TableSelectionHarness);
        await user.click(row("Bo"));
        row("Bo").focus();
        clear().focus();
        row("Bo").closest("tr")!.setAttribute("inert", "");
        expect(row("Bo").closest("[inert]"), "setup: the box is inert").not.toBeNull();
        await user.keyboard("{Enter}");
        await waitFor(() => expect(bar().getAttribute("role")).toBeNull());
        await waitFor(() => expect(document.activeElement).toBe(all()));
    });

    it("after a delete is the named select-all box, not an unnamed blank bar", async () => {
        const user = userEvent.setup();
        render(TableSelectionHarness);
        await user.click(row("Ada"));
        row("Ada").focus();
        await user.click(screen.getByTestId("delete"));
        await waitFor(() => expect(bar().getAttribute("role")).toBeNull());
        await waitFor(() => expect(document.activeElement).toBe(all()));
        // The bar is not a labelled region while it is empty, and says nothing to repeat.
        expect(bar().getAttribute("aria-label")).toBeNull();
        expect(words()).toBe("");
    });

    it("is the table's first usable control when select-all is disabled", async () => {
        const user = userEvent.setup();
        render(TableSelectionHarness, { props: { sortable: true, rows: [{ id: "a", name: "Ada" }, { id: "c", name: "Cia", disabled: true }] } });
        await user.click(row("Ada"));
        row("Ada").focus();
        await user.click(screen.getByTestId("delete"));
        await waitFor(() => expect(bar().getAttribute("role")).toBeNull());
        // Only a disabled row is left: select-all is off, the sort button is the first control.
        await waitFor(() => expect(document.activeElement).toBe(screen.getByRole("button", { name: "Name" })));
    });

    it("is the app's returnFocus when it names one and the box is gone", async () => {
        const user = userEvent.setup();
        const { default: Harness } = await import("./fixtures/TableBulkBarFocusHarness.svelte");
        render(Harness);
        await user.click(screen.getByTestId("hold"));
        await user.click(screen.getByTestId("drop"));
        await waitFor(() => expect(screen.getByTestId("bar").getAttribute("role")).toBeNull());
        await waitFor(() => expect(document.activeElement).toBe(screen.getByTestId("chosen")));
    });

    it("is the bar itself only when nothing else can take it", async () => {
        const user = userEvent.setup();
        const { default: Harness } = await import("./fixtures/TableBulkBarFocusHarness.svelte");
        render(Harness, { props: { chosen: false } });
        await user.click(screen.getByTestId("hold"));
        await user.click(screen.getByTestId("drop"));
        await waitFor(() => expect(document.activeElement).toBe(screen.getByTestId("bar")));
        // Not the "Actions" region any more: a name for what it is while it holds focus.
        expect(screen.getByTestId("bar").getAttribute("role")).toBe("group");
    });

    it("never takes focus the person has moved on", async () => {
        const user = userEvent.setup();
        render(TableSelectionHarness);
        await user.click(row("Ada"));
        await user.click(screen.getByTestId("empty"));
        await waitFor(() => expect(bar().getAttribute("role")).toBeNull());
        expect(document.activeElement).toBe(screen.getByTestId("empty"));
    });

    it("clear first and remove the rows in the same update: focus stays on a control that is still there", async () => {
        const user = userEvent.setup();
        render(TableSelectionHarness);
        await user.click(row("Dan"));
        row("Dan").focus();
        await user.click(screen.getByTestId("delete"));
        await waitFor(() => expect(bar().getAttribute("role")).toBeNull());
        await waitFor(() => expect(document.activeElement).toBe(all()));
        expect(document.activeElement).not.toBe(document.body);
    });
});

describe("the bar after the table", () => {
    it("counts, announces and clears the same", async () => {
        const user = userEvent.setup();
        render(TableSelectionHarness, { props: { barAfter: true } });
        const table = screen.getByRole("table");
        expect(table.compareDocumentPosition(bar()) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
        await user.click(row("Dan"));
        expect(words()).toBe("1 row selected");
        row("Dan").focus();
        await user.click(clear());
        expect(words()).toBe("Selection cleared");
        await waitFor(() => expect(document.activeElement).toBe(row("Dan")));
    });

    it("sends focus to the table's select-all after a delete, found before the bar", async () => {
        const user = userEvent.setup();
        render(TableSelectionHarness, { props: { barAfter: true } });
        await user.click(row("Dan"));
        row("Dan").focus();
        await user.click(screen.getByTestId("delete"));
        await waitFor(() => expect(bar().getAttribute("role")).toBeNull());
        await waitFor(() => expect(document.activeElement).toBe(all()));
        expect(words()).toBe("");
    });
});

describe("which table the bar sends focus to", () => {
    /** Raises the bar, then presses Drop in the bar named `testid`: its box is gone, so the bar falls back. */
    async function dropIn(props: Record<string, unknown>, testid = "bar") {
        const user = userEvent.setup();
        const { default: Harness } = await import("./fixtures/TableBulkBarTablesHarness.svelte");
        render(Harness, { props: props as never });
        await user.click(screen.getByTestId("hold"));
        expect(screen.getByTestId(testid).getAttribute("role"), "setup: the bar is up").toBe("region");
        await user.click(screen.getByTestId(`drop-${testid}`));
        await waitFor(() => expect(screen.getByTestId(testid).getAttribute("role")).not.toBe("region"));
        return user;
    }
    const focused = () => document.activeElement as HTMLElement;
    const named = (name: string) => screen.getByRole("checkbox", { name });

    it("the bar before a single table: that table", async () => {
        await dropIn({ layout: "bar-table" });
        await waitFor(() => expect(focused()).toBe(named("Select all A")));
    });

    it("the bar after a single table: that table", async () => {
        await dropIn({ layout: "table-bar" });
        await waitFor(() => expect(focused()).toBe(named("Select all A")));
    });

    it("a table in wrappers, in the bar's own section: that table, not the one in the next section", async () => {
        await dropIn({ layout: "wrapped" });
        await waitFor(() => expect(focused()).toBe(named("Select all A")));
    });

    it("[bar A][table A][bar B][table B]: bar B does not land in table A", async () => {
        await dropIn({ layout: "barA-A-barB-B" }, "barB");
        await waitFor(() => expect(focused()).toBe(screen.getByTestId("barB")));
        expect(focused()).not.toBe(named("Select all A"));
    });

    it("[table A][bar][table B]: neither table is guessed", async () => {
        await dropIn({ layout: "A-bar-B" });
        await waitFor(() => expect(focused()).toBe(screen.getByTestId("bar")));
    });

    it("[table A][bar][heading][table B]: the nearer table is not assumed to be the bar's", async () => {
        await dropIn({ layout: "A-bar-heading-B" });
        await waitFor(() => expect(focused()).toBe(screen.getByTestId("bar")));
    });

    it("a table inside a table: not guessed", async () => {
        await dropIn({ layout: "nested" });
        await waitFor(() => expect(focused()).toBe(screen.getByTestId("bar")));
    });

    it("tableId names the table, whichever side it is on", async () => {
        await dropIn({ layout: "A-bar-B", tableId: "table-b" });
        await waitFor(() => expect(focused()).toBe(named("Select all B")));
    });

    it("tableId with two bars and two tables: bar B goes to table B", async () => {
        await dropIn({ layout: "barA-A-barB-B", tableId: "table-b" }, "barB");
        await waitFor(() => expect(focused()).toBe(named("Select all B")));
    });

    it("a tableId that is not on the page is not replaced by a guess", async () => {
        await dropIn({ layout: "bar-table", tableId: "missing" });
        await waitFor(() => expect(focused()).toBe(screen.getByTestId("bar")));
    });

    it("returnFocus decides, over the neighbour", async () => {
        await dropIn({ layout: "table-bar", withReturnFocus: true });
        await waitFor(() => expect(focused()).toBe(screen.getByTestId("chosen")));
    });
});

describe("the bar as the last place for focus", () => {
    async function landOnBar() {
        const user = userEvent.setup();
        const { default: Harness } = await import("./fixtures/TableBulkBarTablesHarness.svelte");
        render(Harness, { props: { layout: "none" } });
        await user.click(screen.getByTestId("hold"));
        await user.click(screen.getByTestId("drop-bar"));
        const host = screen.getByTestId("bar");
        await waitFor(() => expect(document.activeElement).toBe(host));
        return { user, host };
    }

    it("has a name and a role while it holds focus, and the name is right with nothing selected", async () => {
        const { host } = await landOnBar();
        expect(host.getAttribute("role")).toBe("group");
        expect(host.getAttribute("aria-label")).toBe("Nothing selected");
        // Nothing is said twice: the status stays silent.
        expect(host.querySelector('[role="status"]')!.textContent!.trim()).toBe("");
    });

    it("is not a landmark or a labelled group once focus has left", async () => {
        const { user, host } = await landOnBar();
        await user.click(screen.getByTestId("chosen"));
        await waitFor(() => expect(host.getAttribute("role")).toBeNull());
        expect(host.getAttribute("aria-label")).toBeNull();
    });

    it("lets Tab go on to the next control after the bar", async () => {
        const { user } = await landOnBar();
        await user.tab();
        expect(document.activeElement).toBe(screen.getByTestId("chosen"));
    });

    it("is not labelled without ever having held focus", async () => {
        const { default: Harness } = await import("./fixtures/TableBulkBarTablesHarness.svelte");
        render(Harness, { props: { layout: "none" } });
        expect(screen.getByTestId("bar").getAttribute("role")).toBeNull();
        expect(screen.getByTestId("bar").getAttribute("aria-label")).toBeNull();
    });
});

describe("Selection cleared does not stay", () => {
    const text = () => screen.getByRole("status").textContent!.trim();

    /** A bar whose Clear empties the count, as an app's does. */
    async function pressClear(count = 2) {
        const user = userEvent.setup();
        const handle: { rerender?: (props: object) => Promise<void> } = {};
        const view = render(TableBulkBar, { props: { count, onclear: () => void handle.rerender?.({ count: 0 }) } });
        handle.rerender = view.rerender;
        await user.click(screen.getByRole("button", { name: "Clear selection" }));
        await waitFor(() => expect(text()).toBe("Selection cleared"));
        return view;
    }

    it("goes at the next key press, but not at a held key repeating", async () => {
        const view = await pressClear();
        document.dispatchEvent(new KeyboardEvent("keydown", { key: "Enter", repeat: true, bubbles: true }));
        await new Promise((resolve) => setTimeout(resolve, 20));
        expect(text(), "a key held down is the press that cleared it").toBe("Selection cleared");
        document.dispatchEvent(new KeyboardEvent("keydown", { key: "ArrowDown", bubbles: true }));
        await waitFor(() => expect(text()).toBe(""));

        await view.rerender({ count: 1 });
        expect(text()).toBe("1 row selected");
    });

    it("goes at the next pointer press", async () => {
        await pressClear(1);
        document.dispatchEvent(new Event("pointerdown", { bubbles: true }));
        await waitFor(() => expect(text()).toBe(""));
    });

    it("is replaced by the count when something is selected again, and leaves no listener behind", async () => {
        const spy = vi.spyOn(document, "removeEventListener");
        const view = await pressClear();
        await view.rerender({ count: 3 });
        expect(text()).toBe("3 rows selected");
        expect(spy.mock.calls.some(([type]) => type === "keydown")).toBe(true);
        expect(spy.mock.calls.some(([type]) => type === "pointerdown")).toBe(true);
        spy.mockRestore();
    });
});

describe("the bar when focus cannot be placed on it", () => {
    async function dropWith(prepare: (host: HTMLElement) => void) {
        const user = userEvent.setup();
        const { default: Harness } = await import("./fixtures/TableBulkBarTablesHarness.svelte");
        render(Harness, { props: { layout: "none" } });
        await user.click(screen.getByTestId("hold"));
        const host = screen.getByTestId("bar");
        prepare(host);
        await user.click(screen.getByTestId("drop-bar"));
        await waitFor(() => expect(host.getAttribute("role")).not.toBe("region"));
        // Let the bar's own ticks run.
        await new Promise((resolve) => setTimeout(resolve, 20));
        return host;
    }

    it("takes back the name it set when focus does not land", async () => {
        const host = await dropWith((el) => {
            // The browser refuses: nothing moves.
            Object.defineProperty(el, "focus", { value: () => {} });
        });
        expect(host.getAttribute("aria-label")).toBeNull();
        expect(host.getAttribute("role")).toBeNull();
    });

    it("looks again after its last wait: focus moved on meanwhile is not taken, and the name goes", async () => {
        const host = await dropWith((el) => {
            // As the temporary name appears, focus moves on to the next control.
            new MutationObserver(() => {
                if (el.getAttribute("aria-label")) screen.getByTestId("chosen").focus();
            }).observe(el, { attributes: true, attributeFilter: ["aria-label"] });
        });
        expect(document.activeElement).toBe(screen.getByTestId("chosen"));
        expect(host.getAttribute("aria-label")).toBeNull();
        expect(host.getAttribute("role")).toBeNull();
    });
});

describe("rows removed after an await", () => {
    const gone = () => expect(screen.queryByRole("checkbox", { name: "Select Dan" })).toBeNull();

    it("focus that was on a row, lost with it, goes to select-all", async () => {
        const user = userEvent.setup();
        render(TableSelectionHarness, { props: { deleteLater: true } });
        await user.click(row("Dan"));
        row("Dan").focus();
        await user.click(screen.getByTestId("delete"));
        await waitFor(() => expect(bar().getAttribute("role")).toBeNull());
        await waitFor(() => expect(document.activeElement).toBe(row("Dan")));
        await waitFor(gone);
        await waitFor(() => expect(document.activeElement).toBe(all()));
    });

    it("does not take focus the person has moved to something else", async () => {
        const user = userEvent.setup();
        render(TableSelectionHarness, { props: { deleteLater: true } });
        await user.click(row("Dan"));
        await user.click(screen.getByTestId("delete"));
        await waitFor(() => expect(document.activeElement).toBe(row("Dan")));
        screen.getByTestId("drop-a").focus();
        await waitFor(gone);
        expect(document.activeElement).toBe(screen.getByTestId("drop-a"));
    });

    it("does not take focus the person has let go of", async () => {
        const user = userEvent.setup();
        render(TableSelectionHarness, { props: { deleteLater: true } });
        await user.click(row("Dan"));
        await user.click(screen.getByTestId("delete"));
        await waitFor(() => expect(document.activeElement).toBe(row("Dan")));
        // The window has focus (jsdom's does not say so): this is the person's own click on empty page.
        const hasFocus = vi.spyOn(document, "hasFocus").mockReturnValue(true);
        try {
            (document.activeElement as HTMLElement).blur();
            await waitFor(gone);
            expect(document.activeElement).toBe(document.body);
        } finally {
            hasFocus.mockRestore();
        }
    });

    it("gives up after FOCUS_FOLLOW_MS: rows that go later than that are the app's to handle", async () => {
        vi.useFakeTimers({ shouldAdvanceTime: true });
        try {
            const user = userEvent.setup({ advanceTimers: (ms) => vi.advanceTimersByTime(ms) });
            render(TableSelectionHarness, { props: { deleteLater: true, deleteDelay: FOCUS_FOLLOW_MS + 1000 } });
            await user.click(row("Dan"));
            await user.click(screen.getByTestId("delete"));
            await vi.advanceTimersByTimeAsync(100);
            expect(document.activeElement).toBe(row("Dan"));
            await vi.advanceTimersByTimeAsync(FOCUS_FOLLOW_MS + 2000);
            gone();
            expect(document.activeElement).toBe(document.body);
        } finally {
            vi.useRealTimers();
        }
    });

    it("stops watching when the bar is taken away", async () => {
        const user = userEvent.setup();
        const { unmount } = render(TableSelectionHarness, { props: { deleteLater: true } });
        await user.click(row("Dan"));
        await user.click(screen.getByTestId("delete"));
        await waitFor(() => expect(document.activeElement).toBe(row("Dan")));
        const spy = vi.spyOn(MutationObserver.prototype, "disconnect");
        unmount();
        expect(spy).toHaveBeenCalled();
        spy.mockRestore();
    });
});

describe("the watch after focus was put back: window blur, in-place changes, unmount", () => {
    const gone = () => expect(screen.queryByRole("checkbox", { name: "Select Dan" })).toBeNull();

    async function placedOnDan(props: Record<string, unknown>) {
        const user = userEvent.setup();
        render(TableSelectionHarness, { props: { deleteLater: true, ...props } as never });
        await user.click(row("Dan"));
        await user.click(screen.getByTestId("delete"));
        await waitFor(() => expect(document.activeElement).toBe(row("Dan")));
    }

    it("a window that loses focus (another tab) does not end the watch", async () => {
        const hasFocus = vi.spyOn(document, "hasFocus").mockReturnValue(false);
        try {
            await placedOnDan({});
            // The window blurs: the box loses focus while it is still there.
            row("Dan").blur();
            await waitFor(gone);
            await waitFor(() => expect(document.activeElement).toBe(all()));
        } finally {
            hasFocus.mockRestore();
        }
    });

    it("when the window gets focus back the watch is still running", async () => {
        const hasFocus = vi.spyOn(document, "hasFocus").mockReturnValue(false);
        try {
            await placedOnDan({ deleteDelay: 300 });
            row("Dan").blur();
            hasFocus.mockReturnValue(true);
            window.dispatchEvent(new Event("focus"));
            await waitFor(gone);
            await waitFor(() => expect(document.activeElement).toBe(all()));
        } finally {
            hasFocus.mockRestore();
        }
    });

    it("a box disabled in place, with the rows still there, is not left holding focus", async () => {
        await placedOnDan({ deleteDelay: 4000 });
        row("Dan").disabled = true;
        await waitFor(() => expect(document.activeElement).toBe(all()));
    });

    it("a row hidden in place moves focus on too", async () => {
        await placedOnDan({ deleteDelay: 4000 });
        row("Dan").closest("tr")!.hidden = true;
        await waitFor(() => expect(document.activeElement).toBe(all()));
    });

    it("a row made inert in place moves focus on too", async () => {
        await placedOnDan({ deleteDelay: 4000 });
        row("Dan").closest("tr")!.setAttribute("inert", "");
        await waitFor(() => expect(document.activeElement).toBe(all()));
    });

    it("a bar taken away before the watch would start leaves no listener behind", async () => {
        const added: string[] = [];
        const removed: string[] = [];
        const add = vi.spyOn(document, "addEventListener").mockImplementation(function (this: Document, type: string, ...rest: unknown[]) {
            added.push(type);
            return (EventTarget.prototype.addEventListener as (...a: unknown[]) => void).call(this, type, ...rest);
        } as never);
        const remove = vi.spyOn(document, "removeEventListener").mockImplementation(function (this: Document, type: string, ...rest: unknown[]) {
            removed.push(type);
            return (EventTarget.prototype.removeEventListener as (...a: unknown[]) => void).call(this, type, ...rest);
        } as never);
        try {
            const outside = document.createElement("button");
            document.body.append(outside);
            const view = render(TableBulkBar, { props: { count: 1, returnFocus: () => outside } });
            screen.getByRole("button", { name: "Clear selection" }).focus();
            void view.rerender({ count: 0 });
            // Gone before the bar has put focus back.
            view.unmount();
            await new Promise((resolve) => setTimeout(resolve, 50));
            const open = (type: string) => added.filter((t) => t === type).length - removed.filter((t) => t === type).length;
            expect(open("focusin")).toBe(0);
            expect(open("focusout")).toBe(0);
            outside.remove();
        } finally {
            add.mockRestore();
            remove.mockRestore();
        }
    });
});
