import { cleanup, fireEvent, render, screen } from "@testing-library/svelte";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import Button from "../src/components/atoms/Button.svelte";
import IconButton from "../src/components/atoms/IconButton.svelte";

/**
 * `unavailableLook="delayed"` (G36): unavailable at once, grey after a second.
 * What it looks like is in playwright/unavailable.spec.ts.
 */

beforeEach(() => vi.useFakeTimers());
afterEach(() => {
    cleanup();
    vi.useRealTimers();
});

const cases = [
    { name: "Button", component: Button, props: { text: "Next" } },
    { name: "IconButton", component: IconButton, props: { label: "Next" } },
] as const;

for (const { name, component, props } of cases) {
    const look = { ...props, unavailableLook: "delayed" };
    const grey = (element: Element) => element.classList.contains("text-action-disabled-text");

    describe(`${name} unavailableLook="delayed"`, () => {
        it("refuses and says so at once, and turns grey after a second", async () => {
            const onclick = vi.fn();
            const { rerender } = render(component as never, { props: { ...look, onclick } });
            const button = screen.getByRole("button");
            await rerender({ ...look, onclick, unavailable: true });
            expect(button.getAttribute("aria-disabled")).toBe("true");
            expect(await fireEvent.click(button)).toBe(false);
            expect(onclick).not.toHaveBeenCalled();
            expect(grey(button)).toBe(false);
            expect(button.classList.contains("bg-action-primary")).toBe(true);
            // `disabled:active:` is for the native attribute, which it does not have.
            expect([...button.classList].filter((item) => /^(enabled:|motion-reduce:)?active:/.test(item)), "it does not answer a press it refuses").toEqual([]);
            await vi.advanceTimersByTimeAsync(950);
            expect(grey(button)).toBe(false);
            await vi.advanceTimersByTimeAsync(100);
            expect(grey(button)).toBe(true);
            await rerender({ ...look, onclick, unavailable: false });
            expect(grey(button)).toBe(false);
        });

        it("a shorter wait changes no class but the press, leaves no timer, and the next wait gets its own second", async () => {
            const { rerender } = render(component as never, { props: look });
            const button = screen.getByRole("button");
            const ordinary = button.className;
            for (let round = 0; round < 3; round += 1) {
                await rerender({ ...look, unavailable: true });
                await vi.advanceTimersByTimeAsync(700);
                expect(grey(button)).toBe(false);
                await rerender({ ...look, unavailable: false });
                expect(button.className).toBe(ordinary);
                expect(vi.getTimerCount()).toBe(0);
            }
        });

        it("rendered unavailable, it is grey from the start: there is no look to keep", () => {
            render(component as never, { props: { ...look, unavailable: true } });
            expect(grey(screen.getByRole("button"))).toBe(true);
            expect(vi.getTimerCount()).toBe(0);
        });

        it("goes on from loading without a turn back to the ordinary look", async () => {
            const { rerender } = render(component as never, { props: { ...look, loading: true } });
            const button = screen.getByRole("button");
            await rerender({ ...look, loading: false, unavailable: true });
            expect(grey(button)).toBe(true);
        });

        it("loading that starts during the wait is drawn at once", async () => {
            const { rerender } = render(component as never, { props: look });
            const button = screen.getByRole("button");
            await rerender({ ...look, unavailable: true });
            await rerender({ ...look, unavailable: true, loading: true });
            expect(grey(button)).toBe(true);
            expect(button.querySelector(".animate-spin")).not.toBeNull();
        });

        it("as a link it has no address at once, and looks as before", async () => {
            const link = { ...look, href: "/next" };
            const { rerender } = render(component as never, { props: link });
            const element = screen.getByRole("link");
            await rerender({ ...link, unavailable: true });
            expect(element.hasAttribute("href")).toBe(false);
            expect(grey(element)).toBe(false);
            await vi.advanceTimersByTimeAsync(1050);
            expect(grey(element)).toBe(true);
        });

        it("without it, grey at once and no timer, as before", async () => {
            const { rerender } = render(component as never, { props });
            await rerender({ ...props, unavailable: true });
            expect(grey(screen.getByRole("button"))).toBe(true);
            expect(vi.getTimerCount()).toBe(0);
        });

        it("goes away during the wait and leaves no timer", async () => {
            const { rerender, unmount } = render(component as never, { props: look });
            await rerender({ ...look, unavailable: true });
            unmount();
            expect(vi.getTimerCount()).toBe(0);
        });
    });
}
