import { cleanup, fireEvent, render, screen } from "@testing-library/svelte";
import { tick } from "svelte";
import { afterEach, describe, expect, it, vi } from "vitest";

import MultiSelect from "../src/components/molecules/MultiSelect.svelte";
import { cycleTrappedFocus } from "../src/components/util/focus-utils";
import { isGecko } from "../src/components/util/webkit";

/**
 * What Firefox does otherwise than the other browsers, as far as jsdom can
 * act it out. The rest is seen by the Playwright suite in Firefox itself.
 */

afterEach(() => {
    cleanup();
    vi.restoreAllMocks();
    delete (window as unknown as Record<string, unknown>).mozInnerScreenX;
    document.body.innerHTML = "";
});

describe("cycleTrappedFocus with focus on a box that scrolls", () => {
    /** Firefox gives focus to such a box, with nothing in the markup to say so; jsdom does not. */
    function at(id: string, shiftKey: boolean) {
        document.body.innerHTML = `
            <div id="panel" tabindex="-1">
                <button id="close">Close</button>
                <div id="body"><button id="one">One</button><button id="two">Two</button></div>
                <button id="save">Save</button>
                <div id="note">Long text</div>
            </div>
            <a href="#page">Page</a>
            <div data-zabi-toaster id="toasts"><button id="dismiss">Dismiss</button></div>`;
        const get = (name: string) => document.getElementById(name)!;
        const active = vi.spyOn(document, "activeElement", "get").mockReturnValue(get(id));
        const event = new KeyboardEvent("keydown", { key: "Tab", shiftKey, cancelable: true });
        const focus = vi.spyOn(HTMLElement.prototype, "focus");
        cycleTrappedFocus(get("panel"), event);
        const to = (focus.mock.contexts[0] as HTMLElement | undefined)?.id;
        active.mockRestore();
        focus.mockRestore();
        return { left: !event.defaultPrevented, to };
    }

    it("leaves the step to the browser where there is a control further on", () => {
        expect(at("body", false)).toEqual({ left: true, to: undefined });
        expect(at("body", true)).toEqual({ left: true, to: undefined });
        expect(at("toasts", false)).toEqual({ left: true, to: undefined });
    });

    it("goes on by hand where the browser would leave the overlay", () => {
        expect(at("note", false)).toEqual({ left: false, to: "dismiss" });
        expect(at("toasts", true)).toEqual({ left: false, to: "save" });
    });

    it("with no control at all goes to the box, and round to it again", () => {
        document.body.innerHTML = '<div id="panel" tabindex="-1"><div id="text" style="overflow-y: auto">Long text</div></div>';
        const panel = document.getElementById("panel")!;
        const text = document.getElementById("text")!;
        Object.defineProperty(text, "scrollHeight", { value: 400 });
        Object.defineProperty(text, "clientHeight", { value: 100 });
        const focused = vi.spyOn(HTMLElement.prototype, "focus");
        for (const from of [panel, text]) {
            for (const shiftKey of [false, true]) {
                const active = vi.spyOn(document, "activeElement", "get").mockReturnValue(from);
                focused.mockClear();
                const event = new KeyboardEvent("keydown", { key: "Tab", shiftKey, cancelable: true });
                cycleTrappedFocus(panel, event);
                expect(event.defaultPrevented).toBe(true);
                expect((focused.mock.contexts[0] as HTMLElement).id).toBe("text");
                active.mockRestore();
            }
        }
        // WebKit gives such a box no focus: the panel keeps it.
        const active = vi.spyOn(document, "activeElement", "get").mockReturnValue(panel);
        focused.mockClear();
        cycleTrappedFocus(panel, new KeyboardEvent("keydown", { key: "Tab" }));
        expect((focused.mock.contexts.at(-1) as HTMLElement).id).toBe("panel");
        active.mockRestore();
    });

    it("still takes focus back from the panel itself and from the page", () => {
        expect(at("panel", false)).toEqual({ left: false, to: "close" });
    });
});

describe("MultiSelect and the message Firefox leaves on the page", () => {
    const props = { label: "Cities", required: true, options: [{ value: "a", label: "Alpha" }] };

    async function chooseAfterRefusal() {
        const { container } = render(MultiSelect, { props });
        const field = screen.getByRole("combobox");
        const heard = vi.fn();
        container.addEventListener("input", heard);
        const looked = vi.fn();
        field.addEventListener("input", looked);
        await fireEvent(field, new Event("invalid", { cancelable: true }));
        await fireEvent.click(field);
        await fireEvent.click(screen.getByRole("option", { name: "Alpha" }));
        await tick();
        await tick();
        return { heard, looked };
    }

    it("asks it to look again once something is chosen, and nobody else hears of it", async () => {
        (window as unknown as Record<string, unknown>).mozInnerScreenX = 0;
        expect(isGecko()).toBe(true);
        const { heard, looked } = await chooseAfterRefusal();
        expect(looked).toHaveBeenCalledTimes(1);
        expect(heard).not.toHaveBeenCalled();
        expect(document.querySelector("[data-multi-select-live]")?.textContent, "What was said stands").toContain("Alpha");
    });

    it("does nothing in the other browsers", async () => {
        expect(isGecko()).toBe(false);
        expect((await chooseAfterRefusal()).looked).not.toHaveBeenCalled();
    });
});
