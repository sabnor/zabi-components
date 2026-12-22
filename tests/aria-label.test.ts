import { cleanup, render, waitFor } from "@testing-library/svelte";
import { createRawSnippet } from "svelte";
import { afterEach, describe, expect, it } from "vitest";

import ActionPanel from "../src/components/atoms/ActionPanel.svelte";
import Card from "../src/components/atoms/Card.svelte";
import List from "../src/components/atoms/List.svelte";
import NavigationMenu from "../src/components/molecules/NavigationMenu.svelte";
import Dropdown from "../src/components/molecules/Dropdown.svelte";
import SidebarNavigation from "../src/components/organisms/SidebarNavigation.svelte";
import SidebarPanel from "../src/components/organisms/SidebarPanel.svelte";
import SidebarShell from "../src/components/organisms/SidebarShell.svelte";
import TopNavbar from "../src/components/organisms/TopNavbar.svelte";

/**
 * Nine components took their name through an `ariaLabel` prop until 10.0,
 * where every other takes the attribute. `aria-label` is the prop now, and it
 * is what the component reads in every place it used the old one: a drawer
 * heading and a sheet title as well as the root element. An empty one is no
 * name, and the default stands.
 */

afterEach(cleanup);

describe.each([
    ["List", List, { items: [] }, "ul", "List items"],
    ["NavigationMenu", NavigationMenu, {}, "nav", "Main navigation"],
    ["SidebarPanel", SidebarPanel, { items: [] }, "aside", "Picker panel"],
] as const)("in use: %s", (_name, component, props, selector, fallback) => {
    const name = () => document.querySelector(selector)?.getAttribute("aria-label");

    it("has its default name without one", () => {
        render(component, { props });
        expect(name()).toBe(fallback);
    });

    it("takes aria-label", () => {
        render(component, { props: { ...props, "aria-label": "Teams" } });
        expect(name()).toBe("Teams");
    });

    it("an empty aria-label is no name: the default stands", () => {
        render(component, { props: { ...props, "aria-label": "" } });
        expect(name()).toBe(fallback);
    });
});

const trigger = createRawSnippet(() => ({ render: () => "<span>trigger</span>" }));
const names = (selector: string) =>
    [...document.querySelectorAll(selector)].map((element) => element.getAttribute("aria-label"));

describe("beyond the root element", () => {
    it("Dropdown: aria-label names the menu, not the wrapper", () => {
        const { container } = render(Dropdown, { props: { trigger, open: true, "aria-label": "Row actions" } });
        expect(names('[role="menu"]')).toEqual(["Row actions"]);
        expect(container.firstElementChild?.getAttribute("aria-label")).toBeNull();
    });

    // `ariaLabelledby` until 10.0. The attribute used to land on the wrapper, which it names nothing on.
    it("Dropdown: aria-labelledby names the menu in place of aria-label, not the wrapper", () => {
        const { container } = render(Dropdown, {
            props: { trigger, open: true, "aria-label": "Row actions", "aria-labelledby": "heading" },
        });
        const menu = document.querySelector('[role="menu"]');
        expect(menu?.getAttribute("aria-labelledby")).toBe("heading");
        expect(menu?.getAttribute("aria-label")).toBeNull();
        expect(container.firstElementChild?.getAttribute("aria-labelledby")).toBeNull();
    });

    it("Dropdown: an empty aria-label leaves the menu its default name", () => {
        render(Dropdown, { props: { trigger, open: true, "aria-label": "" } });
        expect(names('[role="menu"]')).toEqual(["Menu"]);
    });

    it.each([
        ["SidebarShell", SidebarShell, {}],
        ["SidebarNavigation", SidebarNavigation, { items: [] }],
    ] as const)("%s: the rail, the drawer and the drawer's heading all take aria-label", async (_name, component, extra) => {
        render(component, { props: { ...extra, mobile: "drawer", open: true, "aria-label": "Workspace" } });
        await waitFor(() => expect(document.querySelector('[role="dialog"]')).not.toBeNull());
        expect(names("nav")).toEqual(["Workspace", "Workspace"]);
        expect(document.querySelector('[role="dialog"] h2')?.textContent?.trim()).toBe("Workspace");
    });

    it("SidebarShell: an empty aria-label does not leave the drawer without a name", async () => {
        render(SidebarShell, { props: { mobile: "drawer", open: true, "aria-label": "" } });
        await waitFor(() => expect(document.querySelector('[role="dialog"]')).not.toBeNull());
        expect(document.querySelector('[role="dialog"] h2')?.textContent?.trim()).toBe("Sidebar navigation");
    });

    it("Card: aria-label names an interactive card, as a link and as a button", () => {
        const link = render(Card, { props: { href: "/a", "aria-label": "Open team" } });
        expect(names("a")).toEqual(["Open team"]);
        link.unmount();
        render(Card, { props: { onclick: () => {}, "aria-label": "Open team" } });
        expect(document.querySelector('[aria-label="Open team"]')).not.toBeNull();
    });

    it("ActionPanel: its own name unless one is given", () => {
        const plain = render(ActionPanel, { props: { title: "Billing", description: "Invoices", href: "/billing" } });
        // No aria-label of its own making: the name is what the panel shows,
        // so the visible text is in it (WCAG 2.5.3). It used to be "Open Billing",
        // which left the description out of the name.
        expect(names("a")).toEqual([null]);
        expect(document.querySelector("a")?.textContent?.replace(/\s+/g, " ").trim()).toBe("Billing Invoices");
        plain.unmount();
        render(ActionPanel, { props: { title: "Billing", description: "Invoices", href: "/billing", "aria-label": "Go to billing" } });
        expect(names("a")).toEqual(["Go to billing"]);
    });

    it("TopNavbar: aria-label names the bar", () => {
        render(TopNavbar, { props: { brand: "Zabi", "aria-label": "Site" } });
        expect(names("nav")[0]).toBe("Site");
    });
});
