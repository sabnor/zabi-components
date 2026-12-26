import { flushSync, mount, unmount, type Component } from "svelte";
import { afterEach, describe, expect, it, vi } from "vitest";

import { focusFirstInvalid } from "../src/components";
import Input from "../src/components/atoms/Input.svelte";
import PickerField from "../src/components/atoms/PickerField.svelte";
import Slider from "../src/components/atoms/Slider.svelte";
import CheckboxGroup from "../src/components/molecules/CheckboxGroup.svelte";
import RadioGroup from "../src/components/molecules/RadioGroup.svelte";
import { formFields } from "./fixtures/form-fields";

/**
 * `focusFirstInvalid(root)`: after a failed submit, the first field with an
 * error takes focus. Every field of the package is tried, since they mark
 * an error in three ways (see src/components/util/focus-first-invalid.ts).
 */

const ERROR = "Enter a value.";

const mounts: ReturnType<typeof mount>[] = [];

afterEach(() => {
    for (const mounted of mounts.splice(0)) void unmount(mounted);
    document.body.innerHTML = "";
    vi.restoreAllMocks();
});

function form(): HTMLFormElement {
    document.body.innerHTML = '<button type="button" id="outside">Outside</button><form></form>';
    return document.body.querySelector("form")!;
}

async function add(target: HTMLElement, component: Component<any>, props: Record<string, unknown>): Promise<HTMLElement> {
    const host = document.createElement("div");
    target.append(host);
    mounts.push(mount(component, { target: host, props: { ...props } }));
    flushSync();
    // A field that swaps its native control for its own once mounted (Select, the date fields).
    await new Promise((resolve) => setTimeout(resolve));
    flushSync();
    return host;
}

const options = [
    { value: "a", label: "Alpha" },
    { value: "b", label: "Beta" },
];

describe.each(formFields.filter((field) => field.focusable).map((field) => [field.name, field] as const))("focusFirstInvalid: %s", (_name, field) => {
    it("with an error, a control of the field takes focus", async () => {
        const root = form();
        await add(root, Input, { label: "Before" });
        const host = await add(root, field.component, { ...field.props, error: ERROR });
        await add(root, Input, { label: "After", error: ERROR });
        expect(focusFirstInvalid(root)).toBe(true);
        const active = document.activeElement as HTMLElement;
        expect(host.contains(active)).toBe(true);
        expect(active.matches("input, select, textarea, button, a[href]")).toBe(true);
        expect(active.matches(":disabled")).toBe(false);
        expect(active.closest('[aria-hidden="true"]')).toBeNull();
    });

    it("without an error it is passed over", async () => {
        const root = form();
        const host = await add(root, field.component, { ...field.props });
        const after = await add(root, Input, { label: "After", error: ERROR });
        expect(focusFirstInvalid(root)).toBe(true);
        expect(host.contains(document.activeElement)).toBe(false);
        expect(document.activeElement).toBe(after.querySelector("input"));
    });

    it("an empty list of errors is passed over", async () => {
        const root = form();
        await add(root, field.component, { ...field.props, error: [] });
        expect(focusFirstInvalid(root)).toBe(false);
    });
});

