import { fireEvent, render, screen, waitFor } from "@testing-library/svelte";
import { tick } from "svelte";
import { describe, expect, it, vi } from "vitest";

import MultiSelect from "../src/components/molecules/MultiSelect.svelte";
import MultiSelectHarness from "./fixtures/MultiSelectHarness.svelte";

const OPTIONS = [
    { value: "sto", label: "Stockholm" },
    { value: "got", label: "Göteborg" },
    { value: "mal", label: "Malmö" },
    { value: "are", label: "Åre", disabled: true },
    { value: "ume", label: "Umeå" },
];

const field = () => screen.getByRole("combobox") as HTMLInputElement;
const options = () => screen.queryAllByRole("option");
const chips = () => [...document.querySelectorAll("[data-multi-select-chip]")].map((el) => el.querySelector("span")!.textContent);
const live = () => document.querySelector("[data-multi-select-live]")!.textContent;
const key = (name: string, init: KeyboardEventInit = {}) => fireEvent.keyDown(field(), { key: name, ...init });

async function open() {
    field().focus();
    await fireEvent.focus(field());
    await key("ArrowDown");
}

describe("MultiSelect semantics", () => {
    it("is a combobox with a multiselectable listbox of options that say whether they are chosen", async () => {
        render(MultiSelect, { props: { label: "Cities", options: OPTIONS, value: ["got"] } });
        const input = field();
        expect(input.getAttribute("aria-expanded")).toBe("false");
        expect(input.getAttribute("aria-haspopup")).toBe("listbox");
        expect(screen.getByLabelText("Cities")).toBe(input);
        await open();
        expect(input.getAttribute("aria-expanded")).toBe("true");
        const list = screen.getByRole("listbox");
        expect(list.getAttribute("aria-multiselectable")).toBe("true");
        expect(list.getAttribute("aria-label")).toBe("Cities");
        expect(input.getAttribute("aria-controls")).toBe(list.id);
        expect(options().map((o) => [o.textContent?.trim(), o.getAttribute("aria-selected")])).toEqual([
            ["Stockholm", "false"],
            ["Göteborg", "true"],
            ["Malmö", "false"],
            ["Åre", "false"],
            ["Umeå", "false"],
        ]);
        expect(options()[3].getAttribute("aria-disabled")).toBe("true");
    });

    it("names each remove button after its chip", () => {
        render(MultiSelect, { props: { label: "Cities", options: OPTIONS, value: ["sto", "ume"] } });
        expect(screen.getByRole("button", { name: "Remove Stockholm" })).toBeTruthy();
        expect(screen.getByRole("button", { name: "Remove Umeå" })).toBeTruthy();
        expect(screen.getByRole("list", { name: "Chosen" })).toBeTruthy();
    });

    it("keeps hideLabel's label as the name, not drawn", () => {
        render(MultiSelect, { props: { label: "Cities", hideLabel: true, options: OPTIONS } });
        expect(screen.getByLabelText("Cities")).toBe(field());
        expect(document.querySelector("label")!.className).toContain("sr-only");
    });
});

