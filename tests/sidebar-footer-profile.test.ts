import { cleanup, render, screen } from "@testing-library/svelte";
import { afterEach, describe, expect, it } from "vitest";

import SidebarFooter from "../src/components/molecules/SidebarFooter.svelte";
import SidebarNavigation from "../src/components/organisms/SidebarNavigation.svelte";

/**
 * The profile button used to show "Zabi", "hello@zabi.dev" and "ZA" in any
 * app that did not pass its own: the library's demo identity as a signed-in
 * user. With nothing passed it now names nobody, and stays, because it is the
 * way into the account panel.
 */

afterEach(cleanup);

describe("SidebarFooter profile without an identity", () => {
    it("shows no name, email or initials of the library's own", () => {
        const { container } = render(SidebarFooter, { props: {} });
        expect(container.textContent).not.toContain("Zabi");
        expect(container.textContent).not.toContain("hello@zabi.dev");
        expect(container.textContent).not.toMatch(/\bZA\b/);
    });

    it("keeps the profile button, named without a person, with an icon in the avatar", () => {
        const { container } = render(SidebarFooter, { props: {} });
        const button = screen.getByRole("button", { name: "Open account panel" });
        expect(button.getAttribute("aria-haspopup")).toBe("dialog");
        expect(button.querySelector("svg")).not.toBeNull();
        expect(container.querySelectorAll("button .truncate")).toHaveLength(0);
    });

    it("names the button after the profile and takes initials from the name", () => {
        render(SidebarFooter, { props: { profileName: "Anna Lind", profileEmail: "anna@example.com" } });
        // The name holds what the button shows, the address too (WCAG 2.5.3).
        const button = screen.getByRole("button", { name: "Open account panel for Anna Lind, anna@example.com" });
        expect(button.textContent).toContain("AL");
        expect(button.textContent).toContain("Anna Lind");
        expect(button.textContent).toContain("anna@example.com");
        expect(button.querySelector("svg")).toBeNull();
    });

    it("lets profileInitials win over the name, and shows a name with no email", () => {
        const { container } = render(SidebarFooter, { props: { profileName: "Anna Lind", profileInitials: "AN" } });
        expect(container.textContent).toContain("AN");
        expect(container.textContent).not.toContain("AL");
        expect(container.querySelectorAll("button .truncate")).toHaveLength(1);
    });

    it("takes a null name, email and initials as none", () => {
        const nothing = null as unknown as string;
        render(SidebarFooter, { props: { profileName: nothing, profileEmail: nothing, profileInitials: nothing } });
        expect(screen.getByRole("button", { name: "Open account panel" })).toBeTruthy();
    });

    it("names the button after the email when that is all it shows", () => {
        render(SidebarFooter, { props: { profileEmail: "anna@example.com" } });
        expect(screen.getByRole("button", { name: "Open account panel for anna@example.com" })).toBeTruthy();
    });

    it("skips punctuation when it takes initials from the name", () => {
        const { container } = render(SidebarFooter, { props: { profileName: "(anna) o'neil – lind" } });
        expect(container.querySelector("button [aria-hidden='true']")?.textContent?.trim()).toBe("AO");
    });
});

/**
 * The profile button is all the footer draws. Until 10.0 two props of rows it
 * does not have (`showLogout`, `showThemeToggle`, both on by default) kept an
 * empty footer, a line with nothing under it, when the button was turned off.
 */
describe("the footer is there when the profile button is", () => {
    it("SidebarFooter: drawn by default, and nothing at all with showProfile={false}", () => {
        const shown = render(SidebarFooter, { props: {} });
        expect(shown.container.querySelector("footer")).not.toBeNull();
        expect(shown.container.querySelectorAll("footer button")).toHaveLength(1);
        cleanup();

        const hidden = render(SidebarFooter, { props: { showProfile: false } });
        expect(hidden.container.querySelector("footer")).toBeNull();
        expect(hidden.container.querySelector("[data-sidebar-flyout-root]")).toBeNull();
        expect(hidden.container.textContent?.trim()).toBe("");
    });

    it("SidebarNavigation: the same, and the links stay", () => {
        const items = [{ id: "home", label: "Home", href: "#home" }];
        const shown = render(SidebarNavigation, { props: { items, showSearch: false } });
        expect(shown.container.querySelector("footer")).not.toBeNull();
        cleanup();

        const hidden = render(SidebarNavigation, { props: { items, showSearch: false, showProfile: false } });
        expect(hidden.container.querySelector("footer")).toBeNull();
        expect(screen.queryByRole("button", { name: "Open account panel" })).toBeNull();
        expect(screen.getByRole("link", { name: "Home" })).toBeTruthy();
    });

    it("a removed showLogout or showThemeToggle from untyped code brings no empty footer back", () => {
        const { container } = render(SidebarFooter, {
            props: { showProfile: false, showLogout: true, showThemeToggle: true } as Record<string, unknown>,
        });
        expect(container.querySelector("footer")).toBeNull();
    });
});

describe("SidebarNavigation profile without an identity", () => {
    it("passes no demo identity down", () => {
        const { container } = render(SidebarNavigation, { props: { items: [], showSearch: false } });
        expect(container.textContent).not.toContain("hello@zabi.dev");
        expect(screen.getByRole("button", { name: "Open account panel" })).toBeTruthy();
    });
});
