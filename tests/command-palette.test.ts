import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/svelte";
import { afterEach, describe, expect, it, vi } from "vitest";

import CommandPalette from "../src/components/molecules/CommandPalette.svelte";
import {
    commandPaletteMatches,
    groupCommands,
    shortcutMatches,
    type CommandPaletteItem,
} from "../src/components/util/command-palette";
import { SHEET_MEDIA_QUERY } from "../src/components/util/dropdown";
import Harness from "./fixtures/CommandPaletteHarness.svelte";
import ProviderHarness from "./fixtures/ZabiStringsHarness.svelte";

/**
 * CommandPalette: a search field over a grouped list of commands, in a Modal.
 * The field is a combobox and keeps focus; the list is a listbox whose active
 * option the field names. What the browser has to show (the sheet on a phone,
 * the sizes, where focus goes back to) is in playwright/command-palette.spec.ts.
 */

const ITEMS: CommandPaletteItem[] = [
    { id: "new", label: "New trip", group: "Trips", keywords: ["create", "add"], hint: "N" },
    { id: "archive", label: "Archive trip", group: "Trips", disabled: true },
    { id: "home", label: "Go to Överblick", group: "Pages", href: "#overview" },
    { id: "settings", label: "Settings", group: "Pages", href: "#settings" },
    { id: "sign-out", label: "Sign out" },
];

/** Past the overlay's 0ms focus timer. */
const settle = () => new Promise((resolve) => setTimeout(resolve, 30));

const field = () => screen.getByRole("combobox") as HTMLInputElement;
const options = () => screen.queryAllByRole("option");
const labels = () => options().map((option) => option.querySelector("[data-command-label]")?.textContent?.trim());
const active = () => {
    const id = field().getAttribute("aria-activedescendant");
    return id ? document.getElementById(id) : null;
};
const activeLabel = () => active()?.querySelector("[data-command-label]")?.textContent?.trim();
const state = () => screen.getByTestId("state").textContent;
const key = (name: string, init: KeyboardEventInit = {}) => fireEvent.keyDown(field(), { key: name, ...init });
const type = (text: string) => fireEvent.input(field(), { target: { value: text } });

async function open() {
    const opener = screen.getByTestId("opener");
    opener.focus();
    await fireEvent.click(opener);
    await waitFor(() => expect(screen.queryByRole("dialog")).not.toBeNull());
    await settle();
}

function device(phone: boolean) {
    vi.stubGlobal(
        "matchMedia",
        vi.fn((query: string) => ({
            matches: phone && query === SHEET_MEDIA_QUERY,
            media: query,
            addEventListener: () => {},
            removeEventListener: () => {},
            addListener: () => {},
            removeListener: () => {},
            onchange: null,
            dispatchEvent: () => false,
        })),
    );
}

afterEach(() => {
    cleanup();
    document.body.innerHTML = "";
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
    document.body.style.overflow = "";
});

describe("commandPaletteMatches", () => {
    const item = { id: "a", label: "Go to Överblick", keywords: ["Hem", "start"] };

    it("an empty query, or one of spaces, matches everything", () => {
        expect(commandPaletteMatches(item, "")).toBe(true);
        expect(commandPaletteMatches(item, "   ")).toBe(true);
    });

    it("finds a part of the label, whatever the case and the accents", () => {
        expect(commandPaletteMatches(item, "over")).toBe(true);
        expect(commandPaletteMatches(item, "ÖVER")).toBe(true);
        expect(commandPaletteMatches(item, " go to ")).toBe(true);
        expect(commandPaletteMatches({ id: "b", label: "Overview" }, "över")).toBe(true);
        expect(commandPaletteMatches(item, "blick go")).toBe(false);
    });

    it("finds a part of a keyword, and nothing in the hint or the group", () => {
        expect(commandPaletteMatches(item, "hem")).toBe(true);
        expect(commandPaletteMatches(item, "tar")).toBe(true);
        expect(commandPaletteMatches({ id: "c", label: "Save", hint: "Ctrl S", group: "File" }, "ctrl")).toBe(false);
        expect(commandPaletteMatches({ id: "c", label: "Save", hint: "Ctrl S", group: "File" }, "file")).toBe(false);
    });
});

