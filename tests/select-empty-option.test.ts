import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/svelte";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";

import Select from "../src/components/atoms/Select.svelte";

/** Options of the app with one whose value is "": a choice like the others, and not the placeholder. */

afterEach(cleanup);

const options = [
    { value: "", label: "Ingen", lang: "sv" },
    { value: "a", label: "Alpha" },
    { value: 3, label: "Three" },
];
const base = { label: "Team", name: "team", options, placeholder: "Pick" };

const nativeOf = (container: HTMLElement) => container.querySelector("select")!;
const triggerOf = (container: HTMLElement) => container.querySelector<HTMLButtonElement>('button[aria-haspopup="listbox"]')!;
const shown = (container: HTMLElement) => triggerOf(container).querySelector("span")!;
const listed = (container: HTMLElement) => [...nativeOf(container).options].map((option) => option.text.trim());
const target = (onchange: ReturnType<typeof vi.fn>) => onchange.mock.calls.map(([event]) => (event as { target: { value: unknown } }).target.value);

describe('Select with an option whose value is ""', () => {
    it.each(["", undefined, null])("shows it for the value %j, as chosen and with its language", async (value) => {
        for (const presentation of ["popover", "sheet"]) {
            const { container } = render(Select, { ...base, presentation, value } as never);
            expect(listed(container)).toEqual(["Ingen", "Alpha", "Three"]);
            expect(nativeOf(container).value).toBe("");
            expect(shown(container).textContent!.trim()).toBe("Ingen");
            expect(shown(container).lang).toBe("sv");
            expect(shown(container).className).not.toContain("text-input-placeholder");
            await userEvent.setup().click(triggerOf(container));
            const selected = (await screen.findAllByRole("option")).filter((option) => option.getAttribute("aria-selected") === "true");
            expect(selected.map((option) => option.textContent!.trim())).toEqual(["Ingen"]);
            cleanup();
        }
        const { container } = render(Select, { ...base, presentation: "native", value } as never);
        expect(listed(container)).toEqual(["Ingen", "Alpha", "Three"]);
        expect(nativeOf(container).selectedIndex).toBe(0);
        expect(nativeOf(container).className).not.toContain("text-input-placeholder");
    });

    it('is given to the app as "", from the list and from the native select', async () => {
        const user = userEvent.setup();
        const onchange = vi.fn();
        const { container } = render(Select, { ...base, presentation: "popover", value: "a", onchange });
        await user.click(triggerOf(container));
        await user.click(await screen.findByRole("option", { name: "Ingen" }));
        await waitFor(() => expect(nativeOf(container).value).toBe(""));
        cleanup();
        const second = render(Select, { ...base, presentation: "native", value: "a", onchange });
        await fireEvent.change(nativeOf(second.container), { target: { value: "" } });
        expect(target(onchange)).toEqual(["", ""]);
    });

    it("is found by the search and is still the one shown", async () => {
        const user = userEvent.setup();
        const { container } = render(Select, { ...base, presentation: "popover", value: "" });
        await user.click(triggerOf(container));
        await user.type(await screen.findByPlaceholderText("Search options"), "alp");
        expect(screen.getAllByRole("option").map((option) => option.textContent!.trim())).toEqual(["Alpha"]);
        expect(shown(container).textContent!.trim()).toBe("Ingen");
    });

    it("comes with options that arrive later, and leaves with them", async () => {
        const { container, rerender } = render(Select, { ...base, value: "", options: [] });
        expect(listed(container)).toEqual(["Pick"]);
        expect(shown(container).className).toContain("text-input-placeholder");
        await rerender({ options });
        expect(listed(container)).toEqual(["Ingen", "Alpha", "Three"]);
        expect(nativeOf(container).value).toBe("");
        expect(shown(container).textContent!.trim()).toBe("Ingen");
        await rerender({ options: options.slice(1) });
        expect(listed(container)).toEqual(["Pick", "Alpha", "Three"]);
        expect(shown(container).textContent!.trim()).toBe("Pick");
    });

    it("says it is loading in the closed field, with no language of an option", () => {
        const { container } = render(Select, { ...base, value: "", isLoading: true });
        expect(shown(container).textContent!.trim()).toBe("Loading options…");
        expect(shown(container).hasAttribute("lang")).toBe(false);
    });

    it.each([true, false])("required answers as in 10.0.0, with it first: %j", (first) => {
        const list = first ? options : [...options.slice(1), options[0]];
        for (const presentation of ["popover", "native"]) {
            for (const [value, missing, text] of [["", false, "Ingen"], [undefined, true, "Pick"]] as const) {
                const { container } = render(Select, { ...base, options: list, presentation, value, required: true } as never);
                const native = nativeOf(container);
                expect(native.validity.valueMissing, `${presentation} ${value}`).toBe(missing);
                expect(native.selectedOptions[0].text.trim()).toBe(text);
                if (presentation === "popover") expect(shown(container).textContent!.trim()).toBe(text);
                cleanup();
            }
        }
    });

    it("a disabled one leaves the placeholder in its place", () => {
        const list = [{ value: "", label: "Choose", disabled: true }, ...options.slice(1)];
        for (const value of ["", undefined]) {
            const { container } = render(Select, { ...base, options: list, value });
            expect(listed(container)).toEqual(["Pick", "Choose", "Alpha", "Three"]);
            expect(shown(container).textContent!.trim()).toBe("Pick");
            expect(shown(container).className).toContain("text-input-placeholder");
            cleanup();
        }
        const { container } = render(Select, { ...base, options: list });
        expect(nativeOf(container).selectedOptions[0].text.trim()).toBe("Pick");
    });

    it.each([
        ["", [""]],
        ["a", []],
        [undefined, [undefined]],
    ])("a form reset goes back to %j", async (value, reported) => {
        const onchange = vi.fn();
        const form = document.body.appendChild(document.createElement("form"));
        const { container } = render(Select, { props: { ...base, presentation: "popover", value, onchange }, target: form } as never);
        const user = userEvent.setup();
        await user.click(triggerOf(container));
        await user.click(await screen.findByRole("option", { name: "Alpha" }));
        onchange.mockClear();
        form.reset();
        await waitFor(() => expect(nativeOf(container).value).toBe(value ?? ""));
        await new Promise((done) => setTimeout(done, 10));
        expect(target(onchange)).toEqual(reported);
        expect(shown(container).textContent!.trim()).toBe(value === "a" ? "Alpha" : "Ingen");
        cleanup();
        form.remove();
    });

    it("an empty label of the app's own keeps showing the placeholder", () => {
        const { container } = render(Select, { ...base, value: "", options: [{ value: "", label: "" }, ...options.slice(1)] });
        expect(shown(container).textContent!.trim()).toBe("Pick");
        expect(shown(container).className).toContain("text-input-placeholder");
    });
});

describe('Select without such an option', () => {
    it("reports undefined for the placeholder, as before", async () => {
        const onchange = vi.fn();
        const { container } = render(Select, { ...base, options: options.slice(1), presentation: "native", value: "", onchange });
        expect(listed(container)).toEqual(["Pick", "Alpha", "Three"]);
        await fireEvent.change(nativeOf(container), { target: { value: "a" } });
        // The placeholder is gone once something is chosen.
        expect(listed(container)).toEqual(["Alpha", "Three"]);
        expect(target(onchange)).toEqual(["a"]);
    });
});
