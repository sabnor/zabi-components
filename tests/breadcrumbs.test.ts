import { cleanup, render, screen, waitFor, within } from "@testing-library/svelte";
import userEvent from "@testing-library/user-event";
import { createRawSnippet } from "svelte";
import { afterEach, describe, expect, it } from "vitest";

import Breadcrumbs from "../src/components/molecules/Breadcrumbs.svelte";
import { BREADCRUMBS_STRINGS } from "../src/components/util/breadcrumbs";

afterEach(cleanup);

const trail = [
    { label: "Home", href: "/" },
    { label: "Shop", href: "/shop" },
    { label: "Clothes", href: "/shop/clothes" },
    { label: "Jackets", href: "/shop/clothes/jackets" },
    { label: "Winter", href: "/shop/clothes/jackets/winter" },
    { label: "Parkas", href: "/shop/clothes/jackets/winter/parkas" },
];

const nav = () => screen.getByRole("navigation");
const names = () => within(nav()).queryAllByRole("listitem").map((item) => item.textContent!.trim());
const more = () => nav().querySelector<HTMLButtonElement>("[data-breadcrumbs-more]");

describe("Breadcrumbs", () => {
    it("is a navigation landmark named Breadcrumb, with an ordered list of the levels", () => {
        render(Breadcrumbs, { items: trail.slice(0, 3), class: "from-the-app", "data-testid": "crumbs" });
        expect(nav().getAttribute("aria-label")).toBe("Breadcrumb");
        expect(nav().className).toContain("from-the-app");
        expect(nav().getAttribute("data-testid")).toBe("crumbs");
        expect(nav().querySelector("ol")).not.toBeNull();
        expect(names()).toEqual(["Home", "Shop", "Clothes"]);
    });

    it("makes every level but the last a plain link, and the last the current page, not a link", () => {
        render(Breadcrumbs, { items: trail.slice(0, 3) });
        const links = within(nav()).getAllByRole("link");
        expect(links.map((link) => link.getAttribute("href"))).toEqual(["/", "/shop"]);
        const current = nav().querySelectorAll('[aria-current="page"]');
        expect(current).toHaveLength(1);
        expect(current[0].tagName).toBe("SPAN");
        expect(current[0].textContent!.trim()).toBe("Clothes");
        expect(current[0].hasAttribute("href")).toBe(false);
    });

    it("can make the current page a link too, still marked as the current page", () => {
        render(Breadcrumbs, { items: trail.slice(0, 2), linkCurrent: true });
        const current = nav().querySelector('[aria-current="page"]')!;
        expect(current.tagName).toBe("A");
        expect(current.getAttribute("href")).toBe("/shop");
    });

    it("draws a level without an href as text, wherever it is", () => {
        render(Breadcrumbs, { items: [{ label: "Home", href: "/" }, { label: "Section" }, { label: "Page" }] });
        expect(within(nav()).getAllByRole("link")).toHaveLength(1);
        expect(screen.getByText("Section").closest("a")).toBeNull();
    });

    it("hides the separators from assistive technology, and mirrors them in a right-to-left page", () => {
        render(Breadcrumbs, { items: trail.slice(0, 3) });
        const separators = nav().querySelectorAll("[data-breadcrumb-separator]");
        expect(separators).toHaveLength(2);
        for (const separator of separators) {
            expect(separator.getAttribute("aria-hidden")).toBe("true");
            expect(separator.getAttribute("class")).toContain("rtl:rotate-180");
        }
        // No separator after the current page.
        expect(nav().querySelector("li:last-child [data-breadcrumb-separator]")).toBeNull();
    });

    it("wraps a long label instead of cutting it, so nothing is hidden, and has no title that would repeat it", () => {
        const long = "A very long name of a category that will not fit on a phone and is cut at its end";
        render(Breadcrumbs, { items: [{ label: long, href: "/long" }, { label: "Page" }] });
        const link = screen.getByRole("link", { name: long });
        expect(link.hasAttribute("title")).toBe(false);
        expect(nav().querySelector(".truncate, [class*='text-ellipsis']")).toBeNull();
        const text = link.querySelector("span")!;
        expect(text.textContent).toBe(long);
        expect(text.className).toContain("wrap-break-word");
        expect(text.className).toContain("min-w-0");
        expect(nav().querySelector('[aria-current="page"]')!.hasAttribute("title")).toBe(false);
    });

    it("gives every link and the button a 44px touch width on a coarse pointer, whatever the label", () => {
        render(Breadcrumbs, { items: [{ label: "A", href: "/a" }, { label: "B", href: "/b" }, { label: "C", href: "/c" }, { label: "D", href: "/d" }, { label: "Page" }], maxItems: 3 });
        const controls = [...within(nav()).getAllByRole("link"), more()!];
        expect(controls.length).toBeGreaterThan(1);
        for (const control of controls) {
            const classes = control.className.split(/\s+/);
            expect(classes, control.outerHTML).toContain("pointer-coarse:min-w-11");
            expect(classes, control.outerHTML).toContain("pointer-coarse:min-h-11");
            expect(classes).toContain("justify-center");
        }
    });

    it("underlines every link all the time, not only on hover", () => {
        render(Breadcrumbs, { items: trail.slice(0, 3) });
        for (const link of within(nav()).getAllByRole("link")) {
            expect(link.className.split(/\s+/)).toContain("underline");
        }
    });

    it("wraps instead of overflowing sideways, and never makes a scroll box", () => {
        render(Breadcrumbs, { items: trail });
        const list = nav().querySelector("ol")!;
        expect(list.className).toContain("flex-wrap");
        expect(nav().className + list.className).not.toMatch(/overflow-x-(auto|scroll)/);
    });

    it("takes a landmark name from label, or none of its own from aria-labelledby", () => {
        const first = render(Breadcrumbs, { items: trail.slice(0, 2), label: "Product path" });
        expect(nav().getAttribute("aria-label")).toBe("Product path");
        first.unmount();
        render(Breadcrumbs, { items: trail.slice(0, 2), "aria-labelledby": "heading" });
        expect(nav().hasAttribute("aria-label")).toBe(false);
    });

    it("says what the app says: strings, and the default translatable", () => {
        render(Breadcrumbs, {
            items: trail,
            maxItems: 4,
            strings: { label: "Sökväg", showAll: (hidden: number) => `Visa alla nivåer, ${hidden} dolda` },
        });
        expect(nav().getAttribute("aria-label")).toBe("Sökväg");
        expect(more()!.getAttribute("aria-label")).toBe("Visa alla nivåer, 3 dolda");
    });

    it("renders nothing for an empty trail", () => {
        const { container } = render(Breadcrumbs, { items: [] });
        expect(container.querySelector("nav")).toBeNull();
    });

    it("draws a level's inside with the snippet, in the link", () => {
        const item = createRawSnippet((level: () => { label: string }, where: () => { index: number; current: boolean }) => ({
            render: () => `<b>${level().label}:${where().index}:${where().current}</b>`,
        }));
        render(Breadcrumbs, { items: trail.slice(0, 2), item });
        const link = within(nav()).getByRole("link");
        expect(link.querySelector("b")!.textContent).toBe("Home:0:false");
        expect(nav().querySelector('[aria-current="page"] b')!.textContent).toBe("Shop:1:true");
    });
});