describe("MultiSelect keyboard", () => {
    it("opens with the arrows, moves over enabled options, wraps, and Home and End go to the ends", async () => {
        render(MultiSelect, { props: { label: "Cities", options: OPTIONS } });
        await open();
        const active = () => field().getAttribute("aria-activedescendant");
        expect(active()).toBe(options()[0].id);
        await key("ArrowDown");
        await key("ArrowDown");
        expect(active()).toBe(options()[2].id);
        // "Åre" is disabled: skipped.
        await key("ArrowDown");
        expect(active()).toBe(options()[4].id);
        await key("ArrowDown");
        expect(active()).toBe(options()[0].id);
        await key("ArrowUp");
        expect(active()).toBe(options()[4].id);
        await key("Home");
        expect(active()).toBe(options()[0].id);
        await key("End");
        expect(active()).toBe(options()[4].id);
    });

    it("ArrowUp on a closed list opens it on the last option", async () => {
        render(MultiSelect, { props: { label: "Cities", options: OPTIONS } });
        field().focus();
        await key("ArrowUp");
        expect(field().getAttribute("aria-activedescendant")).toBe(options()[4].id);
    });

    it("Enter toggles the highlighted option and the list stays open", async () => {
        const onchange = vi.fn();
        render(MultiSelect, { props: { label: "Cities", options: OPTIONS, onchange } });
        await open();
        await key("Enter");
        expect(chips()).toEqual(["Stockholm"]);
        expect(screen.getByRole("listbox")).toBeTruthy();
        expect(onchange).toHaveBeenLastCalledWith(["sto"]);
        await key("ArrowDown");
        await key("Enter");
        expect(chips()).toEqual(["Stockholm", "Göteborg"]);
        expect(onchange).toHaveBeenLastCalledWith(["sto", "got"]);
        // Toggling again takes it off.
        await key("Enter");
        expect(chips()).toEqual(["Stockholm"]);
        expect(onchange).toHaveBeenLastCalledWith(["sto"]);
    });

    it("does not stop Enter when nothing is highlighted, so a form can be sent", async () => {
        render(MultiSelect, { props: { label: "Cities", options: OPTIONS } });
        field().focus();
        const event = new KeyboardEvent("keydown", { key: "Enter", bubbles: true, cancelable: true });
        field().dispatchEvent(event);
        expect(event.defaultPrevented).toBe(false);
    });

    it("Space toggles while nothing is typed, and is typed as text once there is some", async () => {
        render(MultiSelect, { props: { label: "Cities", options: OPTIONS } });
        await open();
        await key(" ");
        expect(chips()).toEqual(["Stockholm"]);

        await fireEvent.input(field(), { target: { value: "Gö" } });
        const space = new KeyboardEvent("keydown", { key: " ", bubbles: true, cancelable: true });
        field().dispatchEvent(space);
        expect(space.defaultPrevented).toBe(false);
        expect(chips()).toEqual(["Stockholm"]);
    });

    it("Space on a closed list opens it", async () => {
        render(MultiSelect, { props: { label: "Cities", options: OPTIONS } });
        field().focus();
        await key(" ");
        expect(screen.getByRole("listbox")).toBeTruthy();
        expect(chips()).toEqual([]);
    });

    it("Escape closes the list; a second one clears the text", async () => {
        render(MultiSelect, { props: { label: "Cities", options: OPTIONS } });
        await open();
        await fireEvent.input(field(), { target: { value: "st" } });
        await key("Escape");
        expect(screen.queryByRole("listbox")).toBeNull();
        expect(field().value).toBe("st");
        await key("Escape");
        expect(field().value).toBe("");
    });

    it("Escape that closes the list does not reach a dialog around it", async () => {
        const onkey = vi.fn();
        render(MultiSelectHarness, { props: { onOuterKey: onkey } });
        await open();
        await key("Escape");
        expect(onkey.mock.calls.filter(([event]) => event.key === "Escape")).toHaveLength(0);
    });

    it("Backspace in an empty field takes off the last chip, and not while there is text", async () => {
        const onchange = vi.fn();
        render(MultiSelect, { props: { label: "Cities", options: OPTIONS, value: ["sto", "got"], onchange } });
        field().focus();
        await fireEvent.input(field(), { target: { value: "x" } });
        await key("Backspace");
        expect(chips()).toEqual(["Stockholm", "Göteborg"]);
        await fireEvent.input(field(), { target: { value: "" } });
        await key("Backspace");
        expect(chips()).toEqual(["Stockholm"]);
        expect(onchange).toHaveBeenLastCalledWith(["sto"]);
        await key("Backspace");
        await key("Backspace");
        expect(chips()).toEqual([]);
        expect(onchange).toHaveBeenCalledTimes(2);
    });

    it("Tab closes the list", async () => {
        render(MultiSelect, { props: { label: "Cities", options: OPTIONS } });
        await open();
        await key("Tab");
        expect(screen.queryByRole("listbox")).toBeNull();
    });
});