describe("groupCommands", () => {
    it("puts the commands without a group first, then each group where it is first named, order kept", () => {
        const sections = groupCommands(ITEMS);
        expect(sections.map((section) => section.group)).toEqual([undefined, "Trips", "Pages"]);
        expect(sections.map((section) => section.items.map((item) => item.id))).toEqual([
            ["sign-out"],
            ["new", "archive"],
            ["home", "settings"],
        ]);
    });

    it("has no section for nothing", () => {
        expect(groupCommands([])).toEqual([]);
    });
});

describe("shortcutMatches", () => {
    const press = (init: KeyboardEventInit) => new KeyboardEvent("keydown", init);

    it("mod is Command on an Apple device and Control elsewhere", () => {
        expect(shortcutMatches(press({ key: "k", metaKey: true }), "mod+k", true)).toBe(true);
        expect(shortcutMatches(press({ key: "k", ctrlKey: true }), "mod+k", true)).toBe(false);
        expect(shortcutMatches(press({ key: "k", ctrlKey: true }), "mod+k", false)).toBe(true);
        expect(shortcutMatches(press({ key: "k", metaKey: true }), "mod+k", false)).toBe(false);
    });

    it("the modifiers have to be the ones named, no more and no fewer", () => {
        expect(shortcutMatches(press({ key: "k" }), "mod+k", false)).toBe(false);
        expect(shortcutMatches(press({ key: "K", ctrlKey: true, shiftKey: true }), "mod+k", false)).toBe(false);
        expect(shortcutMatches(press({ key: "P", ctrlKey: true, shiftKey: true }), "ctrl+shift+p", false)).toBe(true);
        expect(shortcutMatches(press({ key: "k", ctrlKey: true, altKey: true }), "mod+k", false)).toBe(false);
        expect(shortcutMatches(press({ key: "j", ctrlKey: true }), "mod+k", false)).toBe(false);
    });

    it("a key without a letter is matched as it is typed, with Shift or without", () => {
        expect(shortcutMatches(press({ key: "/" }), "/", false)).toBe(true);
        expect(shortcutMatches(press({ key: "/", shiftKey: true }), "/", false)).toBe(true);
        expect(shortcutMatches(press({ key: "?", shiftKey: true }), "?", false)).toBe(true);
    });

    it("an empty or unreadable shortcut matches nothing", () => {
        expect(shortcutMatches(press({ key: "k", ctrlKey: true }), "", false)).toBe(false);
        expect(shortcutMatches(press({ key: "k", ctrlKey: true }), "mod+", false)).toBe(false);
        expect(shortcutMatches(press({ key: "k", ctrlKey: true }), "hyper+k", false)).toBe(false);
    });
});

