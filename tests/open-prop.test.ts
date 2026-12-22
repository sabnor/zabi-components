import { cleanup, fireEvent, render, waitFor } from "@testing-library/svelte";
import { createRawSnippet, type Component } from "svelte";
import { afterEach, describe, expect, it } from "vitest";

import BottomSheet from "../src/components/molecules/BottomSheet.svelte";
import Drawer from "../src/components/molecules/Drawer.svelte";
import Dropdown from "../src/components/molecules/Dropdown.svelte";
import Modal from "../src/components/molecules/Modal.svelte";
import PhotoViewer from "../src/components/molecules/PhotoViewer.svelte";
import SlideUp from "../src/components/molecules/SlideUp.svelte";
import SidebarNavigation from "../src/components/organisms/SidebarNavigation.svelte";
import SidebarShell from "../src/components/organisms/SidebarShell.svelte";
import OpenHarness from "./fixtures/OpenHarness.svelte";

/**
 * `open` is the one switch of the eight components that also had `isOpen`
 * until 10.0. Bound, the parent opens and closes it and a close from inside
 * (Escape) is in the parent's variable, also after another prop of the parent
 * changed. One-way, the parent's changes are followed, and a parent that
 * writes the close back in `onclose` can open it again.
 *
 * SidebarShell hands `open` on to a Drawer, SidebarNavigation to a
 * SidebarShell and Dropdown, on a phone, to a BottomSheet. A close that
 * starts innermost has reached the app's variable when `onclose` runs.
 *
 * Not held here, because Svelte decides it: a parent that passes `open`
 * one-way and does not write a close back still says "open" while the
 * component is closed. Setting it to `true` again then does nothing until it
 * has been `false`, and the component reopens only when `open` sits beside
 * a spread whose contents change. `bind:open`, or writing the close back in
 * `onclose`, avoids both.
 */

afterEach(cleanup);

const photos = [{ src: "/a.jpg", alt: "A" }];
const items = [{ id: "home", label: "Home", href: "#home" }];
const snippet = (html: string) => createRawSnippet(() => ({ render: () => html }));

// eslint-disable-next-line @typescript-eslint/no-explicit-any
const subjects: Array<[string, Component<any>, Record<string, unknown>, string]> = [
    ["Modal", Modal, { title: "T" }, '[role="dialog"]'],
    ["SlideUp", SlideUp, { title: "T" }, '[role="dialog"]'],
    ["BottomSheet", BottomSheet, { title: "T" }, '[role="dialog"]'],
    ["Drawer", Drawer, { title: "T" }, '[role="dialog"]'],
    ["PhotoViewer", PhotoViewer, { photos }, '[role="dialog"]'],
    ["Dropdown", Dropdown, { "aria-label": "Menu" }, '[role="menu"]'],
    ["SidebarShell", SidebarShell, { mobile: "drawer", drawerTitle: "Menu", "aria-label": "Main" }, '[role="dialog"]'],
    ["SidebarNavigation", SidebarNavigation, { items, mobile: "drawer" }, '[role="dialog"]'],
];

const parentValue = () => document.querySelector("[data-parent-value]")?.textContent;
const press = (which: "open" | "close" | "other") =>
    fireEvent.click(document.querySelector(`[data-parent="${which}"]`) as HTMLElement);
const shown = (selector: string) => document.querySelector(selector) !== null;
/** Each listens where it is: on what is open, on the focused element, or on the page. */
const escape = async (selector: string) => {
    await fireEvent.keyDown(document.querySelector(selector) as Element, { key: "Escape" });
    await fireEvent.keyDown(document.activeElement ?? document.body, { key: "Escape" });
    await fireEvent.keyDown(document, { key: "Escape" });
    await fireEvent.keyDown(window, { key: "Escape" });
};
const settle = () => new Promise((resolve) => setTimeout(resolve, 30));