describe("focusFirstInvalid", () => {
    it("returns false and leaves focus where it is when no field has an error", async () => {
        const root = form();
        await add(root, Input, { label: "Name" });
        const outside = document.getElementById("outside")!;
        outside.focus();
        expect(focusFirstInvalid(root)).toBe(false);
        expect(document.activeElement).toBe(outside);
    });

    it("takes the first in document order, whatever marks it", async () => {
        const root = form();
        const group = await add(root, CheckboxGroup, { legend: "Days", options, error: ERROR });
        await add(root, Input, { label: "Name", error: ERROR });
        expect(focusFirstInvalid(root)).toBe(true);
        expect(document.activeElement).toBe(group.querySelector("input"));
    });

    it("looks only inside the root", async () => {
        const root = form();
        const other = document.createElement("div");
        document.body.prepend(other);
        await add(other, Input, { label: "Elsewhere", error: ERROR });
        const inside = await add(root, Input, { label: "Name", error: ERROR });
        expect(focusFirstInvalid(root)).toBe(true);
        expect(document.activeElement).toBe(inside.querySelector("input"));
    });

    it("a radio group gives focus to the chosen radio, its Tab stop", async () => {
        const root = form();
        const group = await add(root, RadioGroup, { legend: "Answer", name: "answer", options, value: "b", error: ERROR });
        expect(focusFirstInvalid(root)).toBe(true);
        expect((document.activeElement as HTMLInputElement).value).toBe("b");
        expect(group.contains(document.activeElement)).toBe(true);
    });

    it("a group gives focus to its first option that is not disabled", async () => {
        const root = form();
        await add(root, CheckboxGroup, {
            legend: "Days",
            name: "days",
            options: [{ value: "a", label: "Alpha", disabled: true }, ...options.slice(1)],
            error: ERROR,
        });
        expect(focusFirstInvalid(root)).toBe(true);
        expect((document.activeElement as HTMLInputElement).value).toBe("b");
    });

    it.each([
        ["a disabled field", (host: HTMLElement) => host.querySelector("input")!.setAttribute("disabled", "")],
        ["a field in a hidden element", (host: HTMLElement) => host.setAttribute("hidden", "")],
        ["a field in an inert element", (host: HTMLElement) => host.setAttribute("inert", "")],
        ["a field hidden from assistive technology", (host: HTMLElement) => host.setAttribute("aria-hidden", "true")],
    ] as const)("skips %s and goes on to the next", async (_name, hide) => {
        const root = form();
        const skipped = await add(root, Input, { label: "First", error: ERROR });
        hide(skipped);
        const next = await add(root, Input, { label: "Second", error: ERROR });
        expect(focusFirstInvalid(root)).toBe(true);
        expect(document.activeElement).toBe(next.querySelector("input"));
    });

    it("skips a field the browser says is not shown (display: none)", async () => {
        const root = form();
        const skipped = await add(root, Input, { label: "First", error: ERROR });
        const next = await add(root, Input, { label: "Second", error: ERROR });
        // jsdom has no checkVisibility: this is what a browser answers for a field in a closed panel.
        (skipped.querySelector("input") as HTMLElement).checkVisibility = () => false;
        (next.querySelector("input") as HTMLElement).checkVisibility = () => true;
        expect(focusFirstInvalid(root)).toBe(true);
        expect(document.activeElement).toBe(next.querySelector("input"));
    });

    it("skips a disabled group whole", async () => {
        const root = form();
        await add(root, CheckboxGroup, { legend: "Days", name: "days", options, disabled: true, error: ERROR });
        expect(focusFirstInvalid(root)).toBe(false);
    });

    it("finds a PickerField that is a plain button or a link, by data-invalid", async () => {
        const root = form();
        const menu = await add(root, PickerField, { label: "Sort", value: "Newest", haspopup: "menu", error: ERROR });
        expect(focusFirstInvalid(root)).toBe(true);
        expect(document.activeElement).toBe(menu.querySelector("button"));
        menu.remove();
        const link = await add(root, PickerField, { label: "Place", value: "", href: "/places", error: ERROR });
        expect(focusFirstInvalid(root)).toBe(true);
        expect(document.activeElement).toBe(link.querySelector("a"));
    });

    it("finds a Slider in its error variant, and a field of the app's own", async () => {
        const root = form();
        const slider = await add(root, Slider, { label: "Volume", variant: "error", message: ERROR });
        expect(focusFirstInvalid(root)).toBe(true);
        expect(document.activeElement).toBe(slider.querySelector("input"));
        slider.remove();
        root.insertAdjacentHTML("beforeend", '<div data-invalid="true"><span>Colour</span><button type="button" id="own">Red</button></div>');
        expect(focusFirstInvalid(root)).toBe(true);
        expect(document.activeElement?.id).toBe("own");
    });

    it("takes the root itself when it is the marked field", () => {
        document.body.innerHTML = '<input id="alone" aria-invalid="true" />';
        expect(focusFirstInvalid(document.getElementById("alone")!)).toBe(true);
        expect(document.activeElement?.id).toBe("alone");
    });

    describe("scrolling", () => {
        const media = (reduce: boolean) =>
            vi.spyOn(window, "matchMedia").mockImplementation((query) => ({ matches: reduce && query.includes("reduce"), media: query }) as MediaQueryList);

        async function scrolled() {
            const root = form();
            const host = await add(root, Input, { label: "Name", error: ERROR });
            const input = host.querySelector("input")!;
            const scrollIntoView = vi.fn();
            input.scrollIntoView = scrollIntoView;
            const focus = vi.spyOn(input, "focus");
            expect(focusFirstInvalid(root)).toBe(true);
            return { scrollIntoView, focus };
        }

        it("focuses without the browser's own jump, then scrolls the field to the middle", async () => {
            window.matchMedia ??= (() => ({ matches: false })) as never;
            media(false);
            const { scrollIntoView, focus } = await scrolled();
            // `focusVisible`: the ring shows although the submit was pressed with a mouse.
            expect(focus).toHaveBeenCalledWith({ preventScroll: true, focusVisible: true });
            expect(scrollIntoView).toHaveBeenCalledWith({ block: "center", inline: "nearest", behavior: "smooth" });
        });

        it("scrolls at once where less motion is asked for", async () => {
            window.matchMedia ??= (() => ({ matches: false })) as never;
            media(true);
            const { scrollIntoView } = await scrolled();
            // "instant", not "auto": "auto" follows the page's own `scroll-behavior`, which may be smooth.
            expect(scrollIntoView).toHaveBeenCalledWith({ block: "center", inline: "nearest", behavior: "instant" });
        });
    });

    describe("what is around the field, or around the root", () => {
        it.each([
            ["hidden", "hidden", ""],
            ["inert", "inert", ""],
            ["hidden from assistive technology", "aria-hidden", "true"],
        ] as const)("skips a field whose ancestor, some levels up, is %s", async (_name, attribute, value) => {
            const root = form();
            root.innerHTML = "<section><div><div data-slot></div></div></section>";
            const skipped = await add(root.querySelector("[data-slot]")!, Input, { label: "First", error: ERROR });
            root.querySelector("section")!.setAttribute(attribute, value);
            const next = await add(root, Input, { label: "Second", error: ERROR });
            expect(focusFirstInvalid(root)).toBe(true);
            expect(document.activeElement).toBe(next.querySelector("input"));
            expect(skipped.contains(document.activeElement)).toBe(false);
        });

        it.each([
            ["hidden", "hidden", ""],
            ["inert", "inert", ""],
            ["hidden from assistive technology", "aria-hidden", "true"],
        ] as const)("skips a group whose ancestor is %s, whole", async (_name, attribute, value) => {
            const root = form();
            root.innerHTML = "<section><div data-slot></div></section>";
            await add(root.querySelector("[data-slot]")!, RadioGroup, { legend: "Size", name: "size", options, value: "b", error: ERROR });
            root.querySelector("section")!.setAttribute(attribute, value);
            const outside = document.getElementById("outside")!;
            outside.focus();
            expect(focusFirstInvalid(root)).toBe(false);
            expect(document.activeElement).toBe(outside);
        });

        it.each([
            ["hidden", "hidden", ""],
            ["inert", "inert", ""],
            ["hidden from assistive technology", "aria-hidden", "true"],
        ] as const)("finds nothing in a root that is itself inside an element that is %s", async (_name, attribute, value) => {
            const root = form();
            const wrapper = document.createElement("div");
            wrapper.setAttribute(attribute, value);
            root.replaceWith(wrapper);
            wrapper.append(root);
            await add(root, Input, { label: "Name", error: ERROR });
            await add(root, CheckboxGroup, { legend: "Days", name: "days", options, error: ERROR });
            const outside = document.getElementById("outside")!;
            outside.focus();
            expect(focusFirstInvalid(root)).toBe(false);
            expect(document.activeElement).toBe(outside);
        });

        it("a root that is not in the document: false, focus stays where it was, and nothing is scrolled or marked", async () => {
            const root = form();
            const host = await add(root, Input, { label: "Name", error: ERROR });
            await add(root, RadioGroup, { legend: "Size", name: "size", options, error: ERROR });
            const input = host.querySelector("input")!;
            const scrollIntoView = vi.fn();
            input.scrollIntoView = scrollIntoView;
            const outside = document.getElementById("outside")!;
            outside.focus();
            root.remove();
            expect(root.isConnected).toBe(false);
            expect(focusFirstInvalid(root)).toBe(false);
            expect(document.activeElement).toBe(outside);
            expect(scrollIntoView).not.toHaveBeenCalled();
            expect(root.querySelector("[data-zabi-focus-visible]")).toBeNull();
        });
    });

    describe("the focus ring", () => {
        /** What the browser answers for `:focus-visible` on the element, which jsdom cannot know. */
        function focusVisible(element: HTMLElement, answer: boolean | "unknown") {
            const matches = element.matches.bind(element);
            element.matches = (selector: string) => {
                if (selector !== ":focus-visible") return matches(selector);
                if (answer === "unknown") throw new DOMException("not a valid selector", "SyntaxError");
                return answer;
            };
        }

        async function picker() {
            const root = form();
            const host = await add(root, PickerField, { label: "Sort", value: "Newest", haspopup: "menu", error: ERROR });
            return { root, button: host.querySelector("button")! };
        }

        it("where the browser shows the ring by itself, the control is not marked", async () => {
            const { root, button } = await picker();
            focusVisible(button, true);
            expect(focusFirstInvalid(root)).toBe(true);
            expect(button.hasAttribute("data-zabi-focus-visible")).toBe(false);
        });

        it.each([
            ["says the focus is not one to show", false],
            ["does not know :focus-visible", "unknown"],
        ] as const)("where the browser %s, the control is marked until focus leaves it", async (_name, answer) => {
            const { root, button } = await picker();
            focusVisible(button, answer);
            expect(focusFirstInvalid(root)).toBe(true);
            expect(document.activeElement).toBe(button);
            expect(button.getAttribute("data-zabi-focus-visible")).toBe("");
            // Called again for the same field: still one mark, and one blur clears it.
            expect(focusFirstInvalid(root)).toBe(true);
            expect(button.getAttribute("data-zabi-focus-visible")).toBe("");
            document.getElementById("outside")!.focus();
            expect(button.hasAttribute("data-zabi-focus-visible")).toBe(false);
            // Focused again by the person, it is the browser's to decide.
            button.focus();
            expect(button.hasAttribute("data-zabi-focus-visible")).toBe(false);
        });

        it("a field that is passed over is not marked", async () => {
            const root = form();
            const skipped = await add(root, PickerField, { label: "Sort", value: "Newest", haspopup: "menu", error: ERROR });
            skipped.setAttribute("inert", "");
            const next = await add(root, PickerField, { label: "Place", value: "", error: ERROR });
            focusVisible(next.querySelector("button")!, false);
            expect(focusFirstInvalid(root)).toBe(true);
            expect(skipped.querySelector("[data-zabi-focus-visible]")).toBeNull();
            expect(next.querySelector("button")!.hasAttribute("data-zabi-focus-visible")).toBe(true);
        });
    });
});