describe("MultiSelect Home and End", () => {
    it("move through the options while the list is open, and leave the caret alone with Ctrl, Cmd, Shift or Alt", async () => {
        render(MultiSelect, { props: { label: "Cities", options: OPTIONS } });
        await open();
        for (const name of ["Home", "End"]) {
            for (const mod of [{ ctrlKey: true }, { metaKey: true }, { shiftKey: true }, { altKey: true }]) {
                const event = new KeyboardEvent("keydown", { key: name, bubbles: true, cancelable: true, ...mod });
                field().dispatchEvent(event);
                expect(event.defaultPrevented, `${name} ${JSON.stringify(mod)}`).toBe(false);
            }
        }
        const plain = new KeyboardEvent("keydown", { key: "End", bubbles: true, cancelable: true });
        field().dispatchEvent(plain);
        expect(plain.defaultPrevented).toBe(true);
    });

    it("move the caret when the list is closed", async () => {
        render(MultiSelect, { props: { label: "Cities", options: OPTIONS } });
        field().focus();
        for (const name of ["Home", "End"]) {
            const event = new KeyboardEvent("keydown", { key: name, bubbles: true, cancelable: true });
            field().dispatchEvent(event);
            expect(event.defaultPrevented).toBe(false);
        }
    });
});

describe("MultiSelect chips as one place on the keyboard", () => {
    const button = (name: string) => screen.getByRole("button", { name: `Remove ${name}` });
    const press = (target: Element, k: string) => fireEvent.keyDown(target, { key: k });

    it("takes the remove buttons out of the Tab order, keeping them named in the tree", () => {
        render(MultiSelect, { props: { label: "Cities", options: OPTIONS, value: ["sto", "got", "mal"] } });
        const all = document.querySelectorAll("[data-multi-remove]");
        expect(all).toHaveLength(3);
        for (const b of all) expect(b.getAttribute("tabindex")).toBe("-1");
        expect(button("Malmö")).toBeTruthy();
    });

    it("ArrowLeft at the start of an empty field moves into the last chip, and not with text", async () => {
        render(MultiSelect, { props: { label: "Cities", options: OPTIONS, value: ["sto", "got"] } });
        field().focus();
        await fireEvent.input(field(), { target: { value: "ab" } });
        field().setSelectionRange(0, 0);
        await press(field(), "ArrowLeft");
        expect(document.activeElement).toBe(field());
        await fireEvent.input(field(), { target: { value: "" } });
        await press(field(), "ArrowLeft");
        expect(document.activeElement).toBe(button("Göteborg"));
    });

    it("Left and Right move between chips, Right past the last goes back to the input, Escape too", async () => {
        render(MultiSelect, { props: { label: "Cities", options: OPTIONS, value: ["sto", "got", "mal"] } });
        button("Malmö").focus();
        await press(button("Malmö"), "ArrowLeft");
        expect(document.activeElement).toBe(button("Göteborg"));
        await press(button("Göteborg"), "ArrowLeft");
        expect(document.activeElement).toBe(button("Stockholm"));
        await press(button("Stockholm"), "ArrowLeft");
        expect(document.activeElement).toBe(button("Stockholm"));
        await press(button("Stockholm"), "ArrowRight");
        expect(document.activeElement).toBe(button("Göteborg"));
        await press(button("Göteborg"), "ArrowRight");
        await press(button("Malmö"), "ArrowRight");
        expect(document.activeElement).toBe(field());
        button("Göteborg").focus();
        await press(button("Göteborg"), "Escape");
        expect(document.activeElement).toBe(field());
    });

    it("Delete and Backspace on a chip remove it; focus goes to the next chip, else the one before, else the input", async () => {
        const onchange = vi.fn();
        render(MultiSelect, { props: { label: "Cities", options: OPTIONS, value: ["sto", "got", "mal"], onchange } });
        button("Göteborg").focus();
        await press(button("Göteborg"), "Delete");
        await waitFor(() => expect(document.activeElement).toBe(button("Malmö")));
        expect(onchange).toHaveBeenLastCalledWith(["sto", "mal"]);
        await press(button("Malmö"), "Backspace");
        await waitFor(() => expect(document.activeElement).toBe(button("Stockholm")));
        await press(button("Stockholm"), "Backspace");
        await waitFor(() => expect(document.activeElement).toBe(field()));
        expect(chips()).toEqual([]);
        expect(live()).toBe("Stockholm removed, None selected");
    });

    it("a chip can still be removed by a plain click, as a touch or a virtual cursor sends it", async () => {
        render(MultiSelect, { props: { label: "Cities", options: OPTIONS, value: ["sto", "got"] } });
        await fireEvent.click(button("Stockholm"));
        expect(chips()).toEqual(["Göteborg"]);
    });
});