describe("CommandPalette: the markup", () => {
    it("renders nothing while it is closed", () => {
        render(Harness, { items: ITEMS });
        expect(screen.queryByRole("dialog")).toBeNull();
        expect(screen.queryByRole("combobox")).toBeNull();
    });

    it("is a modal dialog with a name, holding a combobox that controls a listbox", async () => {
        render(Harness, { items: ITEMS });
        await open();
        const dialog = screen.getByRole("dialog", { name: "Command palette" });
        expect(dialog.getAttribute("aria-modal")).toBe("true");
        expect(dialog.classList.contains("extra-class")).toBe(true);
        expect(dialog.getAttribute("data-testid")).toBe("palette");
        const input = field();
        expect(dialog.contains(input)).toBe(true);
        expect(input.getAttribute("aria-label")).toBe("Search commands");
        expect(input.getAttribute("placeholder")).toBe("Search commands…");
        expect(input.getAttribute("aria-expanded")).toBe("true");
        expect(input.getAttribute("aria-autocomplete")).toBe("list");
        const list = screen.getByRole("listbox", { name: "Commands" });
        expect(input.getAttribute("aria-controls")).toBe(list.id);
        expect(document.activeElement).toBe(input);
    });

    it("lists the commands without a group first, then each group under its label", async () => {
        render(Harness, { items: ITEMS });
        await open();
        expect(labels()).toEqual(["Sign out", "New trip", "Archive trip", "Go to Överblick", "Settings"]);
        const groups = screen.getAllByRole("group");
        expect(groups.map((group) => group.getAttribute("aria-labelledby")).map((id) => document.getElementById(id!)?.textContent?.trim())).toEqual([
            "Trips",
            "Pages",
        ]);
        expect(groups[0].querySelectorAll('[role="option"]')).toHaveLength(2);
        // Each option is a child of the list or of a group in it, and has an id of its own.
        const ids = options().map((option) => option.id);
        expect(new Set(ids).size).toBe(ids.length);
    });

    it("a command with an href is a link, kept out of the Tab order; the others are not links", async () => {
        render(Harness, { items: ITEMS });
        await open();
        const [signOut, , , home] = options();
        expect(home.tagName).toBe("A");
        expect(home.getAttribute("href")).toBe("#overview");
        expect(home.getAttribute("tabindex")).toBe("-1");
        expect(signOut.tagName).not.toBe("A");
    });

    it("shows the hint and the icon of a command, and marks a disabled one", async () => {
        const Icon = (await import("@lucide/svelte/icons/plus")).default;
        render(Harness, { items: [{ ...ITEMS[0], icon: Icon }, ITEMS[1]] });
        await open();
        const [first, second] = options();
        expect(first.querySelector("[data-command-hint]")?.textContent?.trim()).toBe("N");
        expect(first.querySelector('[aria-hidden="true"] svg')).not.toBeNull();
        expect(first.getAttribute("aria-disabled")).toBeNull();
        expect(second.getAttribute("aria-disabled")).toBe("true");
    });

    it("the first command that can be chosen is the active one", async () => {
        render(Harness, { items: [ITEMS[1], ITEMS[0], ITEMS[4]] });
        await open();
        expect(activeLabel()).toBe("Sign out");
        expect(active()?.getAttribute("aria-selected")).toBe("true");
        expect(options().filter((option) => option.getAttribute("aria-selected") === "true")).toHaveLength(1);
    });
});

