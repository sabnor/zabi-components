import { createRawSnippet } from "svelte";
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/svelte";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";

import PickerField from "../src/components/atoms/PickerField.svelte";
import Select from "../src/components/atoms/Select.svelte";
import PickerFieldHarness from "./fixtures/PickerFieldHarness.svelte";

afterEach(cleanup);

const snippet = (html: string) => createRawSnippet(() => ({ render: () => html }));
const classes = (element: Element) => element.className.split(/\s+/);

/**
 * G2: a field-shaped control that shows a value and opens something to choose
 * another from is a select-only combobox (the ARIA practices' "Select-Only
 * Combobox", and their date picker, whose popup is a dialog). As a button it
 * could not say that it was invalid or required. It is still a `<button>`
 * element, so Enter, Space and `disabled` are the browser's own.
 */
describe("PickerField as a combobox", () => {
    it("is one combobox named by its label, with its value as its content and aria-haspopup dialog", () => {
        render(PickerField, { props: { label: "Pub", value: "The Bishops Arms" } });
        const control = screen.getByRole("combobox", { name: "Pub" });
        expect(control.tagName).toBe("BUTTON");
        expect(control.getAttribute("type")).toBe("button");
        expect(control.getAttribute("aria-haspopup")).toBe("dialog");
        expect(control.textContent).toContain("The Bishops Arms");
        // The value is not in the name: it would be said twice.
        expect(control.getAttribute("aria-labelledby")).toBe(`${control.id}-label`);
        // aria-expanded is required of a combobox, so it is there before the app says anything.
        expect(control.getAttribute("aria-expanded")).toBe("false");
        expect(control.hasAttribute("aria-controls")).toBe(false);
        expect(screen.queryByRole("button")).toBeNull();
    });

    it("shows the placeholder, in its colour, while it has no value", () => {
        render(PickerField, { props: { label: "Pub", placeholder: "Choose a pub" } });
        const control = screen.getByRole("combobox", { name: "Pub" });
        expect(control.textContent).toContain("Choose a pub");
        expect(classes(control.querySelector("span[id$='-value']")!)).toContain("text-input-placeholder");
    });

    it("says it is invalid with an error, and keeps data-invalid for a form that looks for either", () => {
        render(PickerField, { props: { label: "Pub", error: "Choose a pub" } });
        const control = screen.getByRole("combobox", { name: "Pub" });
        expect(control.getAttribute("aria-invalid")).toBe("true");
        expect(control.getAttribute("data-invalid")).toBe("true");
        expect(document.querySelector('[aria-invalid="true"]')).toBe(control);
        cleanup();
        render(PickerField, { props: { label: "Pub", variant: "warning", message: "Far away" } });
        expect(screen.getByRole("combobox").hasAttribute("aria-invalid")).toBe(false);
        expect(screen.getByRole("combobox").hasAttribute("data-invalid")).toBe(false);
    });

    it("says it is required with the attribute, not with a word in its name", () => {
        render(PickerField, { props: { label: "Pub", value: "Bishops", required: true } });
        const control = screen.getByRole("combobox", { name: "Pub" });
        expect(control.getAttribute("aria-required")).toBe("true");
        expect(control.hasAttribute("aria-label")).toBe(false);
        expect(document.body.textContent).not.toContain("(required)");
        // The asterisk of the label is still drawn.
        expect(classes(document.getElementById(`${control.id}-label`)!)).toContain("after:text-error");
    });

    it("is a combobox when the app names it: aria-label, aria-labelledby or a label elsewhere", async () => {
        render(PickerField, { props: { "aria-label": "Project", value: "Quizrundan" } });
        expect(screen.getByRole("combobox", { name: "Project" }).hasAttribute("aria-labelledby")).toBe(false);
        cleanup();
        document.body.insertAdjacentHTML("beforeend", '<span id="outside-name">Team</span><label for="pf-outside">Pub of the week</label>');
        render(PickerField, { props: { "aria-labelledby": "outside-name", value: "Alpha" } });
        expect(screen.getByRole("combobox", { name: "Team" })).toBeTruthy();
        cleanup();
        // A `<label for>` that is not its own (FormField) is found once the page runs.
        render(PickerField, { props: { id: "pf-outside", value: "Bishops" } });
        await waitFor(() => expect(screen.getByRole("combobox", { name: "Pub of the week" })).toBeTruthy());
        document.getElementById("outside-name")!.remove();
        document.querySelector('label[for="pf-outside"]')!.remove();
    });

    it("stays a button with nothing to name it: a combobox is not named by its content", () => {
        render(PickerField, { props: { value: "The Bishops Arms", error: "Choose a pub", required: true } });
        const button = screen.getByRole("button", { name: "The Bishops Arms" });
        expect(button.hasAttribute("role")).toBe(false);
        expect(button.hasAttribute("aria-expanded")).toBe(false);
        // A button can be neither; the form still finds it by data-invalid.
        expect(button.hasAttribute("aria-invalid")).toBe(false);
        expect(button.hasAttribute("aria-required")).toBe(false);
        expect(button.getAttribute("data-invalid")).toBe("true");
        expect(screen.queryByRole("combobox")).toBeNull();
    });

    it("stays a button when it opens a menu, which a combobox cannot: named by label and value, required in the name", () => {
        render(PickerField, { props: { label: "Pub", value: "Bishops", haspopup: "menu" } });
        const button = screen.getByRole("button", { name: "Pub Bishops" });
        expect(button.hasAttribute("role")).toBe(false);
        expect(button.getAttribute("aria-haspopup")).toBe("menu");
        expect(button.hasAttribute("aria-expanded")).toBe(false);
        cleanup();
        render(PickerField, { props: { label: "Pub", value: "Bishops", haspopup: "true", required: true, error: "No" } });
        const required = screen.getByRole("button", { name: "Pub, (required), Bishops" });
        expect(required.hasAttribute("aria-required")).toBe(false);
        expect(required.hasAttribute("aria-invalid")).toBe(false);
        expect(required.getAttribute("data-invalid")).toBe("true");
    });

    it("opens with the Down arrow, as Enter and Space do, and not while it is open", async () => {
        const onclick = vi.fn();
        const onkeydown = vi.fn();
        const { rerender } = render(PickerField, { props: { label: "Pub", onclick, onkeydown } });
        await userEvent.tab();
        expect(document.activeElement).toBe(screen.getByRole("combobox"));
        await userEvent.keyboard("{ArrowDown}");
        expect(onclick).toHaveBeenCalledTimes(1);
        await userEvent.keyboard("{Alt>}{ArrowDown}{/Alt}");
        expect(onclick).toHaveBeenCalledTimes(2);
        // The app's own handler still hears the key.
        expect(onkeydown).toHaveBeenCalled();
        await rerender({ label: "Pub", onclick, onkeydown, expanded: true });
        await userEvent.keyboard("{ArrowDown}");
        expect(onclick).toHaveBeenCalledTimes(2);
        cleanup();
        // A plain button has no such key.
        const menu = vi.fn();
        render(PickerField, { props: { label: "Pub", haspopup: "menu", onclick: menu } });
        await userEvent.tab();
        await userEvent.keyboard("{ArrowDown}");
        expect(menu).not.toHaveBeenCalled();
    });

    it("shows the value in the body colour, wrapping by default so a long name can be read (Z-156)", () => {
        render(PickerField, { props: { label: "Pub", value: "Bishops", placeholder: "Choose" } });
        const text = screen.getByText("Bishops");
        expect(classes(text)).not.toContain("text-input-placeholder");
        expect(classes(text)).toEqual(expect.arrayContaining(["min-w-0", "wrap-break-word"]));
        expect(classes(text)).not.toContain("truncate");
    });

    it("cuts the value after one line with lines={1}, and after two with lines={2}", () => {
        render(PickerField, { props: { label: "Pub", value: "Bishops", lines: 1 } });
        expect(classes(screen.getByText("Bishops"))).toContain("truncate");
        cleanup();
        render(PickerField, { props: { label: "Pub", value: "Bishops", lines: 2 } });
        expect(classes(screen.getByText("Bishops"))).toEqual(expect.arrayContaining(["line-clamp-2", "wrap-break-word"]));
    });

    it("takes haspopup, expanded and controls", () => {
        render(PickerField, { props: { label: "Pub", haspopup: "listbox", expanded: true, controls: "sheet-1" } });
        const button = screen.getByRole("combobox");
        expect(button.getAttribute("aria-haspopup")).toBe("listbox");
        expect(button.getAttribute("aria-expanded")).toBe("true");
        expect(button.getAttribute("aria-controls")).toBe("sheet-1");
        cleanup();
        render(PickerField, { props: { label: "Pub", expanded: false } });
        expect(screen.getByRole("combobox").getAttribute("aria-expanded")).toBe("false");
    });

    it("describes the field by its hint and its error", () => {
        render(PickerField, { props: { label: "Pub", hint: "Where you drank", error: "Choose a pub", "aria-describedby": "extra" } });
        const button = screen.getByRole("combobox");
        const ids = button.getAttribute("aria-describedby")!.split(" ");
        expect(ids[0]).toBe("extra");
        expect(document.getElementById(ids[1])!.textContent).toBe("Where you drank");
        expect(document.getElementById(ids[2])!.textContent).toContain("Choose a pub");
        expect(document.getElementById(ids[2])!.getAttribute("role")).toBe("alert");
        expect(classes(button)).toContain("border-error");
    });

    it("has no describedby without hint or message", () => {
        render(PickerField, { props: { label: "Pub" } });
        expect(screen.getByRole("combobox").hasAttribute("aria-describedby")).toBe(false);
    });

    it("renders a hidden input only with a name, holding formValue", () => {
        const { container } = render(PickerField, { props: { label: "Pub", value: "Bishops" } });
        expect(container.querySelector("input")).toBeNull();
        cleanup();
        const second = render(PickerField, { props: { label: "Pub", value: "Bishops", name: "pub", formValue: "42" } });
        const hidden = second.container.querySelector("input")!;
        expect(hidden.type).toBe("hidden");
        expect(hidden.name).toBe("pub");
        expect(hidden.value).toBe("42");
    });

    it("renders leading content and replaces the value text with children", () => {
        render(PickerField, {
            props: { label: "Pub", value: "Bishops", leading: snippet("<i data-testid='icon'></i>"), children: snippet("<b>Rich</b>") },
        });
        expect(screen.getByTestId("icon")).toBeTruthy();
        expect(screen.getByText("Rich")).toBeTruthy();
        expect(screen.queryByText("Bishops")).toBeNull();
    });

    it("calls onclick, and does not when disabled", async () => {
        const onclick = vi.fn();
        render(PickerField, { props: { label: "Pub", onclick } });
        await userEvent.click(screen.getByRole("combobox"));
        expect(onclick).toHaveBeenCalledTimes(1);
        cleanup();
        const again = vi.fn();
        render(PickerField, { props: { label: "Pub", onclick: again, disabled: true } });
        const button = screen.getByRole("combobox") as HTMLButtonElement;
        expect(button.disabled).toBe(true);
        await userEvent.click(button);
        expect(again).not.toHaveBeenCalled();
    });

    it("is operated with the keyboard", async () => {
        const onclick = vi.fn();
        render(PickerField, { props: { label: "Pub", onclick } });
        await userEvent.tab();
        expect(document.activeElement).toBe(screen.getByRole("combobox"));
        await userEvent.keyboard("{Enter}");
        await userEvent.keyboard(" ");
        expect(onclick).toHaveBeenCalledTimes(2);
    });

    it("exposes its element, so the app can return focus to it", async () => {
        render(PickerFieldHarness, { props: { scenario: "bound" } });
        await userEvent.click(screen.getByRole("button", { name: "Return focus" }));
        expect(document.activeElement).toBe(screen.getByRole("combobox", { name: "Pub" }));
    });

    it("is 44px on a coarse pointer and has a focus ring, as Select's trigger", () => {
        render(PickerField, { props: { label: "Pub", size: "md" } });
        const button = screen.getByRole("combobox");
        expect(classes(button)).toEqual(expect.arrayContaining(["focus-ring", "pointer-coarse:min-h-11", "min-h-10", "bg-input", "active:bg-input-active", "rounded-control"]));
    });
});