describe("MultiSelect filtering and status", () => {
    it("filters by what is typed, ignoring case and accents, and highlights the first match", async () => {
        render(MultiSelect, { props: { label: "Cities", options: OPTIONS } });
        field().focus();
        await fireEvent.input(field(), { target: { value: "mALMo" } });
        expect(options().map((o) => o.textContent?.trim())).toEqual(["Malmö"]);
        expect(field().getAttribute("aria-activedescendant")).toBe(options()[0].id);
        await key("Enter");
        expect(chips()).toEqual(["Malmö"]);
        // The text has done its work.
        expect(field().value).toBe("");
        expect(options()).toHaveLength(5);
    });

    it("says there are no matches in the list and in the live region", async () => {
        render(MultiSelect, { props: { label: "Cities", options: OPTIONS } });
        field().focus();
        await fireEvent.focusIn(field());
        await fireEvent.input(field(), { target: { value: "zzz" } });
        expect(options()).toHaveLength(0);
        expect(document.querySelector("[data-multi-select-empty]")!.textContent).toBe("No matches");
    });

    it("says nothing on focus alone", async () => {
        render(MultiSelect, { props: { label: "Cities", options: OPTIONS, value: ["sto", "got", "mal"] } });
        expect(live()).toBe("");
        await fireEvent.focusIn(field());
        expect(live()).toBe("");
    });

    it("names the option and the count when one is chosen, and when one is removed", async () => {
        render(MultiSelect, { props: { label: "Cities", options: OPTIONS, value: ["sto"] } });
        expect(document.querySelector("[data-multi-select-live]")!.getAttribute("aria-live")).toBe("polite");
        await open();
        await fireEvent.click(options()[1]);
        expect(live()).toBe("Göteborg selected, 2 selected");
        await fireEvent.click(options()[1]);
        expect(live()).toBe("Göteborg removed, 1 selected");
        await fireEvent.click(screen.getByRole("button", { name: "Remove Stockholm" }));
        expect(live()).toBe("Stockholm removed, None selected");
    });

    it("names the option removed by Backspace", async () => {
        render(MultiSelect, { props: { label: "Cities", options: OPTIONS, value: ["sto", "got"] } });
        field().focus();
        await key("Backspace");
        expect(live()).toBe("Göteborg removed, 1 selected");
    });

    it("announces the number of matches once typing has paused, and 'No matches' for none", async () => {
        vi.useFakeTimers();
        try {
            render(MultiSelect, { props: { label: "Cities", options: OPTIONS } });
            field().focus();
            await fireEvent.input(field(), { target: { value: "zz" } });
            await fireEvent.input(field(), { target: { value: "zzz" } });
            await vi.advanceTimersByTimeAsync(300);
            expect(live()).toBe("");
            await vi.advanceTimersByTimeAsync(400);
            expect(live()).toBe("No matches");
            await fireEvent.input(field(), { target: { value: "st" } });
            await vi.advanceTimersByTimeAsync(700);
            expect(live()).toBe("1 result");
            await fireEvent.input(field(), { target: { value: "ö" } });
            await vi.advanceTimersByTimeAsync(700);
            expect(live()).toBe("3 results");
        } finally {
            vi.useRealTimers();
        }
    });

    it("leaves the status empty when the field loses focus", async () => {
        render(MultiSelect, { props: { label: "Cities", options: OPTIONS } });
        await open();
        await fireEvent.click(options()[0]);
        expect(live()).not.toBe("");
        await fireEvent.focusOut(field(), { relatedTarget: document.body });
        expect(live()).toBe("");
    });
});

