import { cleanup, fireEvent, render, screen } from "@testing-library/svelte";
import { createRawSnippet } from "svelte";
import { afterEach, describe, expect, it, vi } from "vitest";

import Select from "../src/components/atoms/Select.svelte";
import Dropdown from "../src/components/molecules/Dropdown.svelte";
import SidebarFooter from "../src/components/molecules/SidebarFooter.svelte";
import SidebarAccountPanel from "../src/components/organisms/SidebarAccountPanel.svelte";
import SidebarNavigation from "../src/components/organisms/SidebarNavigation.svelte";

/**
 * The lowercase callbacks of the Sidebar family and Select, each called from
 * the control that reports it, with its argument. SidebarPanel's are in
 * `sidebar-panel-callbacks.test.ts`, SidebarAccountPanel's theme callbacks in
 * `strings-guard.test.ts`.
 *
 * SidebarFooter and SidebarNavigation have no `onlogout` or `onthemetoggle`:
 * no control ever called them, and 10.0 removed them with the other props of
 * the two rows the footer does not draw. The footer draws the
 * profile button alone; signing out and the theme row are in
 * SidebarAccountPanel, whose own two are tested here and in
 * `strings-guard.test.ts`. That the removed names are reported and kept off
 * the DOM is in `removed-props.test.ts`.
 */

afterEach(cleanup);

describe("SidebarNavigation", () => {
    const items = [
        { id: "home", label: "Home", href: "#home" },
        { id: "team", label: "Team", href: "#team" },
    ];

    it("onnavigate gets the item and the click", async () => {
        const onnavigate = vi.fn();
        render(SidebarNavigation, { props: { items, onnavigate } });
        await fireEvent.click(screen.getByRole("link", { name: "Team" }));
        expect(onnavigate).toHaveBeenCalledTimes(1);
        const [item, event] = onnavigate.mock.calls[0];
        expect(item).toMatchObject({ id: "team", label: "Team" });
        expect(event).toBeInstanceOf(MouseEvent);
    });

    it.each(["expanded", "collapsed"] as const)("onsearchclick from the search button, %s", async (mode) => {
        const onsearchclick = vi.fn();
        render(SidebarNavigation, { props: { items, mode, searchMode: "button", onsearchclick } });
        await fireEvent.click(screen.getByRole("button", { name: /Search/ }));
        expect(onsearchclick).toHaveBeenCalledTimes(1);
        expect(onsearchclick).toHaveBeenCalledWith();
    });

    it("onemptystateaction from the button shown when there are no items", async () => {
        const onemptystateaction = vi.fn();
        render(SidebarNavigation, { props: { items: [], emptyStateActionLabel: "Add a page", onemptystateaction } });
        await fireEvent.click(screen.getByRole("button", { name: "Add a page" }));
        expect(onemptystateaction).toHaveBeenCalledTimes(1);
        expect(onemptystateaction).toHaveBeenCalledWith();
    });

    it("onprofileclick gets the click on the profile button in its footer", async () => {
        const onprofileclick = vi.fn();
        render(SidebarNavigation, { props: { items, profileName: "Anna Lind", onprofileclick } });
        await fireEvent.click(screen.getByRole("button", { name: "Open account panel for Anna Lind" }));
        expect(onprofileclick).toHaveBeenCalledTimes(1);
        expect(onprofileclick.mock.calls[0][0]).toBeInstanceOf(MouseEvent);
    });
});

describe("SidebarFooter", () => {
    it("onprofileclick gets the click on the profile button", async () => {
        const onprofileclick = vi.fn();
        render(SidebarFooter, { props: { onprofileclick } });
        await fireEvent.click(screen.getByRole("button", { name: "Open account panel" }));
        expect(onprofileclick).toHaveBeenCalledTimes(1);
        expect(onprofileclick.mock.calls[0][0]).toBeInstanceOf(MouseEvent);
    });
});

describe("SidebarAccountPanel", () => {
    const row = (name: RegExp) => screen.getByRole("option", { name });

    it("onaccount from the account row, then onclose", async () => {
        const [onaccount, onlogout, onclose] = [vi.fn(), vi.fn(), vi.fn()];
        render(SidebarAccountPanel, { props: { profileName: "Anna Lind", onaccount, onlogout, onclose } });
        await fireEvent.click(row(/Account/));
        expect(onaccount).toHaveBeenCalledTimes(1);
        expect(onaccount).toHaveBeenCalledWith();
        expect(onlogout).not.toHaveBeenCalled();
        expect(onclose).toHaveBeenCalledTimes(1);
        expect(onaccount.mock.invocationCallOrder[0]).toBeLessThan(onclose.mock.invocationCallOrder[0]);
    });

    it("onlogout from the sign-out row, then onclose", async () => {
        const [onaccount, onlogout, onclose] = [vi.fn(), vi.fn(), vi.fn()];
        render(SidebarAccountPanel, { props: { logoutLabel: "Leave", onaccount, onlogout, onclose } });
        await fireEvent.click(row(/Leave/));
        expect(onlogout).toHaveBeenCalledTimes(1);
        expect(onlogout).toHaveBeenCalledWith();
        expect(onaccount).not.toHaveBeenCalled();
        expect(onclose).toHaveBeenCalledTimes(1);
        expect(onlogout.mock.invocationCallOrder[0]).toBeLessThan(onclose.mock.invocationCallOrder[0]);
    });

    it("onclose from the close button, and nothing else", async () => {
        const [onaccount, onlogout, onclose] = [vi.fn(), vi.fn(), vi.fn()];
        render(SidebarAccountPanel, { props: { onaccount, onlogout, onclose } });
        await fireEvent.click(screen.getByRole("button", { name: /Close/ }));
        expect(onclose).toHaveBeenCalledTimes(1);
        expect(onaccount).not.toHaveBeenCalled();
        expect(onlogout).not.toHaveBeenCalled();
    });
});

describe("Select", () => {
    it("onemptystateaction from the button in an open list with no options", async () => {
        const onemptystateaction = vi.fn();
        render(Select, {
            props: { label: "Team", options: [], presentation: "popover", emptyStateActionLabel: "Add a team", onemptystateaction },
        });
        await fireEvent.click(screen.getByRole("combobox"));
        await fireEvent.click(await screen.findByRole("button", { name: "Add a team" }));
        expect(onemptystateaction).toHaveBeenCalledTimes(1);
    });

    it("shows no such button without the callback", async () => {
        render(Select, { props: { label: "Team", options: [], presentation: "popover", emptyStateActionLabel: "Add a team" } });
        await fireEvent.click(screen.getByRole("combobox"));
        expect(await screen.findByRole("listbox")).not.toBeNull();
        expect(screen.queryByRole("button", { name: "Add a team" })).toBeNull();
    });
});

describe("Dropdown", () => {
    it("onoptionclick gets the value of the option clicked", async () => {
        const onoptionclick = vi.fn();
        const trigger = createRawSnippet(() => ({ render: () => "<span>trigger</span>" }));
        const options = [
            { value: "edit", label: "Edit" },
            { value: 2, label: "Archive" },
        ];
        render(Dropdown, { props: { trigger, open: true, options, onoptionclick } });
        await fireEvent.click(screen.getByRole("menuitem", { name: "Archive" }));
        expect(onoptionclick).toHaveBeenCalledTimes(1);
        expect(onoptionclick).toHaveBeenCalledWith(2);
    });
});
