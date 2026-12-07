import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/svelte";
import { tick } from "svelte";
import { afterEach, describe, expect, it, vi } from "vitest";

import NumberField from "../src/components/atoms/NumberField.svelte";
import NumberFieldHarness from "./fixtures/NumberFieldHarness.svelte";

/**
 * A press on a button below the field takes focus from it on mousedown. A
 * message that appears then pushes the button down before the mouse button is
 * up, the press ends on something else and the browser sends no click. So a
 * new message waits for the press to be over; a Tab or a script shows it at
 * once, and so does a stopped submit.
 */

afterEach(cleanup);

const field = () => document.querySelector<HTMLInputElement>("input[data-number-field]")!;
const alertText = () => screen.queryByRole("alert")?.textContent?.trim() ?? null;
const out = (name: string) => screen.getByTestId(name).textContent;
const settle = () => new Promise((resolve) => setTimeout(resolve, 10));

function pointer(target: Element, type: string, init: { id?: number; kind?: string; buttons?: number } = {}) {
    const event = new Event(type, { bubbles: true, cancelable: true });
    Object.defineProperties(event, {
        pointerId: { value: init.id ?? 1 },
        pointerType: { value: init.kind ?? "mouse" },
        buttons: { value: init.buttons ?? 0 },
    });
    target.dispatchEvent(event);
}

async function show(props: Record<string, unknown> = {}) {
    render(NumberFieldHarness, { inForm: true, locale: "sv", ...props });
    await tick();
}

async function putText(text: string) {
    field().focus();
    await fireEvent.input(field(), { target: { value: text } });
}

/** What a mouse does to a button below the field: pointerdown, then the field loses focus. */
const pressButton = () => {
    const button = screen.getByRole("button", { name: "Send" });
    pointer(button, "pointerdown", { buttons: 1 });
    field().blur();
    return button;
};