describe("MultiSelect focus leaving without a target", () => {
    // A browser reports focus lost with no `relatedTarget` both when a chip's button is removed
    // under focus (focus is then handed to the field) and when the page is clicked elsewhere.
    it("keeps the status when the focused chip button goes and focus stays in the field", async () => {
        vi.useFakeTimers();
        const has = vi.spyOn(document, "hasFocus").mockReturnValue(true);
        try {
            render(MultiSelect, { props: { label: "Cities", options: OPTIONS, value: ["sto"] } });
            field().focus();
            await fireEvent.click(screen.getByRole("button", { name: "Remove Stockholm" }));
            expect(live()).toBe("Stockholm removed, None selected");
            await fireEvent.focusOut(field(), { relatedTarget: null });
            await vi.advanceTimersByTimeAsync(10);
            expect(live()).toBe("Stockholm removed, None selected");
        } finally {
            has.mockRestore();
            vi.useRealTimers();
        }
    });

    it("clears the status and closes the list when focus has really left", async () => {
        vi.useFakeTimers();
        const has = vi.spyOn(document, "hasFocus").mockReturnValue(true);
        try {
            render(MultiSelect, { props: { label: "Cities", options: OPTIONS } });
            await open();
            await fireEvent.click(options()[0]);
            expect(live()).not.toBe("");
            field().blur();
            await fireEvent.focusOut(field(), { relatedTarget: null });
            await vi.advanceTimersByTimeAsync(10);
            expect(live()).toBe("");
            expect(screen.queryByRole("listbox")).toBeNull();
        } finally {
            has.mockRestore();
            vi.useRealTimers();
        }
    });
});

describe("MultiSelect handlers passed by the app", () => {
    it("runs the app's onclick and still opens the list", async () => {
        const onclick = vi.fn();
        render(MultiSelect, { props: { label: "Cities", options: OPTIONS, onclick } });
        await fireEvent.click(field());
        expect(onclick).toHaveBeenCalledTimes(1);
        expect(screen.getByRole("listbox")).toBeTruthy();
    });

    it("does not open the list when the app's onclick cancels the click", async () => {
        render(MultiSelect, {
            props: { label: "Cities", options: OPTIONS, onclick: (event: MouseEvent) => event.preventDefault() },
        });
        await fireEvent.click(field());
        expect(screen.queryByRole("listbox")).toBeNull();
    });

    it("runs the app's oninvalid and still marks the field missing", async () => {
        const oninvalid = vi.fn();
        render(MultiSelectHarness, { props: { required: true, initial: [], oninvalid } });
        expect(document.querySelector("form")!.reportValidity()).toBe(false);
        await tick();
        expect(oninvalid).toHaveBeenCalledTimes(1);
        expect(screen.getByRole("alert").textContent).toContain("Choose at least one option.");
    });
});

describe("MultiSelect timers", () => {
    it("leaves no focus-out re-check behind when it is removed", async () => {
        vi.useFakeTimers();
        const has = vi.spyOn(document, "hasFocus").mockReturnValue(true);
        try {
            const { unmount } = render(MultiSelect, { props: { label: "Cities", options: OPTIONS } });
            await fireEvent.focusOut(field(), { relatedTarget: null });
            expect(vi.getTimerCount()).toBeGreaterThan(0);
            unmount();
            expect(vi.getTimerCount()).toBe(0);
        } finally {
            has.mockRestore();
            vi.useRealTimers();
        }
    });
});