describe("PickerField as a link", () => {
    it("is an <a href> with its role native and no popup attributes", () => {
        render(PickerField, { props: { label: "Pub", placeholder: "Choose", href: "/pubs/choose", expanded: true, controls: "x" } });
        const link = screen.getByRole("link", { name: "Pub Choose" });
        expect(link.tagName).toBe("A");
        expect(link.getAttribute("href")).toBe("/pubs/choose");
        expect(link.hasAttribute("role")).toBe(false);
        expect(link.hasAttribute("aria-haspopup")).toBe(false);
        expect(link.hasAttribute("aria-expanded")).toBe(false);
    });

    it("lets onclick prevent the navigation", async () => {
        const onclick = vi.fn((event: MouseEvent) => event.preventDefault());
        render(PickerField, { props: { label: "Pub", href: "/pubs/choose", onclick } });
        const link = screen.getByRole("link");
        expect(await fireEvent.click(link)).toBe(false);
        expect(onclick).toHaveBeenCalled();
    });

    it("a disabled link has no href, is aria-disabled and swallows the press", async () => {
        const onclick = vi.fn();
        render(PickerField, { props: { label: "Pub", href: "/pubs/choose", disabled: true, onclick } });
        const link = screen.getByRole("link");
        expect(link.hasAttribute("href")).toBe(false);
        expect(link.getAttribute("aria-disabled")).toBe("true");
        await userEvent.click(link);
        expect(onclick).not.toHaveBeenCalled();
    });
});

