import { cleanup, render, screen } from "@testing-library/svelte";
import { afterEach, describe, expect, it } from "vitest";

import SidebarNavigation from "../src/components/organisms/SidebarNavigation.svelte";

afterEach(cleanup);

const items = [
    { id: "a", label: "Overview", href: "/a" },
    { id: "b", label: "Pagination", href: "/b", badge: "New" },
    { id: "c", label: "Settings", href: "/c", badge: "Beta", group: "secondary" as const },
];

function view(mode: "expanded" | "collapsed") {
    return render(SidebarNavigation, { props: { items, mode, currentPath: "/a", showSearch: false } });
}

describe("SidebarNavigation item badge", () => {
    it("expanded: shows the badge with Badge styles and names the link 'Pagination, New'", () => {
        view("expanded");
        const link = screen.getByRole("link", { name: "Pagination, New" });
        const badge = link.querySelector("[data-sidebar-item-badge]")!;
        expect(badge.textContent?.trim()).toBe("New");
        // Badge styles: the same inline-flex bordered pill the Badge atom draws.
        expect(badge.querySelector(".inline-flex.border")).not.toBeNull();
        // Pushed to the end with a logical margin, so it follows the text direction.
        expect(badge.className).toContain("ms-auto");
        expect(badge.className).not.toContain("ml-auto");
    });

    it("rows without a badge keep their name and markup", () => {
        view("expanded");
        const link = screen.getByRole("link", { name: "Overview" });
        expect(link.querySelector("[data-sidebar-item-badge]")).toBeNull();
    });

    it("collapsed: icon-only row still carries the badge in its name, with a dot for sighted users", () => {
        view("collapsed");
        const link = screen.getByRole("link", { name: "Pagination, New" });
        const dot = link.querySelector("[data-sidebar-item-badge]")!;
        expect(dot.getAttribute("aria-hidden")).toBe("true");
        expect(dot.className).toContain("end-2");
        expect(dot.className).not.toContain("right-2");
        expect(dot.textContent?.trim()).toBe("");
    });

    it("secondary rows take a badge too, in both modes", () => {
        const { unmount } = view("expanded");
        expect(screen.getByRole("link", { name: "Settings, Beta" })).toBeTruthy();
        unmount();
        view("collapsed");
        expect(screen.getByRole("link", { name: "Settings, Beta" })).toBeTruthy();
    });

    it("works in a right-to-left page", () => {
        document.documentElement.setAttribute("dir", "rtl");
        try {
            view("expanded");
            const link = screen.getByRole("link", { name: "Pagination, New" });
            expect(link.querySelector("[data-sidebar-item-badge]")).not.toBeNull();
        } finally {
            document.documentElement.removeAttribute("dir");
        }
    });

    it("the badge replaces a count on the same row instead of showing two", () => {
        render(SidebarNavigation, {
            props: {
                items: [{ id: "x", label: "Inbox", href: "/x", badge: "New", badgeCount: 4 }],
                currentPath: "/",
                showSearch: false,
            },
        });
        const link = screen.getByRole("link", { name: "Inbox, New" });
        expect(link.textContent).not.toContain("4");
    });
});