describe("Breadcrumbs collapsed", () => {
    it("shows the first level, a button naming how many are hidden, and the last levels", () => {
        render(Breadcrumbs, { items: trail, maxItems: 4 });
        expect(names()).toEqual(["Home", "…", "Winter", "Parkas"]);
        const button = more()!;
        expect(button.tagName).toBe("BUTTON");
        expect(button.getAttribute("type")).toBe("button");
        expect(button.getAttribute("aria-label")).toBe(BREADCRUMBS_STRINGS.showAll(3));
        expect(button.getAttribute("aria-label")).toBe("Show all levels, 3 hidden");
        // The ellipsis itself is not read: the button has a name.
        expect(button.querySelector("[aria-hidden='true']")!.textContent).toBe("…");
    });

    it("does not collapse a trail that fits", () => {
        const fits = render(Breadcrumbs, { items: trail.slice(0, 4), maxItems: 4 });
        expect(more()).toBeNull();
        fits.unmount();
        render(Breadcrumbs, { items: trail.slice(0, 5), maxItems: 5 });
        expect(more()).toBeNull();
    });

    it("shows every level when the button is pressed, and puts focus on the first of the hidden ones", async () => {
        const user = userEvent.setup();
        render(Breadcrumbs, { items: trail, maxItems: 4 });
        more()!.focus();
        await user.keyboard("{Enter}");
        await waitFor(() => expect(more()).toBeNull());
        expect(names()).toEqual(["Home", "Shop", "Clothes", "Jackets", "Winter", "Parkas"]);
        expect(document.activeElement).toBe(within(nav()).getByRole("link", { name: "Shop" }));
        // Tab goes on from there, in order.
        await user.tab();
        expect(document.activeElement).toBe(within(nav()).getByRole("link", { name: "Clothes" }));
    });

    it("works with the space key too", async () => {
        const user = userEvent.setup();
        render(Breadcrumbs, { items: trail, maxItems: 3 });
        more()!.focus();
        await user.keyboard(" ");
        await waitFor(() => expect(more()).toBeNull());
        expect(names()).toHaveLength(6);
    });

    it("gives focus to a hidden level that is not a link, so it does not fall to the page", async () => {
        const user = userEvent.setup();
        const items = [{ label: "Home", href: "/" }, { label: "A" }, { label: "B" }, { label: "C", href: "/c" }, { label: "D" }];
        render(Breadcrumbs, { items, maxItems: 3 });
        await user.click(more()!);
        await waitFor(() => expect(more()).toBeNull());
        const first = screen.getByText("A").closest("[data-breadcrumb-index]") as HTMLElement;
        expect(document.activeElement).toBe(first);
        expect(first.getAttribute("tabindex")).toBe("-1");
        // Focus on text needs a ring of its own: the links have one, the text did not.
        expect(first.className.split(/\s+/)).toContain("focus-ring");
    });

    it("is collapsed again for another trail", async () => {
        const user = userEvent.setup();
        const view = render(Breadcrumbs, { items: trail, maxItems: 4 });
        await user.click(more()!);
        await waitFor(() => expect(more()).toBeNull());
        await view.rerender({ items: [...trail.slice(0, 5), { label: "Gilets", href: "/g" }, { label: "Page" }], maxItems: 4 });
        expect(more()).not.toBeNull();
        expect(names()[0]).toBe("Home");
    });

    it("collapses again when the trail changes, even back to one that was opened before", async () => {
        const user = userEvent.setup();
        const other = [{ label: "Home", href: "/" }, { label: "Shop", href: "/shop" }, { label: "Other" }];
        const view = render(Breadcrumbs, { items: trail, maxItems: 4 });
        await user.click(more()!);
        await waitFor(() => expect(more()).toBeNull());
        await view.rerender({ items: other, maxItems: 4 });
        expect(more()).toBeNull();
        await view.rerender({ items: trail, maxItems: 4 });
        expect(more()).not.toBeNull();
        expect(names()).toEqual(["Home", "…", "Winter", "Parkas"]);
    });

    it("stays open when a level is only appended to the trail, and closes for any other change", async () => {
        const user = userEvent.setup();
        const view = render(Breadcrumbs, { items: trail, maxItems: 4 });
        await user.click(more()!);
        await waitFor(() => expect(more()).toBeNull());
        await view.rerender({ items: [...trail, { label: "Down parkas" }], maxItems: 4 });
        expect(more()).toBeNull();
        expect(names()).toHaveLength(7);
        // A level taken off the end is another trail: collapsed again.
        await view.rerender({ items: trail.slice(0, 5), maxItems: 4 });
        expect(more()).not.toBeNull();
    });

    it("does not collapse when maxItems equals the number of levels, and does with one level fewer allowed", () => {
        const equal = render(Breadcrumbs, { items: trail, maxItems: trail.length });
        expect(more()).toBeNull();
        expect(names()).toHaveLength(6);
        equal.unmount();
        render(Breadcrumbs, { items: trail, maxItems: trail.length - 1 });
        expect(more()).not.toBeNull();
    });

    it("skips entries that are not objects and reads a missing label as empty, without throwing", () => {
        const items = [null, { label: "Home", href: "/" }, undefined, 5, "text", {}, { href: "/x" }, { label: "Page" }] as never;
        render(Breadcrumbs, { items, maxItems: 3 });
        // Home, {}, {href} and Page remain: 4 levels, collapsed to 3 entries.
        expect(names()).toEqual(["Home", "…", "Page"]);
        expect(nav().querySelector('[aria-current="page"]')!.textContent!.trim()).toBe("Page");
    });

    it("hands the snippet the whole item, extra fields the app put on it included", () => {
        const item = createRawSnippet((level: () => { label: string; icon?: string }) => ({
            render: () => `<b>${level().icon ?? "none"}:${level().label}</b>`,
        }));
        const items = [{ label: "Home", href: "/", icon: "house" }, null, { label: "Page", icon: "file" }] as never;
        render(Breadcrumbs, { items, item });
        expect([...nav().querySelectorAll("b")].map((b) => b.textContent)).toEqual(["house:Home", "file:Page"]);
    });

    it("renders nothing when every entry is unusable", () => {
        const { container } = render(Breadcrumbs, { items: [null, undefined, 3] as never });
        expect(container.querySelector("nav")).toBeNull();
    });

    it("does not collapse with maxItems 0 or none", () => {
        render(Breadcrumbs, { items: trail, maxItems: 0 });
        expect(more()).toBeNull();
        expect(names()).toHaveLength(6);
    });
});
