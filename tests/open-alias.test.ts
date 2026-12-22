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
const press = (which: "open" | "close") =>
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

describe("createOpenAlias", () => {
    it("starts from open, then isOpen, then closed", () => {
        expect(createOpenAlias()(true, false)).toBe(true);
        expect(createOpenAlias()(undefined, true)).toBe(true);
        expect(createOpenAlias()(undefined, undefined)).toBe(false);
    });

    it("afterwards follows whichever changed, and open when both did", () => {
        const alias = createOpenAlias();
        expect(alias(false, false)).toBe(false);
        expect(alias(false, true)).toBe(true);
        expect(alias(true, false)).toBe(false);
        expect(alias(true, false)).toBe(true);
        expect(alias(false, true)).toBe(false);
    });

    it("a name the parent used and hands back undefined means closed", () => {
        const alias = createOpenAlias();
        expect(alias(undefined, true)).toBe(true);
        expect(alias(true, undefined)).toBe(false);
    });

    it("a name the parent never used says nothing when the component's write to it is dropped", () => {
        const viaIsOpen = createOpenAlias();
        expect(viaIsOpen(undefined, false)).toBe(false);
        // The component wrote open=false; the parent then sets isOpen and Svelte drops that write.
        expect(viaIsOpen(undefined, true)).toBe(true);
        expect(viaIsOpen(undefined, true)).toBe(true);

        const viaOpen = createOpenAlias();
        expect(viaOpen(true, undefined)).toBe(true);
        expect(viaOpen(true, undefined)).toBe(true);
        expect(viaOpen(false, undefined)).toBe(false);
    });
});
