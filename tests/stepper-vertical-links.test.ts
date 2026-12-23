import { cleanup, render, screen, within } from "@testing-library/svelte";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";

import Stepper from "../src/components/molecules/Stepper.svelte";
import { normalizeSteps } from "../src/components/util/stepper";

afterEach(cleanup);

const pages = [
    { label: "Cart", description: "Three items", href: "/checkout/cart" },
    { label: "Delivery", description: "Address and time", href: "/checkout/delivery" },
    { label: "Payment", description: "Card or invoice", href: "/checkout/payment" },
];
const described = pages.map(({ label, description }) => ({ label, description }));

const nav = () => screen.getByRole("navigation");
const list = () => within(nav()).getByRole("list");
const items = () => within(list()).getAllByRole("listitem");
const links = () => within(nav()).queryAllByRole("link");
/** What a screen reader reads for each step: the text that is not hidden from it. */
const read = () =>
    items().map((item) => {
        const copy = item.cloneNode(true) as HTMLElement;
        for (const hidden of copy.querySelectorAll('[aria-hidden="true"]')) hidden.remove();
        return copy.textContent!.replace(/\s+/g, " ").trim();
    });

describe("Stepper, vertical", () => {
    it("says so on the host and is the same landmark, list and names", () => {
        render(Stepper, { props: { steps: described, current: 1, orientation: "vertical" } });
        expect(nav().getAttribute("data-orientation")).toBe("vertical");
        expect(screen.getByRole("navigation", { name: "Progress" })).toBe(nav());
        expect(list().tagName).toBe("OL");
        expect(items()).toHaveLength(3);
        expect(read()).toEqual([
            "Step 1 of 3: Cart, completed Three items",
            "Step 2 of 3: Delivery, current Address and time",
            "Step 3 of 3: Payment, upcoming Card or invoice",
        ]);
        expect(items().map((item) => item.getAttribute("aria-current"))).toEqual([null, "step", null]);
    });

    it("has the description under the label, inside the step it describes", () => {
        render(Stepper, { props: { steps: described, current: 1, orientation: "vertical" } });
        for (const [index, item] of items().entries()) {
            const label = item.querySelector(".stepper-label")!;
            const description = item.querySelector(".stepper-description")!;
            expect(description.textContent).toBe(described[index].description);
            // The next element after the label, in the same column of text.
            expect(label.nextElementSibling).toBe(description);
            expect(description.parentElement).toBe(label.parentElement);
        }
    });

    it("draws a line after every step but the last", () => {
        render(Stepper, { props: { steps: described, current: 1, orientation: "vertical" } });
        expect(items().map((item) => item.querySelectorAll(".stepper-connector").length)).toEqual([1, 1, 0]);
    });

    it("is always the full drawing: layout is not read, and no width is worked out for auto", () => {
        const six = ["Uppgifter", "Leveransadress", "Betalningsuppgifter", "Granska beställning", "Bekräftelse", "Klart"];
        for (const layout of ["auto", "full", "compact"] as const) {
            const { unmount } = render(Stepper, { props: { steps: six, current: 1, orientation: "vertical", layout } });
            expect(nav().getAttribute("data-layout")).toBe("full");
            expect(nav().querySelector<HTMLElement>(".stepper-gauge")!.style.getPropertyValue("--zabi-stepper-full")).toBe("");
            unmount();
        }
    });

    it("says nothing of orientation when horizontal, given or not", () => {
        const { unmount } = render(Stepper, { props: { steps: described, orientation: "horizontal" } });
        expect(nav().hasAttribute("data-orientation")).toBe(false);
        expect(nav().getAttribute("data-layout")).toBe("auto");
        unmount();
        render(Stepper, { props: { steps: described } });
        expect(nav().hasAttribute("data-orientation")).toBe(false);
    });

    it("keeps going back with interactive", async () => {
        const onstepchange = vi.fn();
        render(Stepper, { props: { steps: described, current: 2, orientation: "vertical", interactive: true, onstepchange } });
        await userEvent.click(screen.getByRole("button", { name: /Step 1 of 3: Cart, completed/ }));
        expect(onstepchange).toHaveBeenCalledWith(0);
        expect(items().map((item) => item.getAttribute("data-state"))).toEqual(["current", "upcoming", "upcoming"]);
    });
});