describe("CommandPalette: the keyboard", () => {
    it("Arrow Down and Arrow Up move through the commands, skip a disabled one and wrap", async () => {
        render(Harness, { items: ITEMS });
        await open();
        expect(activeLabel()).toBe("Sign out");
        await key("ArrowDown");
        expect(activeLabel()).toBe("New trip");
        await key("ArrowDown");
        expect(activeLabel()).toBe("Go to Överblick");
        await key("ArrowDown");
        await key("ArrowDown");
        expect(activeLabel()).toBe("Sign out");
        await key("ArrowUp");
        expect(activeLabel()).toBe("Settings");
        expect(document.activeElement).toBe(field());
    });

    it("Home and End go to the first and the last command", async () => {
        render(Harness, { items: ITEMS });
        await open();
        await key("End");
        expect(activeLabel()).toBe("Settings");
        await key("Home");
        expect(activeLabel()).toBe("Sign out");
    });

    it("Enter runs the active command: its own onselect, then the palette's, and the palette closes", async () => {
        const own = vi.fn();
        const onselect = vi.fn();
        const onclose = vi.fn();
        render(Harness, { items: [{ ...ITEMS[0], onselect: own }, ITEMS[4]], onselect, onclose });
        await open();
        await key("ArrowDown");
        await key("Enter");
        expect(own).toHaveBeenCalledTimes(1);
        expect(own.mock.calls[0]).toHaveLength(1);
        expect(own.mock.calls[0][0].item.id).toBe("new");
        expect(onselect).toHaveBeenCalledTimes(1);
        expect(onselect.mock.calls[0][0].item.id).toBe("new");
        expect(own.mock.invocationCallOrder[0]).toBeLessThan(onselect.mock.invocationCallOrder[0]);
        await waitFor(() => expect(state()).toBe("closed"));
        expect(screen.queryByRole("dialog")).toBeNull();
        // Choosing a command is reported by onselect, not by onclose.
        expect(onclose).not.toHaveBeenCalled();
    });

    it("Enter on a link presses the link", async () => {
        const onselect = vi.fn();
        render(Harness, { items: ITEMS, onselect });
        await open();
        await type("settings");
        const link = options()[0] as HTMLAnchorElement;
        const pressed = vi.fn((event: Event) => event.preventDefault());
        link.addEventListener("click", pressed);
        await key("Enter");
        expect(pressed).toHaveBeenCalledTimes(1);
        expect(onselect.mock.calls[0][0].item.id).toBe("settings");
        await waitFor(() => expect(state()).toBe("closed"));
    });

    it("Enter with nothing to run does nothing", async () => {
        const onselect = vi.fn();
        render(Harness, { items: ITEMS, onselect });
        await open();
        await type("zzz");
        await key("Enter");
        expect(onselect).not.toHaveBeenCalled();
        expect(state()).toBe("open");
    });

    it("a key pressed while a text is being composed is left alone", async () => {
        const onselect = vi.fn();
        render(Harness, { items: ITEMS, onselect });
        await open();
        await key("Enter", { isComposing: true });
        expect(onselect).not.toHaveBeenCalled();
        expect(state()).toBe("open");
    });

    it("Escape clears the text first, and closes the palette when there is none", async () => {
        const onclose = vi.fn();
        render(Harness, { items: ITEMS, onclose });
        await open();
        await type("trip");
        expect(labels()).toEqual(["New trip", "Archive trip"]);
        await key("Escape");
        expect(state()).toBe("open");
        expect(field().value).toBe("");
        expect(screen.getByTestId("query").textContent).toBe("");
        expect(labels()).toHaveLength(5);
        expect(onclose).not.toHaveBeenCalled();
        await key("Escape");
        await waitFor(() => expect(state()).toBe("closed"));
        expect(onclose).toHaveBeenCalledTimes(1);
        expect(onclose).toHaveBeenCalledWith({ reason: "escape" });
    });
});

describe("CommandPalette: the pointer", () => {
    it("a press runs the command and closes the palette", async () => {
        const onselect = vi.fn();
        render(Harness, { items: ITEMS, onselect });
        await open();
        await fireEvent.click(options()[1]);
        expect(onselect.mock.calls[0][0].item.id).toBe("new");
        await waitFor(() => expect(state()).toBe("closed"));
    });

    it("a press on a disabled command does nothing, and a disabled link goes nowhere", async () => {
        const onselect = vi.fn();
        const own = vi.fn();
        render(Harness, { items: [{ id: "x", label: "Billing", href: "#billing", disabled: true, onselect: own }], onselect });
        await open();
        const option = options()[0];
        expect(option.hasAttribute("href")).toBe(false);
        await fireEvent.click(option);
        expect(own).not.toHaveBeenCalled();
        expect(onselect).not.toHaveBeenCalled();
        expect(state()).toBe("open");
        expect(field().getAttribute("aria-activedescendant")).toBeNull();
    });

    it("the pointer over a command makes it the active one", async () => {
        render(Harness, { items: ITEMS });
        await open();
        await fireEvent.pointerMove(options()[4]);
        expect(activeLabel()).toBe("Settings");
        await fireEvent.pointerMove(options()[2]);
        expect(activeLabel()).toBe("Settings");
    });

    it("the close button closes it and says so", async () => {
        const onclose = vi.fn();
        render(Harness, { items: ITEMS, onclose });
        await open();
        await fireEvent.click(screen.getByRole("button", { name: "Close" }));
        await waitFor(() => expect(state()).toBe("closed"));
        expect(onclose).toHaveBeenCalledWith({ reason: "close-button" });
    });
});

