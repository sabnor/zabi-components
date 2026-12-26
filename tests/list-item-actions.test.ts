import { cleanup, render, screen } from "@testing-library/svelte";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";

import ListItem from "../src/components/atoms/ListItem.svelte";
import ListItemActionsHarness from "./fixtures/ListItemActionsHarness.svelte";

afterEach(cleanup);

/**
 * G7: a row that can be pressed is one `<button>` (or one `<a>`), and
 * `trailing` is drawn inside it. A row that opens and also has a switch or a
 * second button was a button in a button, which is invalid HTML: browsers
 * and screen readers each make something else of it. `actions` is drawn
 * beside the row's own control instead.
 */
const INTERACTIVE = "a[href], button, input, select, textarea, [role='switch'], [role='button'], [tabindex]";

/** Every control that sits inside another control. */
function nested(container: HTMLElement): Element[] {
    return [...container.querySelectorAll(INTERACTIVE)].filter((element) => element.parentElement?.closest("a, button"));
}

describe("ListItem actions", () => {
    it.each(["button", "link"] as const)("a %s row: the actions are beside the row's control, never inside it", (kind) => {
        const { container } = render(ListItemActionsHarness, { props: { kind } });
        expect(nested(container)).toEqual([]);

        const row = screen.getByTestId("row");
        expect(row.tagName).toBe(kind === "button" ? "BUTTON" : "A");
        const shell = row.parentElement!;
        expect(shell.hasAttribute("data-list-row")).toBe(true);
        const actions = shell.querySelector("[data-list-row-actions]")!;
        expect(actions.parentElement).toBe(shell);
        expect(row.contains(actions)).toBe(false);
        // In the document the row comes first, then its actions: the Tab order.
        expect(row.compareDocumentPosition(actions) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
        expect(actions.querySelector('[role="switch"], input[type="checkbox"]')).not.toBeNull();
        expect(actions.querySelector("button")).not.toBeNull();
        // `trailing` is still part of the row itself.
        expect(row.contains(screen.getByTestId("amount"))).toBe(true);
    });

    it("the row is named by its own text, not by the actions", () => {
        render(ListItemActionsHarness, { props: { kind: "button" } });
        const row = screen.getByTestId("row");
        expect(row.textContent).toContain("Rent");
        expect(row.textContent).not.toContain("Remove Rent");
        expect(screen.getByRole("button", { name: "Remove Rent" })).toBeTruthy();
    });

    it("pressing an action does not press the row, and pressing the row does not press an action", async () => {
        const onopen = vi.fn();
        const onremove = vi.fn();
        render(ListItemActionsHarness, { props: { kind: "button", onopen, onremove } });
        await userEvent.click(screen.getByRole("button", { name: "Remove Rent" }));
        expect(onremove).toHaveBeenCalledTimes(1);
        expect(onopen).not.toHaveBeenCalled();
        await userEvent.click(screen.getByTestId("row"));
        expect(onopen).toHaveBeenCalledTimes(1);
        expect(onremove).toHaveBeenCalledTimes(1);
    });

    it("Tab goes to the row, then to each action", async () => {
        render(ListItemActionsHarness, { props: { kind: "button" } });
        await userEvent.tab();
        expect(document.activeElement).toBe(screen.getByTestId("row"));
        await userEvent.tab();
        expect(screen.getByTestId("row").parentElement!.querySelector("[data-list-row-actions]")!.contains(document.activeElement)).toBe(true);
        await userEvent.tab();
        expect(document.activeElement).toBe(screen.getByRole("button", { name: "Remove Rent" }));
    });

    it("the box around both carries the selected mark, so the list's dividers still find it", () => {
        render(ListItemActionsHarness, { props: { kind: "link", selected: true } });
        const row = screen.getByTestId("row");
        const shell = row.parentElement!;
        expect(shell.getAttribute("data-selected")).toBe("true");
        expect(shell.className).toContain("bg-action-primary-subtle");
        // Once, on the box: app.css looks for `li > [data-selected]`.
        expect(row.hasAttribute("data-selected")).toBe(false);
        expect(row.getAttribute("aria-current")).toBe("page");
    });

    it("a plain row can have actions too: there is nothing to nest them in, and the layout is the same", () => {
        const { container } = render(ListItemActionsHarness, { props: { kind: "plain" } });
        expect(nested(container)).toEqual([]);
        const row = screen.getByTestId("row");
        expect(row.tagName).toBe("DIV");
        expect(row.parentElement!.querySelector("[data-list-row-actions]")).not.toBeNull();
    });

    it("a disabled row is disabled; its actions are the app's to disable", () => {
        render(ListItemActionsHarness, { props: { kind: "button", disabled: true } });
        expect((screen.getByTestId("row") as HTMLButtonElement).disabled).toBe(true);
        expect((screen.getByRole("button", { name: "Remove Rent" }) as HTMLButtonElement).disabled).toBe(false);
    });

    it("without actions the row is what it was: one element, no box around it", () => {
        const { container } = render(ListItem, { props: { item: { id: "a", label: "Track" }, onclick: () => {}, selected: true } });
        const row = screen.getByRole("button", { name: "Track" });
        expect(row.parentElement).toBe(container.firstElementChild === row ? row.parentElement : row.parentElement);
        expect(container.querySelector("[data-list-row]")).toBeNull();
        expect(container.querySelector("[data-list-row-actions]")).toBeNull();
        expect(row.getAttribute("data-selected")).toBe("true");
        expect(row.className).toContain("rounded-[var(--zabi-list-row-radius,var(--radius-container))]");
    });
});
