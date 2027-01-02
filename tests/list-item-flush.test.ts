import { cleanup, render, screen } from "@testing-library/svelte";
import { afterEach, describe, expect, it } from "vitest";

import List from "../src/components/atoms/List.svelte";
import ListItemActionsHarness from "./fixtures/ListItemActionsHarness.svelte";

afterEach(cleanup);

const items = [
    { id: "a", label: "Alpha" },
    { id: "b", label: "Beta" },
];

const names = (element: Element) => element.className.split(/\s+/);

describe("flush rows", () => {
    it.each([
        ["links", { items: items.map((item) => ({ ...item, href: `/${item.id}` })) }],
        ["buttons", { items, onclick: () => {} }],
        ["plain rows", { items }],
    ])("%s: no padding or edge at the sides, square, and marked for the divider", (_, props) => {
        render(List, { props: { ...props, flush: true } });
        expect(names(screen.getByRole("list"))).toContain("rounded-none");
        for (const li of screen.getAllByRole("listitem")) {
            const row = li.firstElementChild!;
            expect(names(row).filter((name) => /^(p[xlrse]-|rounded-\[)/.test(name))).toEqual([]);
            expect(names(row)).toEqual(expect.arrayContaining(["py-3", "border-y", "rounded-none"]));
            expect(names(row)).not.toContain("border");
            expect(row.hasAttribute("data-flush")).toBe(true);
        }
    });

    it("a row with actions: the box that holds them is flush and carries the mark, once", () => {
        const { container } = render(ListItemActionsHarness, { props: { kind: "link", flush: true } });
        const row = container.querySelector("[data-list-row]")!;
        expect(row.hasAttribute("data-flush")).toBe(true);
        expect(names(row)).not.toContain("pe-4");
        expect(names(row)).toContain("gap-2");
        // The ring is drawn inside the row: at the sides there may be nothing outside it.
        expect(screen.getByTestId("row").className).toContain("focus-visible:[--tw-ring-offset-shadow:inset_");
        expect(container.querySelectorAll("[data-flush]")).toHaveLength(1);
        expect(names(screen.getByTestId("row"))).not.toContain("px-4");
    });

    it("is off unless asked for: the row is as it was", () => {
        render(List, { props: { items, onclick: () => {} } });
        expect(screen.getByRole("list").className).toBe(
            "list-dividers space-y-1 rounded-[var(--zabi-list-row-radius,var(--radius-container))]",
        );
        const row = screen.getAllByRole("button")[0];
        expect(row.className).toBe(
            "focus-ring flex w-full items-center rounded-[var(--zabi-list-row-radius,var(--radius-container))] border transition-colors duration-(--duration-base) " +
                "group flex items-center gap-3 px-4 py-3 pr-5 text-left cursor-pointer " +
                "border-[color:var(--zabi-list-row-border-color,transparent)] hover:bg-surface-hover focus-visible:bg-surface-hover active:bg-surface-active",
        );
        expect(row.hasAttribute("data-flush")).toBe(false);
    });
});