describe("Stepper, steps that are links", () => {
    it("keeps the address on the step", () => {
        expect(normalizeSteps(["A", { label: "B", href: "/b" }])).toEqual([{ label: "A" }, { label: "B", href: "/b" }]);
    });

    it("makes the completed steps and the current one links, and leaves an upcoming one as text", () => {
        render(Stepper, { props: { steps: pages, current: 1 } });
        expect(links().map((link) => link.getAttribute("href"))).toEqual(["/checkout/cart", "/checkout/delivery"]);
        expect(items()[2].querySelector("a, button")).toBeNull();
        expect(items()[2].textContent).toContain("Payment");
        expect(nav().innerHTML).not.toContain("/checkout/payment");
    });

    it("names each link as the step is read: number, label, state and description", () => {
        render(Stepper, { props: { steps: pages, current: 1 } });
        expect(screen.getByRole("link", { name: "Step 1 of 3: Cart, completed Three items" })).toBe(links()[0]);
        expect(screen.getByRole("link", { name: "Step 2 of 3: Delivery, current Address and time" })).toBe(links()[1]);
    });

    it("marks the current step once, on its link", () => {
        render(Stepper, { props: { steps: pages, current: 1 } });
        expect(links().map((link) => link.getAttribute("aria-current"))).toEqual([null, "step"]);
        expect(nav().querySelectorAll('[aria-current="step"]')).toHaveLength(1);
        expect(items()[1].hasAttribute("aria-current")).toBe(false);
    });

    it("marks the current step on the list item when that step has no address", () => {
        render(Stepper, { props: { steps: [pages[0], { label: "Delivery" }, pages[2]], current: 1 } });
        expect(links()).toHaveLength(1);
        expect(items()[1].getAttribute("aria-current")).toBe("step");
        expect(nav().querySelectorAll('[aria-current="step"]')).toHaveLength(1);
    });

    it("has no control inside a control, and one control a step at most", () => {
        for (const interactive of [false, true]) {
            const { unmount } = render(Stepper, { props: { steps: pages, current: 2, interactive } });
            for (const item of items()) {
                const controls = item.querySelectorAll("a, button, [tabindex]:not([tabindex='-1'])");
                expect(controls.length).toBeLessThanOrEqual(1);
                for (const control of controls) expect(control.querySelector("a, button, [tabindex]")).toBeNull();
            }
            unmount();
        }
    });

    it("is a link, not a button, when the Stepper is interactive too; a step without an address stays a button", () => {
        render(Stepper, {
            props: { steps: [pages[0], { label: "Delivery" }, pages[2]], current: 2, interactive: true },
        });
        expect(links().map((link) => link.getAttribute("href"))).toEqual(["/checkout/cart", "/checkout/payment"]);
        expect(within(nav()).getAllByRole("button")).toHaveLength(1);
        expect(within(nav()).getByRole("button", { name: /Delivery/ })).toBeTruthy();
    });

    it("goes where the link goes and changes nothing itself", async () => {
        const onstepchange = vi.fn();
        render(Stepper, { props: { steps: pages, current: 2, interactive: true, onstepchange } });
        // jsdom does not navigate; the press is stopped so it does not try.
        links()[0].addEventListener("click", (event) => event.preventDefault());
        await userEvent.click(links()[0]);
        expect(onstepchange).not.toHaveBeenCalled();
        expect(items().map((item) => item.getAttribute("data-state"))).toEqual(["completed", "completed", "current"]);
    });

    it("is reached with Tab, in order, and only the links are", async () => {
        render(Stepper, { props: { steps: pages, current: 1 } });
        await userEvent.tab();
        expect(document.activeElement).toBe(links()[0]);
        await userEvent.tab();
        expect(document.activeElement).toBe(links()[1]);
        await userEvent.tab();
        expect(nav().contains(document.activeElement)).toBe(false);
    });

    it("asks for the touch target only while a step is a link", () => {
        const { unmount } = render(Stepper, { props: { steps: pages, current: 1 } });
        expect(nav().hasAttribute("data-links")).toBe(true);
        unmount();
        render(Stepper, { props: { steps: described, current: 1 } });
        expect(nav().hasAttribute("data-links")).toBe(false);
    });

    it("follows current: a step turns into a link as it is reached", async () => {
        const { rerender } = render(Stepper, { props: { steps: pages, current: 0 } });
        expect(links()).toHaveLength(1);
        await rerender({ steps: pages, current: 2 });
        expect(links()).toHaveLength(3);
        expect(links().map((link) => link.getAttribute("aria-current"))).toEqual([null, null, "step"]);
    });

    it("works the same in the vertical layout", () => {
        render(Stepper, { props: { steps: pages, current: 1, orientation: "vertical" } });
        expect(nav().getAttribute("data-orientation")).toBe("vertical");
        expect(links()).toHaveLength(2);
        expect(list().tagName).toBe("OL");
    });
});

describe("a step that is a link, at rest", () => {
    it("is underlined without a pointer over it, and its focus ring clears the text in a column", async () => {
        const { readFileSync } = await import("node:fs");
        const source = readFileSync("src/components/molecules/Stepper.svelte", "utf8");
        const style = source.slice(source.indexOf("<style>"));
        const hover = style.slice(style.indexOf("@media (hover: hover)"));
        const rest = style.slice(0, style.indexOf("@media (hover: hover)"));
        // The cue is outside the hover query: a touch screen has it too.
        expect(rest).toMatch(/a\.stepper-body \.stepper-label \{\s*text-decoration: underline;/);
        // A button step is still underlined under the pointer only.
        expect(rest).not.toMatch(/button\.stepper-body \.stepper-label \{\s*text-decoration: underline;/);
        expect(hover).toMatch(/button\.stepper-body:hover \.stepper-label \{\s*text-decoration: underline;/);
        expect(rest).toMatch(/\[data-orientation="vertical"\] a\.stepper-body \{\s*padding-inline-end: 8px;/);
    });
});