describe("CommandPalette: the filter", () => {
    it("typing filters by label and keywords, and the top match is the active one", async () => {
        render(Harness, { items: ITEMS });
        await open();
        await key("ArrowDown");
        await key("ArrowDown");
        await type("create");
        expect(labels()).toEqual(["New trip"]);
        expect(activeLabel()).toBe("New trip");
        expect(screen.getByTestId("query").textContent).toBe("create");
        await type("overblick");
        expect(labels()).toEqual(["Go to Överblick"]);
        // A group with no match is not drawn.
        expect(screen.getAllByRole("group")).toHaveLength(1);
    });

    it("says how many commands are listed, politely", async () => {
        render(Harness, { items: ITEMS });
        await open();
        const live = document.querySelector("[data-command-palette-live]")!;
        expect(live.getAttribute("aria-live")).toBe("polite");
        expect(live.textContent?.trim()).toBe("5 commands");
        await type("create");
        expect(live.textContent?.trim()).toBe("1 command");
    });

    it("with no match it says so, in the list's place and in the live region, and the field is collapsed", async () => {
        render(Harness, { items: ITEMS });
        await open();
        await type("zzz");
        expect(options()).toHaveLength(0);
        expect(document.querySelector("[data-command-palette-status]")?.textContent?.trim()).toBe("No commands found");
        expect(document.querySelector("[data-command-palette-live]")?.textContent?.trim()).toBe("No commands found");
        expect(field().getAttribute("aria-expanded")).toBe("false");
        expect(field().getAttribute("aria-controls")).toBeNull();
        expect(field().getAttribute("aria-activedescendant")).toBeNull();
        expect(screen.queryByRole("listbox")).toBeNull();
    });

    it("takes a filter of its own, called with the command and the text as typed", async () => {
        const filter = vi.fn((item: CommandPaletteItem, query: string) => item.id.startsWith(query));
        render(Harness, { items: ITEMS, filter });
        await open();
        await type("s");
        expect(labels()).toEqual(["Sign out", "Settings"]);
        expect(filter).toHaveBeenCalledWith(ITEMS[0], "s");
    });

    it("a filter that keeps everything leaves the list to the app", async () => {
        render(Harness, { items: ITEMS, filter: () => true });
        await open();
        await type("zzz");
        expect(labels()).toHaveLength(5);
    });
});

describe("CommandPalette: commands that are loaded", () => {
    it("says it is loading in the list's place and in the live region, and not that nothing was found", async () => {
        const view = render(Harness, { items: [], loading: true });
        await open();
        expect(document.querySelector("[data-command-palette-status]")?.textContent?.trim()).toBe("Loading…");
        expect(document.querySelector("[data-command-palette-live]")?.textContent?.trim()).toBe("Loading…");
        expect(document.body.textContent).not.toContain("No commands found");

        await view.rerender({ items: ITEMS, loading: false });
        expect(labels()).toHaveLength(5);
        expect(document.querySelector("[data-command-palette-status]")).toBeNull();
        expect(document.querySelector("[data-command-palette-live]")?.textContent?.trim()).toBe("5 commands");
        expect(activeLabel()).toBe("Sign out");
    });

    it("keeps the commands it has while more are loading, and marks the list busy", async () => {
        render(Harness, { items: ITEMS, loading: true });
        await open();
        expect(labels()).toHaveLength(5);
        expect(screen.getByRole("listbox").getAttribute("aria-busy")).toBe("true");
        expect(document.querySelector("[data-command-palette-status]")?.textContent?.trim()).toBe("Loading…");
    });

    it("the active command stays the same one when the list changes around it", async () => {
        const view = render(Harness, { items: ITEMS });
        await open();
        await key("End");
        expect(activeLabel()).toBe("Settings");
        await view.rerender({ items: [{ id: "help", label: "Help" }, ...ITEMS] });
        expect(activeLabel()).toBe("Settings");
        await view.rerender({ items: ITEMS.slice(0, 3) });
        expect(activeLabel()).toBe("New trip");
    });
});

