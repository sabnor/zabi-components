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
import { createOpenAlias } from "../src/components/util/open-alias";
import OpenAliasHarness from "./fixtures/OpenAliasHarness.svelte";

/**
 * `open` is the name going forward and `isOpen` the older one. Each of the
 * eight components that had `isOpen` takes either, bound: the parent opens it
 * through the one it bound, and the component closing itself (Escape) is seen
 * in the parent's variable. With both given, `open` decides.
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
    ["Dropdown", Dropdown, { ariaLabel: "Menu" }, '[role="menu"]'],
    ["SidebarShell", SidebarShell, { mobile: "drawer", drawerTitle: "Menu", ariaLabel: "Main" }, '[role="dialog"]'],
    ["SidebarNavigation", SidebarNavigation, { items, mobile: "drawer" }, '[role="dialog"]'],
];

const parentValue = () => document.querySelector("[data-parent-value]")?.textContent;
const press = (which: "open" | "close" | "other") =>
    fireEvent.click(document.querySelector(`[data-parent="${which}"]`) as HTMLElement);
const shown = (selector: string) => document.querySelector(selector) !== null;

describe.each(subjects)("%s: open and isOpen are one switch", (_name, component, extra, selector) => {
    it.each(["open", "isOpen"] as const)("bound through %s alone: the parent opens and closes it", async (mode) => {
        render(OpenAliasHarness, { props: { component, mode, extra } });
        expect(shown(selector)).toBe(false);

        await press("open");
        await waitFor(() => expect(shown(selector)).toBe(true));
        expect(parentValue()).toBe("true");

        await press("close");
        await waitFor(() => expect(shown(selector)).toBe(false));

        // And again: a value the component wrote earlier does not shadow the parent's.
        await press("open");
        await waitFor(() => expect(shown(selector)).toBe(true));
    });

    it.each(["open", "isOpen"] as const)("bound through %s alone: closing from inside reaches the parent", async (mode) => {
        render(OpenAliasHarness, { props: { component, mode, extra, start: true } });
        await waitFor(() => expect(shown(selector)).toBe(true));

        // Each listens where it is: on what is open, on the focused element, or on the page.
        await fireEvent.keyDown(document.querySelector(selector) as Element, { key: "Escape" });
        await fireEvent.keyDown(document.activeElement ?? document.body, { key: "Escape" });
        await fireEvent.keyDown(document, { key: "Escape" });
        await fireEvent.keyDown(window, { key: "Escape" });
        await waitFor(() => expect(parentValue()).toBe("false"));
        await waitFor(() => expect(shown(selector)).toBe(false));
    });

    // The component writes to the name the parent did not use, so the two agree. Svelte drops
    // that write when another prop of the parent changes; that must not read as the parent closing it.
    it.each(["open", "isOpen"] as const)(
        "bound through %s alone: closed from inside and reopened, another prop changing leaves it open",
        async (mode) => {
            render(OpenAliasHarness, { props: { component, mode, extra } });
            await press("open");
            await waitFor(() => expect(shown(selector)).toBe(true));
            await fireEvent.keyDown(document.querySelector(selector) as Element, { key: "Escape" });
            await fireEvent.keyDown(document.activeElement ?? document.body, { key: "Escape" });
            await fireEvent.keyDown(document, { key: "Escape" });
            await fireEvent.keyDown(window, { key: "Escape" });
            await waitFor(() => expect(shown(selector)).toBe(false));
            expect(parentValue()).toBe("false");

            await press("open");
            await waitFor(() => expect(shown(selector)).toBe(true));
            await press("other");
            await new Promise((resolve) => setTimeout(resolve, 30));
            expect(shown(selector)).toBe(true);
            expect(parentValue()).toBe("true");

            await press("close");
            await waitFor(() => expect(shown(selector)).toBe(false));
            await press("other");
            await new Promise((resolve) => setTimeout(resolve, 30));
            expect(shown(selector)).toBe(false);
            expect(parentValue()).toBe("false");
        },
    );

    it.each(["open", "isOpen"] as const)("passed one-way as %s: the parent's changes are followed", async (name) => {
        const view = render(component, {
            props: { trigger: snippet("<span>trigger</span>"), children: snippet("<p>inside</p>"), ...extra, [name]: false },
        });
        expect(shown(selector)).toBe(false);
        await view.rerender({ [name]: true });
        await waitFor(() => expect(shown(selector)).toBe(true));
        // A change to something else does not close it.
        await view.rerender({ "data-other": "1" });
        expect(shown(selector)).toBe(true);
        await view.rerender({ [name]: false });
        await waitFor(() => expect(shown(selector)).toBe(false));
        await view.rerender({ [name]: true });
        await waitFor(() => expect(shown(selector)).toBe(true));
    });

    it("given both, open decides", async () => {
        const first = render(OpenAliasHarness, { props: { component, mode: "both", extra, start: false, other: true } });
        expect(shown(selector)).toBe(false);
        first.unmount();
        cleanup();

        render(OpenAliasHarness, { props: { component, mode: "both", extra, start: true, other: false } });
        await waitFor(() => expect(shown(selector)).toBe(true));
        expect(parentValue()).toBe("true");
    });
});

// A close that starts in the Drawer inside goes through the shell's own state. It must reach the
// app's variable before `onclose` is called, as when `isOpen` was the prop itself.
describe.each([
    ["SidebarShell", SidebarShell, { mobile: "drawer", drawerTitle: "Menu", ariaLabel: "Main" }],
    ["SidebarNavigation", SidebarNavigation, { items, mobile: "drawer" }],
] as const)("%s: a close from the drawer inside", (_name, component, extra) => {
    it.each(["open", "isOpen"] as const)("has reached the parent's %s when onclose runs", async (mode) => {
        const seen: boolean[] = [];
        render(OpenAliasHarness, {
            props: { component, mode, extra, start: true, report: (value: boolean) => seen.push(value) },
        });
        await waitFor(() => expect(shown('[role="dialog"]')).toBe(true));
        await fireEvent.keyDown(document.querySelector('[role="dialog"]') as Element, { key: "Escape" });
        await fireEvent.keyDown(document, { key: "Escape" });
        await waitFor(() => expect(parentValue()).toBe("false"));
        expect(seen).toEqual([false]);
    });
});

describe("createOpenAlias", () => {
    it("starts from open, then isOpen, then closed", () => {
        expect(createOpenAlias().start(true, false)).toBe(true);
        expect(createOpenAlias().start(undefined, true)).toBe(true);
        expect(createOpenAlias().start(undefined, undefined)).toBe(false);
    });

    it("follows a prop the parent changed, and open when both were", () => {
        const alias = createOpenAlias();
        alias.start(false, false);
        alias.next(false, false, alias.start(false, false));
        expect(alias.next(false, true, false)).toBe(true);
        expect(alias.next(true, false, true)).toBe(false);
        expect(alias.next(true, true, false)).toBe(true);
    });

    it("keeps a change the component made when no prop says otherwise", () => {
        const alias = createOpenAlias();
        alias.start(undefined, false);
        alias.next(undefined, false, alias.start(undefined, false));
        expect(alias.next(false, true, false)).toBe(true);
        expect(alias.next(true, true, false)).toBe(false);
        expect(alias.next(false, false, true)).toBe(true);
    });

    it("a name the parent used and hands back undefined means closed", () => {
        const alias = createOpenAlias();
        alias.start(undefined, true);
        alias.next(undefined, true, alias.start(undefined, true));
        expect(alias.next(true, undefined, true)).toBe(false);
    });

    it("a name the parent never used says nothing when the component's write to it is dropped", () => {
        const alias = createOpenAlias();
        alias.start(undefined, false);
        alias.next(undefined, false, alias.start(undefined, false));
        // Opened by the parent through isOpen, closed from inside, opened again: open was only ever written here.
        expect(alias.next(false, true, false)).toBe(true);
        expect(alias.next(true, true, false)).toBe(false);
        expect(alias.next(false, true, false)).toBe(true);
        // Svelte drops the write to open.
        expect(alias.next(undefined, true, true)).toBe(true);
    });
});
