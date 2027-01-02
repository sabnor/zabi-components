import { cleanup, fireEvent, render, screen } from "@testing-library/svelte";
import { afterEach, describe, expect, it, vi } from "vitest";

import Button from "../src/components/atoms/Button.svelte";
import IconButton from "../src/components/atoms/IconButton.svelte";

/**
 * `unavailable`: `disabled` to look at and to press, and still where focus is.
 * It holds a press the way `loading` does, without the spinner. That focus
 * stays, that the browser submits nothing and what forced colours show is in
 * playwright/unavailable.spec.ts.
 */

afterEach(cleanup);

const cases = [
    { name: "Button", component: Button, props: { text: "Start" } },
    { name: "IconButton", component: IconButton, props: { label: "Start" } },
] as const;

for (const { name, component, props } of cases) {
    const classes = (element: Element) => element.className.split(/\s+/);

    describe(`${name} unavailable`, () => {
        it("is aria-disabled and focusable, with no aria-busy and no spinner", async () => {
            const { rerender } = render(component as never, { props: { ...props } });
            const button = screen.getByRole("button", { name: "Start" }) as HTMLButtonElement;
            button.focus();
            await rerender({ ...props, unavailable: true });
            expect(button.disabled).toBe(false);
            expect(button.getAttribute("aria-disabled")).toBe("true");
            expect(button.hasAttribute("aria-busy")).toBe(false);
            expect(button.querySelector(".animate-spin")).toBeNull();
            expect(document.activeElement).toBe(button);
            await rerender({ ...props, unavailable: false });
            expect(button.hasAttribute("aria-disabled")).toBe(false);
            expect(document.activeElement).toBe(button);
        });

        it("ignores a press and submits nothing", async () => {
            const onclick = vi.fn();
            render(component as never, { props: { ...props, unavailable: true, type: "submit", onclick } });
            expect(await fireEvent.click(screen.getByRole("button")), "the click is cancelled").toBe(false);
            expect(onclick).not.toHaveBeenCalled();
        });

        it("wears the disabled pair, with nothing left of its variant", () => {
            render(component as never, { props: { ...props, unavailable: true } });
            const list = classes(screen.getByRole("button"));
            expect(list).toContain("text-action-disabled-text");
            expect(list).toContain("forced-colors:text-[color:GrayText]!");
            expect(list).toContain("focus-ring");
            expect(list).not.toContain("bg-control-gradient");
            expect(list.filter((item) => /^(hover|active):/.test(item))).toEqual([]);
        });

        it("disabled and loading win", () => {
            render(component as never, { props: { ...props, unavailable: true, disabled: true } });
            const disabled = screen.getByRole("button") as HTMLButtonElement;
            expect(disabled.disabled).toBe(true);
            expect(disabled.hasAttribute("aria-disabled")).toBe(false);
            cleanup();
            render(component as never, { props: { ...props, unavailable: true, loading: true } });
            const loading = screen.getByRole("button");
            expect(loading.getAttribute("aria-busy")).toBe("true");
            expect(loading.querySelector(".animate-spin")).not.toBeNull();
        });

        it("as a link it has no address, stays a Tab stop, and gets both back", async () => {
            const onclick = vi.fn();
            const link = { ...props, href: "/next", onclick };
            const { rerender } = render(component as never, { props: { ...link, unavailable: true } });
            const element = screen.getByRole("link", { name: "Start" });
            expect(element.hasAttribute("href")).toBe(false);
            expect(element.getAttribute("tabindex")).toBe("0");
            expect(element.getAttribute("aria-disabled")).toBe("true");
            expect(await fireEvent.click(element)).toBe(false);
            expect(onclick).not.toHaveBeenCalled();
            await rerender({ ...link, unavailable: false });
            expect(element.getAttribute("href")).toBe("/next");
            expect(element.hasAttribute("tabindex")).toBe(false);
        });
    });
}

describe("what only one of them has", () => {
    it("a toggle does not flip, and still shows that it is on", async () => {
        render(IconButton, { label: "Mute", pressed: true, unavailable: true });
        const button = screen.getByRole("button");
        await fireEvent.click(button);
        expect(button.getAttribute("aria-pressed")).toBe("true");
        expect(button.className).toContain("outline-current");
    });

    it("a count stays, as on a disabled button", () => {
        render(IconButton, { label: "Inbox", count: 3, unavailable: true });
        expect(screen.getByRole("button", { name: "Inbox, 3 new" })).toBeTruthy();
    });
});