describe("CommandPalette: open and query", () => {
    it("opens from the app's state and tells it when it closes", async () => {
        render(Harness, { items: ITEMS });
        expect(state()).toBe("closed");
        await open();
        expect(state()).toBe("open");
        await key("Escape");
        await waitFor(() => expect(state()).toBe("closed"));
    });

    it("the text is cleared when the palette closes, so it opens empty", async () => {
        render(Harness, { items: ITEMS });
        await open();
        await type("trip");
        await fireEvent.click(options()[0]);
        await waitFor(() => expect(state()).toBe("closed"));
        expect(screen.getByTestId("query").textContent).toBe("");
        await open();
        expect(field().value).toBe("");
        expect(labels()).toHaveLength(5);
    });

    it("a text given as it opens is kept", async () => {
        render(Harness, { items: ITEMS, initialOpen: true, initialQuery: "sign" });
        await settle();
        expect(field().value).toBe("sign");
        expect(labels()).toEqual(["Sign out"]);
    });

    it("bind:open and bind:query given undefined become false and an empty text", () => {
        const props: Record<string, unknown> = { items: ITEMS };
        const written: Record<string, unknown> = {};
        for (const name of ["open", "query"]) {
            let value: unknown;
            Object.defineProperty(props, name, {
                enumerable: true,
                get: () => value,
                set: (next: unknown) => {
                    value = next;
                    written[name] = next;
                },
            });
        }
        expect(() => render(CommandPalette, { props })).not.toThrow();
        expect(written).toEqual({ open: false, query: "" });
    });
});

describe("CommandPalette: the shortcut", () => {
    const press = (target: Element | Window, init: KeyboardEventInit) => {
        const event = new KeyboardEvent("keydown", { bubbles: true, cancelable: true, ...init });
        target.dispatchEvent(event);
        return event;
    };

    it("has none unless it is given one", async () => {
        render(Harness, { items: ITEMS });
        press(document.body, { key: "k", ctrlKey: true });
        press(document.body, { key: "k", metaKey: true });
        await settle();
        expect(state()).toBe("closed");
    });

    it("opens the palette, and closes it again, saying so", async () => {
        const onclose = vi.fn();
        render(Harness, { items: ITEMS, shortcut: "mod+k", onclose });
        const first = press(document.body, { key: "k", ctrlKey: true });
        expect(first.defaultPrevented).toBe(true);
        await waitFor(() => expect(state()).toBe("open"));
        await settle();
        press(field(), { key: "k", ctrlKey: true });
        await waitFor(() => expect(state()).toBe("closed"));
        expect(onclose).toHaveBeenCalledWith({ reason: "shortcut" });
    });

    it("with a modifier it works from a text field too", async () => {
        render(Harness, { items: ITEMS, shortcut: "mod+k" });
        const pageField = screen.getByTestId("page-field");
        pageField.focus();
        press(pageField, { key: "k", ctrlKey: true });
        await waitFor(() => expect(state()).toBe("open"));
    });

    it("without a modifier it leaves a key typed in a text field alone", async () => {
        render(Harness, { items: ITEMS, shortcut: "/" });
        const pageField = screen.getByTestId("page-field");
        pageField.focus();
        const typed = press(pageField, { key: "/" });
        await settle();
        expect(typed.defaultPrevented).toBe(false);
        expect(state()).toBe("closed");

        const editable = document.createElement("div");
        editable.setAttribute("contenteditable", "true");
        document.body.append(editable);
        press(editable, { key: "/" });
        await settle();
        expect(state()).toBe("closed");

        press(document.body, { key: "/" });
        await waitFor(() => expect(state()).toBe("open"));
        await settle();
        // In its own field the key is text.
        const inField = press(field(), { key: "/" });
        await settle();
        expect(inField.defaultPrevented).toBe(false);
        expect(state()).toBe("open");
    });

    it("leaves a key that something else has handled, and a key held down", async () => {
        render(Harness, { items: ITEMS, shortcut: "mod+k" });
        const handled = (event: Event) => event.preventDefault();
        document.body.addEventListener("keydown", handled);
        press(document.body, { key: "k", ctrlKey: true });
        document.body.removeEventListener("keydown", handled);
        press(document.body, { key: "k", ctrlKey: true, repeat: true });
        await settle();
        expect(state()).toBe("closed");
    });

    it("is taken away when the prop is, and with the component", async () => {
        const view = render(Harness, { items: ITEMS, shortcut: "mod+k" });
        await view.rerender({ items: ITEMS, shortcut: undefined });
        press(document.body, { key: "k", ctrlKey: true });
        await settle();
        expect(state()).toBe("closed");

        await view.rerender({ items: ITEMS, shortcut: "mod+k" });
        const add = vi.spyOn(window, "addEventListener");
        const remove = vi.spyOn(window, "removeEventListener");
        view.unmount();
        expect(remove.mock.calls.filter(([name]) => name === "keydown").length).toBeGreaterThan(0);
        expect(add.mock.calls.filter(([name]) => name === "keydown")).toHaveLength(0);
        const after = press(document.body, { key: "k", ctrlKey: true });
        expect(after.defaultPrevented).toBe(false);
    });
});