describe.each(subjects)("%s: open", (_name, component, extra, selector) => {
    it("bound: the parent opens and closes it", async () => {
        render(OpenHarness, { props: { component, mode: "bound", extra } });
        expect(shown(selector)).toBe(false);

        await press("open");
        await waitFor(() => expect(shown(selector)).toBe(true));
        expect(parentValue()).toBe("true");

        await press("close");
        await waitFor(() => expect(shown(selector)).toBe(false));

        await press("open");
        await waitFor(() => expect(shown(selector)).toBe(true));
    });

    it("bound: closing from inside reaches the parent", async () => {
        render(OpenHarness, { props: { component, mode: "bound", extra, start: true } });
        await waitFor(() => expect(shown(selector)).toBe(true));

        await escape(selector);
        await waitFor(() => expect(parentValue()).toBe("false"));
        await waitFor(() => expect(shown(selector)).toBe(false));
    });

    it("bound: closed from inside and reopened, another prop changing leaves it as it is", async () => {
        render(OpenHarness, { props: { component, mode: "bound", extra } });
        await press("open");
        await waitFor(() => expect(shown(selector)).toBe(true));
        await escape(selector);
        await waitFor(() => expect(shown(selector)).toBe(false));
        expect(parentValue()).toBe("false");
        await press("other");
        await settle();
        expect(shown(selector)).toBe(false);

        await press("open");
        await waitFor(() => expect(shown(selector)).toBe(true));
        await press("other");
        await settle();
        expect(shown(selector)).toBe(true);
        expect(parentValue()).toBe("true");

        await press("close");
        await waitFor(() => expect(shown(selector)).toBe(false));
        await press("other");
        await settle();
        expect(shown(selector)).toBe(false);
        expect(parentValue()).toBe("false");
    });

    it("one-way: the parent's changes are followed", async () => {
        const view = render(component, {
            props: { trigger: snippet("<span>trigger</span>"), children: snippet("<p>inside</p>"), ...extra, open: false },
        });
        expect(shown(selector)).toBe(false);
        await view.rerender({ open: true });
        await waitFor(() => expect(shown(selector)).toBe(true));
        // A change to something else does not close it.
        await view.rerender({ "data-other": "1" });
        expect(shown(selector)).toBe(true);
        await view.rerender({ open: false });
        await waitFor(() => expect(shown(selector)).toBe(false));
        await view.rerender({ open: true });
        await waitFor(() => expect(shown(selector)).toBe(true));
    });

});

// Dropdown reports no close of its own; SlideUp reports it through `onclick`.
describe.each([
    ...subjects.filter(([name]) => name !== "Dropdown" && name !== "SlideUp").map((subject) => [...subject, "onclose"] as const),
    [...subjects[1], "onclick"] as const,
])("%s: open, one-way", (_name, component, extra, selector, closeProp) => {
    it(`with the close written back by the parent: closed from inside, the parent opens it again`, async () => {
        render(OpenHarness, { props: { component, mode: "one-way", closeProp, extra } });
        await press("open");
        await waitFor(() => expect(shown(selector)).toBe(true));

        await escape(selector);
        await waitFor(() => expect(shown(selector)).toBe(false));
        expect(parentValue()).toBe("false");
        // Another prop of the parent changing does not bring it back.
        await press("other");
        await settle();
        expect(shown(selector)).toBe(false);

        await press("open");
        await waitFor(() => expect(shown(selector)).toBe(true));
        await press("other");
        await settle();
        expect(shown(selector)).toBe(true);

        await press("close");
        await waitFor(() => expect(shown(selector)).toBe(false));
    });
});

describe("a close that starts in the overlay inside", () => {
    it.each([
        ["SidebarShell", SidebarShell, { mobile: "drawer", drawerTitle: "Menu", "aria-label": "Main" }],
        ["SidebarNavigation", SidebarNavigation, { items, mobile: "drawer" }],
    ] as const)("%s: has reached the parent when onclose runs", async (_name, component, extra) => {
        const seen: boolean[] = [];
        render(OpenHarness, {
            props: { component, mode: "bound", extra, start: true, report: (value: boolean) => seen.push(value) },
        });
        await waitFor(() => expect(shown('[role="dialog"]')).toBe(true));
        await escape('[role="dialog"]');
        await waitFor(() => expect(parentValue()).toBe("false"));
        expect(seen).toEqual([false]);
    });

    // Dropdown has no `onclose`: the sheet it opens in writes the close through to the app.
    it("Dropdown in a sheet: a close from the sheet reaches the parent", async () => {
        render(OpenHarness, {
            props: {
                component: Dropdown,
                mode: "bound",
                extra: { "aria-label": "Menu", presentation: "sheet" },
                start: true,
            },
        });
        await waitFor(() => expect(shown('[role="dialog"]')).toBe(true));
        await escape('[role="dialog"]');
        await waitFor(() => expect(parentValue()).toBe("false"));
        await waitFor(() => expect(shown('[role="dialog"]')).toBe(false));

        await press("open");
        await waitFor(() => expect(shown('[role="dialog"]')).toBe(true));
    });
});
