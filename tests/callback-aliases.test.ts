import { cleanup, fireEvent, render, screen } from "@testing-library/svelte";
import { readFileSync } from "node:fs";
import { afterEach, describe, expect, it, vi } from "vitest";

import SidebarPanel from "../src/components/organisms/SidebarPanel.svelte";

/**
 * Callbacks are lowercase in this library (`onclick`, `onclose`). Six
 * components had camelCase ones. Each now takes the lowercase name, and the
 * camelCase one is a deprecated alias that still fires; given both, the
 * lowercase one is called.
 */

afterEach(cleanup);

const aliases: Record<string, string[]> = {
    "atoms/Select.svelte": ["onEmptyStateAction"],
    "molecules/Dropdown.svelte": ["onOptionClick"],
    "molecules/SidebarFooter.svelte": ["onLogout", "onThemeToggle", "onProfileClick"],
    "organisms/SidebarAccountPanel.svelte": ["onThemeToggle", "onThemeModeChange", "onLogout", "onAccount", "onClose"],
    "organisms/SidebarNavigation.svelte": [
        "onNavigate",
        "onSearchClick",
        "onLogout",
        "onThemeToggle",
        "onEmptyStateAction",
        "onProfileClick",
    ],
    "organisms/SidebarPanel.svelte": ["onSelect", "onClose", "onEmptyStateAction"],
};

describe.each(Object.entries(aliases))("%s", (file, names) => {
    const source = readFileSync(`src/components/${file}`, "utf8");

    it.each(names)("%s has a lowercase prop that wins, and is marked deprecated", (name) => {
        const lower = name.toLowerCase();
        expect(source).toMatch(new RegExp(`\\n\\s+${lower}\\?: `));
        expect(source).toContain(`/** @deprecated Use \`${lower}\`. Removed in the next major. */`);
        expect(source).toContain(`const ${name} = $derived(${lower} ?? ${name}Deprecated);`);
    });
});

describe("in use: SidebarPanel", () => {
    const items = [{ id: "a", label: "Alpha" }];

    it("calls the lowercase callback", async () => {
        const onselect = vi.fn();
        const onclose = vi.fn();
        render(SidebarPanel, { props: { items, onselect, onclose } });
        await fireEvent.click(screen.getByText("Alpha"));
        expect(onselect).toHaveBeenCalledWith(expect.objectContaining({ id: "a" }));
        await fireEvent.click(screen.getByRole("button", { name: "Close panel" }));
        expect(onclose).toHaveBeenCalledTimes(1);
    });

    it("still calls the camelCase callback", async () => {
        const onSelect = vi.fn();
        render(SidebarPanel, { props: { items, onSelect } });
        await fireEvent.click(screen.getByText("Alpha"));
        expect(onSelect).toHaveBeenCalledTimes(1);
    });

    it("given both, calls the lowercase one only", async () => {
        const onselect = vi.fn();
        const onSelect = vi.fn();
        render(SidebarPanel, { props: { items, onselect, onSelect } });
        await fireEvent.click(screen.getByText("Alpha"));
        expect(onselect).toHaveBeenCalledTimes(1);
        expect(onSelect).not.toHaveBeenCalled();
    });
});
