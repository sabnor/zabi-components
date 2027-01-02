import { cleanup, fireEvent, render, screen } from "@testing-library/svelte";
import { afterEach, describe, expect, it, vi } from "vitest";

import ListItem from "../src/components/atoms/ListItem.svelte";

/**
 * `unavailable` on a row, as on Button: it refuses a press and can still be
 * focused. That focus stays is in playwright/list-item-unavailable.spec.ts.
 */

afterEach(cleanup);
const item = { id: "invoice", label: "Invoice", description: "From the second order" };

describe("ListItem unavailable", () => {
    it("a button row is aria-disabled and focusable, and its press ends there", async () => {
        const onclick = vi.fn();
        const { rerender } = render(ListItem, { props: { item: { ...item, unavailable: true }, onclick } });
        const row = screen.getByRole("button", { name: /Invoice/ }) as HTMLButtonElement;
        expect(row.disabled).toBe(false);
        expect(row.getAttribute("aria-disabled")).toBe("true");
        expect(await fireEvent.click(row)).toBe(false);
        expect(onclick).not.toHaveBeenCalled();
        await rerender({ item, onclick });
        expect(row.hasAttribute("aria-disabled")).toBe(false);
        await fireEvent.click(row);
        expect(onclick).toHaveBeenCalledTimes(1);
    });

    it("a link row has no address, stays a Tab stop, and gets both back", async () => {
        const link = { ...item, href: "/pay" };
        const { rerender } = render(ListItem, { props: { item: { ...link, unavailable: true }, selected: true } });
        const row = screen.getByRole("link", { name: /Invoice/ });
        expect(row.hasAttribute("href")).toBe(false);
        expect(row.getAttribute("tabindex")).toBe("0");
        expect(row.getAttribute("aria-disabled")).toBe("true");
        expect(row.getAttribute("aria-current")).toBe("page");
        await rerender({ item: link, selected: true });
        expect(row.getAttribute("href")).toBe("/pay");
        await vi.waitFor(() => expect(row.hasAttribute("tabindex")).toBe(false));
        expect(row.hasAttribute("role")).toBe(false);
    });

    it("dims the label and not the description, and has no hover or pressed fill", () => {
        render(ListItem, { props: { item: { ...item, unavailable: true }, onclick: () => {}, pressed: true } });
        const row = screen.getByRole("button");
        expect(row.className).not.toMatch(/hover:|active:|opacity-50/);
        expect(row.getAttribute("aria-pressed")).toBe("true");
        expect(screen.getByText("Invoice").className).toContain("opacity-50");
        expect(screen.getByText("From the second order").className).toBe("mt-0.5 block text-sm text-description");
    });

    it("disabled wins", () => {
        render(ListItem, { props: { item: { ...item, unavailable: true, disabled: true }, onclick: () => {} } });
        const row = screen.getByRole("button") as HTMLButtonElement;
        expect(row.disabled).toBe(true);
        expect(row.hasAttribute("aria-disabled")).toBe(false);
    });

    it("a row with nothing to press says and takes nothing", () => {
        const { container } = render(ListItem, { props: { item: { ...item, unavailable: true } } });
        expect(container.querySelector("[aria-disabled], [tabindex], button, a")).toBeNull();
    });
});