describe("MultiSelect pointer", () => {
    it("toggles an option on a click, keeps focus in the field by cancelling the mouse down", async () => {
        render(MultiSelect, { props: { label: "Cities", options: OPTIONS } });
        await open();
        const down = new MouseEvent("mousedown", { bubbles: true, cancelable: true });
        options()[1].dispatchEvent(down);
        expect(down.defaultPrevented).toBe(true);
        await fireEvent.click(options()[1]);
        expect(chips()).toEqual(["Göteborg"]);
        await fireEvent.click(options()[1]);
        expect(chips()).toEqual([]);
    });

    it("does not choose a disabled option", async () => {
        const onchange = vi.fn();
        render(MultiSelect, { props: { label: "Cities", options: OPTIONS, onchange } });
        await open();
        await fireEvent.click(options()[3]);
        expect(onchange).not.toHaveBeenCalled();
    });

    it("a chip's remove button takes the chip off and keeps focus where it was", async () => {
        const onchange = vi.fn();
        render(MultiSelect, { props: { label: "Cities", options: OPTIONS, value: ["sto", "got"], onchange } });
        const down = new MouseEvent("mousedown", { bubbles: true, cancelable: true });
        screen.getByRole("button", { name: "Remove Stockholm" }).dispatchEvent(down);
        expect(down.defaultPrevented).toBe(true);
        await fireEvent.click(screen.getByRole("button", { name: "Remove Stockholm" }), { detail: 1 });
        expect(chips()).toEqual(["Göteborg"]);
        expect(onchange).toHaveBeenCalledWith(["got"]);
    });

    it("opens the list on a click in the field", async () => {
        render(MultiSelect, { props: { label: "Cities", options: OPTIONS } });
        await fireEvent.click(field());
        expect(screen.getByRole("listbox")).toBeTruthy();
    });

    it("closes the list and clears the text when focus leaves, but not when it moves to a chip's button", async () => {
        render(MultiSelect, { props: { label: "Cities", options: OPTIONS, value: ["sto"] } });
        await open();
        await fireEvent.input(field(), { target: { value: "ma" } });
        const remove = screen.getByRole("button", { name: "Remove Stockholm" });
        await fireEvent.focusOut(field(), { relatedTarget: remove });
        expect(screen.queryByRole("listbox")).not.toBeNull();
        await fireEvent.focusOut(field(), { relatedTarget: document.body });
        expect(screen.queryByRole("listbox")).toBeNull();
        expect(field().value).toBe("");
    });
});

describe("MultiSelect focus after removing", () => {
    it("from the keyboard: to the next chip's button, else the one before, else the field", async () => {
        render(MultiSelect, { props: { label: "Cities", options: OPTIONS, value: ["sto", "got", "mal"] } });
        const button = (name: string) => screen.getByRole("button", { name: `Remove ${name}` });
        button("Göteborg").focus();
        await fireEvent.click(button("Göteborg"), { detail: 0 });
        await waitFor(() => expect(document.activeElement).toBe(button("Malmö")));
        await fireEvent.click(button("Malmö"), { detail: 0 });
        await waitFor(() => expect(document.activeElement).toBe(button("Stockholm")));
        await fireEvent.click(button("Stockholm"), { detail: 0 });
        await waitFor(() => expect(document.activeElement).toBe(field()));
    });
});

describe("MultiSelect max", () => {
    it("refuses a choice beyond max, says so, and marks the other options unavailable", async () => {
        const onchange = vi.fn();
        render(MultiSelect, { props: { label: "Cities", options: OPTIONS, value: ["sto", "got"], max: 2, onchange } });
        await open();
        expect(options()[2].getAttribute("aria-disabled")).toBe("true");
        expect(options()[0].getAttribute("aria-disabled")).toBeNull();
        await fireEvent.click(options()[2]);
        expect(onchange).not.toHaveBeenCalled();
        expect(chips()).toEqual(["Stockholm", "Göteborg"]);
        expect(screen.getByText("Maximum reached: you can choose up to 2.")).toBeTruthy();
        expect(field().getAttribute("aria-describedby")).toContain("-message");
        // Taking one off is always possible, and clears the message.
        await fireEvent.click(options()[0]);
        expect(chips()).toEqual(["Göteborg"]);
        expect(screen.queryByText("Maximum reached: you can choose up to 2.")).toBeNull();
    });
});