describe("a press on something else takes focus from the field", () => {
    it("shows no new message until the press is over, so nothing moves under the pointer", async () => {
        await show();
        await putText("12abc");
        const before = document.body.innerHTML;
        const button = pressButton();
        await tick();
        // Nothing was added to the page while the button was down.
        expect(alertText()).toBeNull();
        expect(document.body.innerHTML).toBe(before);
        pointer(button, "pointerup");
        await fireEvent.click(button);
        await settle();
        expect(alertText()).toContain("Enter a number");
        expect(field().getAttribute("aria-invalid")).toBe("true");
    });

    it("the message is a live region that was not there before: it is announced when it comes", async () => {
        await show();
        await putText("12abc");
        const button = pressButton();
        pointer(button, "pointerup");
        await settle();
        const alert = screen.getByRole("alert");
        expect(alert.getAttribute("aria-live")).toBe("assertive");
        expect(field().getAttribute("aria-describedby")).toContain(alert.id);
    });

    it("a stopped submit shows it at once, as it always did", async () => {
        await show();
        await putText("12abc");
        const button = pressButton();
        (screen.getByTestId("form") as HTMLFormElement).requestSubmit();
        await tick();
        expect(alertText()).toContain("Enter a number");
        pointer(button, "pointerup");
        await settle();
        expect(alertText()).toContain("Enter a number");
    });

    it("a touch is over at its click, which comes after the blur", async () => {
        await show();
        await putText("12abc");
        const button = screen.getByRole("button", { name: "Send" });
        pointer(button, "pointerdown", { kind: "touch" });
        pointer(button, "pointerup", { kind: "touch" });
        field().blur();
        await settle();
        expect(alertText()).toBeNull();
        await fireEvent.click(button);
        await settle();
        expect(alertText()).toContain("Enter a number");
    });

    it("a touch the browser takes for scrolling is over when it is cancelled", async () => {
        await show();
        await putText("12abc");
        const button = screen.getByRole("button", { name: "Send" });
        pointer(button, "pointerdown", { kind: "touch" });
        field().blur();
        await tick();
        expect(alertText()).toBeNull();
        pointer(button, "pointercancel", { kind: "touch" });
        await settle();
        expect(alertText()).toContain("Enter a number");
    });

    it("a press dragged off the button, with no click, is over at its pointerup", async () => {
        await show();
        await putText("12abc");
        const button = pressButton();
        pointer(document.body, "pointerup");
        void button;
        await settle();
        expect(alertText()).toContain("Enter a number");
    });

    it("a press that is over outside the window is seen when the mouse comes back with no button down", async () => {
        await show();
        await putText("12abc");
        pressButton();
        pointer(document.body, "pointermove", { buttons: 1 });
        await settle();
        expect(alertText()).toBeNull();
        pointer(document.body, "pointermove", { buttons: 0 });
        await settle();
        expect(alertText()).toContain("Enter a number");
    });

    it("two pointers: the message waits for both", async () => {
        await show();
        await putText("12abc");
        const button = screen.getByRole("button", { name: "Send" });
        pointer(button, "pointerdown", { id: 1, kind: "touch" });
        pointer(button, "pointerdown", { id: 2, kind: "touch" });
        field().blur();
        pointer(button, "pointercancel", { id: 1, kind: "touch" });
        await settle();
        expect(alertText()).toBeNull();
        pointer(button, "pointercancel", { id: 2, kind: "touch" });
        await settle();
        expect(alertText()).toContain("Enter a number");
    });

    it("the field going away in the middle of a press leaves nothing behind", async () => {
        const onissuechange = vi.fn();
        const { unmount } = render(NumberField, { label: "A", locale: "sv", onissuechange } as never);
        await tick();
        field().focus();
        await fireEvent.input(field(), { target: { value: "12abc" } });
        pointer(document.body, "pointerdown", { buttons: 1 });
        field().blur();
        unmount();
        pointer(document.body, "pointerup");
        await settle();
        expect(screen.queryByRole("alert")).toBeNull();
        // And the next field is not held back by a press that is over.
        render(NumberField, { label: "B", locale: "sv" } as never);
        await tick();
        field().focus();
        await fireEvent.input(field(), { target: { value: "abc" } });
        field().blur();
        await tick();
        expect(alertText()).toContain("Enter a number");
    });

    it("every field on the page that lost focus to the press shows its message after it", async () => {
        render(NumberField, { label: "First", locale: "sv" } as never);
        render(NumberField, { label: "Second", locale: "sv" } as never);
        await tick();
        const fields = [...document.querySelectorAll<HTMLInputElement>("input[data-number-field]")];
        pointer(document.body, "pointerdown", { buttons: 1 });
        for (const input of fields) {
            input.focus();
            await fireEvent.input(input, { target: { value: "abc" } });
            input.blur();
        }
        expect(screen.queryAllByRole("alert")).toHaveLength(0);
        pointer(document.body, "pointerup");
        await settle();
        expect(screen.queryAllByRole("alert")).toHaveLength(2);
    });
});

describe("what is not a press", () => {
    it("Tab shows the message at once", async () => {
        await show();
        await putText("12abc");
        field().blur();
        await tick();
        expect(alertText()).toContain("Enter a number");
    });

    it("a script that blurs the field shows it at once", async () => {
        await show();
        await putText("12abc");
        field().blur();
        await tick();
        expect(alertText()).not.toBeNull();
    });

    it("typing never waits: an error goes the moment the text is right", async () => {
        await show();
        await putText("12abc");
        field().blur();
        await tick();
        expect(alertText()).not.toBeNull();
        pointer(document.body, "pointerdown", { buttons: 1 });
        await putText("12");
        expect(alertText()).toBeNull();
        expect(out("issue")).toBe("none");
        pointer(document.body, "pointerup");
    });

    it("the value, the issue and the form's check follow the text during a press as at other times", async () => {
        await show();
        await putText("12abc");
        pressButton();
        expect(out("issue")).toBe("notANumber");
        expect(out("value")).toBe("null");
        expect(field().validity.customError).toBe(true);
        pointer(document.body, "pointerup");
        await waitFor(() => expect(alertText()).not.toBeNull());
    });

    it("the text is still written in full when the field loses focus to a press", async () => {
        await show({ currency: "SEK" });
        await putText("1234,5");
        pressButton();
        await tick();
        expect(field().value).toBe("1 234,50");
        pointer(document.body, "pointerup");
        await settle();
    });
});
