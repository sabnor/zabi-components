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
        expect(container.querySelectorAll("[data-sidebar-profile-line]")).toHaveLength(0);
    });

    it("names the button after the profile and takes initials from the name", () => {
        render(SidebarFooter, { props: { profileName: "Anna Lind", profileEmail: "anna@example.com" } });
        const button = screen.getByRole("button", { name: "Open account panel for Anna Lind" });
        expect(button.textContent).toContain("AL");
        expect(button.textContent).toContain("Anna Lind");
        expect(button.textContent).toContain("anna@example.com");
        expect(button.querySelector("svg")).toBeNull();
    });

    it("lets profileInitials win over the name, and shows a name with no email", () => {
        const { container } = render(SidebarFooter, { props: { profileName: "Anna Lind", profileInitials: "AN" } });
        expect(container.textContent).toContain("AN");
        expect(container.textContent).not.toContain("AL");
        expect(container.querySelectorAll("[data-sidebar-profile-line]")).toHaveLength(1);
    });
});

describe("SidebarNavigation profile without an identity", () => {
    it("passes no demo identity down", () => {
        const { container } = render(SidebarNavigation, { props: { items: [], showSearch: false } });
        expect(container.textContent).not.toContain("hello@zabi.dev");
        expect(screen.getByRole("button", { name: "Open account panel" })).toBeTruthy();
    });
});