describe("MultiSelect states", () => {
    it("disabled: nothing opens, no remove buttons, nothing is submitted", async () => {
        const { container } = render(MultiSelect, {
            props: { label: "Cities", options: OPTIONS, value: ["sto"], disabled: true, name: "city" },
        });
        expect(field().disabled).toBe(true);
        expect(screen.queryByRole("button")).toBeNull();
        expect(chips()).toEqual(["Stockholm"]);
        const hidden = container.querySelector<HTMLInputElement>('input[type="hidden"]')!;
        expect(hidden.disabled).toBe(true);
    });

    it("readonly: shows the choice, cannot change it, still submits it", async () => {
        const onchange = vi.fn();
        const { container } = render(MultiSelect, {
            props: { label: "Cities", options: OPTIONS, value: ["sto"], readonly: true, name: "city", onchange },
        });
        expect(field().readOnly).toBe(true);
        expect(screen.queryByRole("button")).toBeNull();
        await fireEvent.click(field());
        await key("ArrowDown");
        expect(screen.queryByRole("listbox")).toBeNull();
        await key("Backspace");
        expect(chips()).toEqual(["Stockholm"]);
        expect(onchange).not.toHaveBeenCalled();
        expect(container.querySelector<HTMLInputElement>('input[type="hidden"]')!.disabled).toBe(false);
    });

    it("shows the error, the hint and the placeholder", () => {
        render(MultiSelect, { props: { label: "Cities", options: OPTIONS, error: "Pick one", hint: "Help", placeholder: "Search" } });
        expect(screen.getByRole("alert").textContent).toContain("Pick one");
        expect(field().getAttribute("aria-invalid")).toBe("true");
        expect(screen.getByText("Help")).toBeTruthy();
        expect(field().placeholder).toBe("Search");
    });

    it("drops the placeholder once something is chosen", () => {
        render(MultiSelect, { props: { label: "Cities", options: OPTIONS, value: ["sto"], placeholder: "Search" } });
        expect(field().placeholder).toBe("");
    });

    it("shows a value that is not among the options as it is, and each value once", () => {
        render(MultiSelect, { props: { label: "Cities", options: OPTIONS, value: ["zzz", "sto", "sto"] } });
        expect(chips()).toEqual(["zzz", "Stockholm"]);
    });

    it("has touch targets of 44px on a coarse pointer", () => {
        render(MultiSelect, { props: { label: "Cities", options: OPTIONS, value: ["sto"] } });
        const html = document.body.innerHTML;
        expect(html).toContain("pointer-coarse:min-h-11");
        // The text field itself is 44px tall on a coarse pointer, whatever the size.
        expect(field().className).toContain("pointer-coarse:min-h-11");
        const remove = document.querySelector("[data-multi-remove]")!.className;
        expect(remove).toContain("pointer-coarse:size-11");
        // 24px at least on a fine pointer.
        expect(remove).toContain("size-6");
        expect(remove).not.toContain("size-5");
    });
});

describe("MultiSelect strings", () => {
    const sv = {
        selected: (count: number) => (count === 1 ? "1 vald" : `${count} valda`),
        remove: (label: string) => `Ta bort ${label}`,
        chosenLabel: "Valda",
    };

    it("takes the instance's own words", async () => {
        render(MultiSelect, { props: { label: "Orter", options: OPTIONS, value: ["sto"], strings: sv } });
        expect(screen.getByRole("button", { name: "Ta bort Stockholm" })).toBeTruthy();
        expect(screen.getByRole("list", { name: "Valda" })).toBeTruthy();
        await fireEvent.click(screen.getByRole("button", { name: "Ta bort Stockholm" }));
        expect(live()).toBe("Stockholm removed, 0 valda");
    });

    it("takes a provider's words, and the instance's win over them", async () => {
        render(MultiSelectHarness, {
            props: { provider: { multiSelect: { remove: (label: string) => `Radera ${label}`, chosenLabel: "Valda" } }, strings: { chosenLabel: "Egna" } },
        });
        expect(screen.getByRole("button", { name: "Radera Stockholm" })).toBeTruthy();
        expect(screen.getByRole("list", { name: "Egna" })).toBeTruthy();
    });
});

describe("MultiSelect value binding", () => {
    it("reflects what the app does to the bound value, with no onchange", async () => {
        const onchange = vi.fn();
        render(MultiSelectHarness, { props: { onchange } });
        expect(chips()).toEqual(["Stockholm"]);
        await fireEvent.click(screen.getByRole("button", { name: "Set outside" }));
        expect(chips()).toEqual(["Umeå", "Malmö"]);
        expect(onchange).not.toHaveBeenCalled();
    });

    it("writes a person's change back to the bound value", async () => {
        render(MultiSelectHarness, {});
        await open();
        await fireEvent.click(options()[2]);
        expect(screen.getByTestId("bound").textContent).toBe("sto,mal");
    });
});

