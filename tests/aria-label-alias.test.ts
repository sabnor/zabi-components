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
 * Nine components named themselves through an `ariaLabel` prop where every
 * other takes the attribute. `aria-label` is the name going forward: it is
 * what the component reads, in every place it used the old prop, and it wins
 * when both are given. `ariaLabel` still works.
 */

afterEach(cleanup);

describe.each([
    ["List", List, { items: [] }, "ul", "List items"],
    ["NavigationMenu", NavigationMenu, {}, "nav", "Main navigation"],
    ["SidebarPanel", SidebarPanel, { items: [] }, "aside", "Picker panel"],
] as const)("in use: %s", (_name, component, props, selector, fallback) => {
    const name = () => document.querySelector(selector)?.getAttribute("aria-label");

    it("has its default name with neither", () => {
        render(component, { props });
        expect(name()).toBe(fallback);
    });

    it("takes aria-label", () => {
        render(component, { props: { ...props, "aria-label": "Teams" } });
        expect(name()).toBe("Teams");
    });

    it("still takes ariaLabel", () => {
        render(component, { props: { ...props, ariaLabel: "Older" } });
        expect(name()).toBe("Older");
    });

    it("given both, aria-label wins", () => {
        render(component, { props: { ...props, "aria-label": "Teams", ariaLabel: "Older" } });
        expect(name()).toBe("Teams");
    });

    it("an empty aria-label is no name: the older prop, then the default", () => {
        const first = render(component, { props: { ...props, "aria-label": "", ariaLabel: "Older" } });
        expect(name()).toBe("Older");
        first.unmount();
        render(component, { props: { ...props, "aria-label": "" } });
        expect(name()).toBe(fallback);
    });
});

const trigger = createRawSnippet(() => ({ render: () => "<span>trigger</span>" }));
const names = (selector: string) =>
    [...document.querySelectorAll(selector)].map((element) => element.getAttribute("aria-label"));

describe("beyond the root element", () => {
    it.each(["aria-label", "ariaLabel"] as const)("Dropdown: %s names the menu, not the wrapper", (prop) => {
        const { container } = render(Dropdown, { props: { trigger, open: true, [prop]: "Row actions" } });
        expect(names('[role="menu"]')).toEqual(["Row actions"]);
        expect(container.firstElementChild?.getAttribute("aria-label")).toBeNull();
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

    it.each(["aria-label", "ariaLabel"] as const)("Card: %s names an interactive card, as a link and as a button", (prop) => {
        const link = render(Card, { props: { href: "/a", [prop]: "Open team" } });
        expect(names("a")).toEqual(["Open team"]);
        link.unmount();
        render(Card, { props: { onclick: () => {}, [prop]: "Open team" } });
        expect(document.querySelector('[aria-label="Open team"]')).not.toBeNull();
    });

    it("ActionPanel: its own name unless one is given", () => {
        const plain = render(ActionPanel, { props: { title: "Billing", description: "Invoices", href: "/billing" } });
        expect(names("a")).toEqual(["Open Billing"]);
        plain.unmount();
        render(ActionPanel, { props: { title: "Billing", description: "Invoices", href: "/billing", "aria-label": "Go to billing" } });
        expect(names("a")).toEqual(["Go to billing"]);
    });

    it.each(["aria-label", "ariaLabel"] as const)("TopNavbar: %s names the bar", (prop) => {
        render(TopNavbar, { props: { brand: "Zabi", [prop]: "Site" } });
        expect(names("nav")[0]).toBe("Site");
    });
});

describe("Dropdown: aria-labelledby", () => {
    const list = () => document.querySelector('[role="menu"]');

    it.each(["aria-labelledby", "ariaLabelledby"] as const)("%s names the menu in place of its label", (prop) => {
        const { container } = render(Dropdown, { props: { trigger, open: true, [prop]: "heading-id" } });
        expect(list()?.getAttribute("aria-labelledby")).toBe("heading-id");
        expect(list()?.hasAttribute("aria-label")).toBe(false);
        expect(container.firstElementChild?.hasAttribute("aria-labelledby")).toBe(false);
    });

    it("given both, aria-labelledby wins", () => {
        render(Dropdown, { props: { trigger, open: true, "aria-labelledby": "new-id", ariaLabelledby: "old-id" } });
        expect(list()?.getAttribute("aria-labelledby")).toBe("new-id");
    });
});
