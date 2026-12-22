import { cleanup, render } from "@testing-library/svelte";
import { readFileSync } from "node:fs";
import { afterEach, describe, expect, it } from "vitest";

import List from "../src/components/atoms/List.svelte";
import NavigationMenu from "../src/components/molecules/NavigationMenu.svelte";
import SidebarPanel from "../src/components/organisms/SidebarPanel.svelte";

/**
 * Nine components named themselves through an `ariaLabel` prop where every
 * other takes the attribute. `aria-label` is the name going forward: it is
 * what the component reads, in every place it used the old prop, and it wins
 * when both are given. `ariaLabel` still works.
 */

afterEach(cleanup);

const files = [
    "atoms/ActionPanel.svelte",
    "atoms/Card.svelte",
    "atoms/List.svelte",
    "molecules/Dropdown.svelte",
    "molecules/NavigationMenu.svelte",
    "organisms/SidebarNavigation.svelte",
    "organisms/SidebarPanel.svelte",
    "organisms/SidebarShell.svelte",
    "organisms/TopNavbar.svelte",
];

describe.each(files)("%s", (file) => {
    it("reads aria-label first and keeps ariaLabel as a deprecated alias", () => {
        const source = readFileSync(`src/components/${file}`, "utf8");
        expect(source).toContain('"aria-label": ariaLabelAttr,');
        expect(source).toContain("const ariaLabel = $derived(ariaLabelAttr ?? ariaLabelGiven);");
        expect(source).toContain("/** @deprecated Use `aria-label`. Removed in the next major. */");
    });
});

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
});