describe("MultiSelect in a form", () => {
    const submitted = (form: HTMLFormElement) => new FormData(form).getAll("city");

    it("submits one entry per chosen value, in the order chosen", async () => {
        render(MultiSelectHarness, { props: { name: "city" } });
        await open();
        await fireEvent.click(options()[2]);
        await fireEvent.click(options()[1]);
        expect(submitted(document.querySelector("form")!)).toEqual(["sto", "mal", "got"]);
    });

    it("submits nothing when nothing is chosen", () => {
        render(MultiSelect, { props: { label: "Cities", options: OPTIONS, name: "city" } });
        expect(document.querySelectorAll('input[type="hidden"]')).toHaveLength(0);
    });

    it("required: an empty choice makes the field invalid with the field's words, a choice makes it valid", async () => {
        render(MultiSelectHarness, { props: { required: true, initial: [] } });
        expect(field().required).toBe(true);
        expect(field().validity.valid).toBe(false);
        expect(field().validationMessage).toBe("Choose at least one option.");
        expect(document.querySelector("form")!.checkValidity()).toBe(false);
        // The message is drawn once the form was sent.
        expect(screen.queryByRole("alert")).toBeNull();
        await open();
        await fireEvent.click(options()[0]);
        expect(field().required).toBe(false);
        expect(field().validity.valid).toBe(true);
        expect(document.querySelector("form")!.checkValidity()).toBe(true);
    });

    it("required: a refused submit shows the message and it goes once something is chosen", async () => {
        render(MultiSelectHarness, { props: { required: true, initial: [] } });
        const form = document.querySelector("form")!;
        expect(form.reportValidity()).toBe(false);
        await tick();
        expect(screen.getByRole("alert").textContent).toContain("Choose at least one option.");
        expect(field().getAttribute("aria-invalid")).toBe("true");
        await open();
        await fireEvent.click(options()[0]);
        expect(screen.queryByRole("alert")).toBeNull();
    });

    it("required but disabled or read only does not hold the form back", () => {
        render(MultiSelect, { props: { label: "Cities", options: OPTIONS, required: true, readonly: true } });
        expect(field().validationMessage).toBe("");
        expect(field().required).toBe(true);
    });

    it("a form reset puts back the choice it was rendered with, decided after the event", async () => {
        vi.useFakeTimers();
        try {
            render(MultiSelectHarness, { props: { name: "city" } });
            const form = document.querySelector("form")!;
            await open();
            await fireEvent.click(options()[2]);
            await fireEvent.click(screen.getByRole("button", { name: "Remove Stockholm" }));
            expect(chips()).toEqual(["Malmö"]);
            form.reset();
            // Not yet: it is decided in a task of its own.
            expect(chips()).toEqual(["Malmö"]);
            await vi.advanceTimersByTimeAsync(1);
            expect(chips()).toEqual(["Stockholm"]);
            expect(screen.getByTestId("bound").textContent).toBe("sto");
            expect(new FormData(form).getAll("city")).toEqual(["sto"]);
            expect(field().value).toBe("");
        } finally {
            vi.useRealTimers();
        }
    });

    it("a reset that a listener cancels changes nothing", async () => {
        vi.useFakeTimers();
        try {
            render(MultiSelectHarness, { props: { name: "city" } });
            const form = document.querySelector("form")!;
            form.addEventListener("reset", (event) => event.preventDefault());
            await fireEvent.click(screen.getByRole("button", { name: "Remove Stockholm" }));
            form.reset();
            await vi.advanceTimersByTimeAsync(1);
            expect(chips()).toEqual([]);
        } finally {
            vi.useRealTimers();
        }
    });

    it("a reset of another form does nothing", async () => {
        vi.useFakeTimers();
        try {
            render(MultiSelectHarness, { props: { name: "city" } });
            await fireEvent.click(screen.getByRole("button", { name: "Remove Stockholm" }));
            const other = document.createElement("form");
            document.body.append(other);
            other.reset();
            await vi.advanceTimersByTimeAsync(1);
            expect(chips()).toEqual([]);
            other.remove();
        } finally {
            vi.useRealTimers();
        }
    });
});