describe("Select's trigger is unchanged by the shared field classes", () => {
    it("keeps the surface, size and edge classes it always had", () => {
        render(Select, { props: { label: "Team", options: [{ value: "a", label: "Alpha" }], value: "a" } });
        const trigger = screen.getByRole("combobox", { name: /Team/ });
        expect(classes(trigger)).toEqual(
            expect.arrayContaining([
                "focus-ring", "w-full", "min-w-0", "cursor-pointer", "rounded-control", "border", "bg-input", "text-body",
                "hover:bg-input-hover", "active:bg-input-active", "focus-visible:bg-input-focus", "disabled:bg-input-disabled",
                "disabled:text-action-disabled-text", "flex", "items-center", "justify-between", "gap-2",
                "min-h-10", "px-3", "py-2", "max-sm:py-1", "pointer-coarse:min-h-11", "text-sm", "max-sm:text-base",
                "border-input-border", "enabled:hover:border-input-border-hover",
            ]),
        );
    });
});

describe("PickerField appearance", () => {
    it("is the boxed field by default", () => {
        render(PickerField, { props: { label: "Pub", value: "Bishops" } });
        expect(classes(screen.getByRole("combobox"))).toEqual(expect.arrayContaining(["border", "bg-input", "border-input-border"]));
    });

    it("drops the field edge and fill as a row, with a hover and pressed fill", () => {
        render(PickerField, { props: { appearance: "row", "aria-label": "Project", value: "Quizrundan" } });
        const button = screen.getByRole("combobox", { name: "Project" });
        const list = classes(button);
        expect(list).toEqual(expect.arrayContaining(["border-transparent", "hover:bg-surface-hover", "active:bg-surface-active", "w-full"]));
        expect(list).not.toContain("bg-input");
        expect(list).not.toContain("border-input-border");
        expect(list).not.toContain("hover:bg-input-hover");
        expect(button.querySelector("svg")).not.toBeNull();
    });

    it("keeps the error text and edge as a row", () => {
        render(PickerField, { props: { appearance: "row", "aria-label": "Project", error: "Choose a project" } });
        expect(classes(screen.getByRole("combobox"))).toContain("border-error");
        expect(screen.getByRole("alert").textContent).toContain("Choose a project");
    });

    it("is a link as a row with href", () => {
        render(PickerField, { props: { appearance: "row", "aria-label": "Project", href: "/projects" } });
        const link = screen.getByRole("link", { name: "Project" });
        expect(link.tagName).toBe("A");
        expect(classes(link)).toEqual(expect.arrayContaining(["border-transparent", "hover:bg-surface-hover"]));
        expect(classes(link)).not.toContain("bg-input");
    });
});
