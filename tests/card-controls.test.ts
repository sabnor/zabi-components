import { cleanup, createEvent, fireEvent, render, screen } from "@testing-library/svelte";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";

import CardControlsHarness from "./fixtures/CardControlsHarness.svelte";

afterEach(cleanup);

const CONTROLS = ["button", "library-button", "link", "label", "input", "select", "textarea", "summary", "switch", "disabled-link", "editable"];

describe("a control inside a Card with onclick", () => {
    it.each([...CONTROLS, "in-button", "in-editable", "removes-itself", "in-popup"])("a click on it is its own: %s", async (id) => {
        const oncard = vi.fn();
        render(CardControlsHarness, { props: { oncard } });
        await fireEvent.click(screen.getByTestId(id));
        expect(oncard).not.toHaveBeenCalled();
    });

    it.each(CONTROLS)("Enter and Space on it are its own, and are not swallowed: %s", async (id) => {
        const oncard = vi.fn();
        render(CardControlsHarness, { props: { oncard } });
        for (const key of ["Enter", " "]) {
            const target = screen.getByTestId(id);
            const event = createEvent.keyDown(target, { key });
            await fireEvent(target, event);
            expect(event.defaultPrevented).toBe(false);
        }
        expect(oncard).not.toHaveBeenCalled();
    });

    it("a button runs once for a click, for Enter and for Space, and the card never", async () => {
        const oncard = vi.fn();
        const oninner = vi.fn();
        render(CardControlsHarness, { props: { oncard, oninner } });
        const user = userEvent.setup();
        await user.click(screen.getByTestId("button"));
        await user.keyboard("{Enter}");
        await user.keyboard(" ");
        expect(oninner).toHaveBeenCalledTimes(3);
        expect(oncard).not.toHaveBeenCalled();
    });

    it("a button in a shadow root", async () => {
        const oncard = vi.fn();
        render(CardControlsHarness, { props: { oncard } });
        const inner = screen.getByTestId("shadow").shadowRoot!.querySelector("button")!;
        inner.dispatchEvent(new MouseEvent("click", { bubbles: true, composed: true }));
        const key = new KeyboardEvent("keydown", { key: "Enter", bubbles: true, composed: true, cancelable: true });
        inner.dispatchEvent(key);
        expect(key.defaultPrevented).toBe(false);
        expect(oncard).not.toHaveBeenCalled();
    });

    it("the padding of an open popup", async () => {
        const oncard = vi.fn();
        render(CardControlsHarness, { props: { oncard } });
        await fireEvent.click(document.querySelector("[data-float-layer] > *")!);
        expect(oncard).not.toHaveBeenCalled();
    });

    it("what is drawn in the body, and a sheet drawn in place with its backdrop", async () => {
        const oncard = vi.fn();
        render(CardControlsHarness, { props: { oncard, sheet: true } });
        await fireEvent.click(screen.getByTestId("portalled"));
        await fireEvent.click(screen.getByTestId("in-sheet"));
        await fireEvent.click(document.querySelector("[data-overlay-depth]")!);
        expect(oncard).not.toHaveBeenCalled();
    });
});

describe("the rest of a Card with onclick", () => {
    it.each(["card", "text", "strong", "placeholder", "detail", "not-editable", "caption"])("a click on plain content runs it: %s", async (id) => {
        const oncard = vi.fn();
        render(CardControlsHarness, { props: { oncard } });
        await fireEvent.click(screen.getByTestId(id));
        expect(oncard).toHaveBeenCalledTimes(1);
    });

    it("Enter and Space on the card run it, and Space does not scroll the page", async () => {
        const oncard = vi.fn();
        render(CardControlsHarness, { props: { oncard } });
        const card = screen.getByTestId("card");
        for (const key of ["Enter", " "]) {
            const event = createEvent.keyDown(card, { key });
            await fireEvent(card, event);
            expect(event.defaultPrevented).toBe(true);
        }
        expect(oncard).toHaveBeenCalledTimes(2);
    });
});