describe("CommandPalette: on a phone", () => {
    it("is a sheet by default, with the same field and list", async () => {
        device(true);
        render(Harness, { items: ITEMS });
        await open();
        const dialog = screen.getByRole("dialog", { name: "Command palette" });
        expect(dialog.getAttribute("data-modal-presentation")).toBe("sheet");
        expect(document.activeElement).toBe(field());
        expect(labels()).toHaveLength(5);
        await type("create");
        await key("Enter");
        await waitFor(() => expect(state()).toBe("closed"));
    });

    it("is the dialog elsewhere, and where presentation says so", async () => {
        device(false);
        const first = render(Harness, { items: ITEMS });
        await open();
        expect(screen.getByRole("dialog").getAttribute("data-modal-presentation")).toBeNull();
        first.unmount();
        device(true);
        render(Harness, { items: ITEMS, presentation: "dialog" });
        await open();
        expect(screen.getByRole("dialog").getAttribute("data-modal-presentation")).toBeNull();
    });
});

describe("CommandPalette: the words", () => {
    const sv = {
        label: "Kommandon",
        searchLabel: "Sök kommando",
        placeholder: "Sök…",
        listLabel: "Alla kommandon",
        empty: "Inga kommandon",
        loading: "Hämtar…",
        results: (count: number) => `${count} st`,
    };

    it("takes every word from strings", async () => {
        render(Harness, { items: ITEMS, strings: sv });
        await open();
        expect(screen.getByRole("dialog", { name: "Kommandon" })).toBeTruthy();
        expect(field().getAttribute("aria-label")).toBe("Sök kommando");
        expect(field().getAttribute("placeholder")).toBe("Sök…");
        expect(screen.getByRole("listbox", { name: "Alla kommandon" })).toBeTruthy();
        expect(document.querySelector("[data-command-palette-live]")?.textContent?.trim()).toBe("5 st");
        await type("zzz");
        expect(document.querySelector("[data-command-palette-status]")?.textContent?.trim()).toBe("Inga kommandon");
    });

    it("takes them from the provider, and its close button says the common word", async () => {
        render(ProviderHarness, { kind: "CommandPalette", strings: { commandPalette: sv, common: { close: "Stäng" } } });
        await waitFor(() => expect(screen.queryByRole("dialog", { name: "Kommandon" })).not.toBeNull());
        expect(screen.getByRole("button", { name: "Stäng" })).toBeTruthy();
        expect(document.querySelector("[data-command-palette-live]")?.textContent?.trim()).toMatch(/ st$/);
    });
});

describe("CommandPalette: what the package exports with it", () => {
    it("the default filter is not exported: what it matches may grow in a minor", async () => {
        const root = await import("../src/components/index");
        const molecules = await import("../src/components/molecules/index");
        expect(Object.keys(root)).not.toContain("commandPaletteMatches");
        expect(Object.keys(molecules)).not.toContain("commandPaletteMatches");
        expect(Object.keys(root)).toContain("DEFAULT_COMMAND_PALETTE_STRINGS");
    });
});
