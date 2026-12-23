/**
 * What a `CommandPalette` is given and what it says by itself, and the pure
 * helpers it is built from. An app in another language passes its own words
 * through `strings`, or sets them once for the whole app with
 * `<ZabiStringsProvider strings={{ commandPalette: … }}>`.
 */

import type { Component } from "svelte";

import type { ModalCloseReason } from "./modal.js";

/** An icon component, as `@lucide/svelte` icons are. */
export type CommandPaletteIcon = Component<{ size?: number; class?: string }>;

/** What `onselect` is called with: the command the user ran. */
export interface CommandPaletteSelectDetail<T extends CommandPaletteItem = CommandPaletteItem> {
    item: T;
}

/** One command in the list. Add your own fields; `onselect` gets the object you gave. */
export interface CommandPaletteItem {
    /** What identifies the command. Each needs its own. */
    id: string;
    /** The text of the command, and what the default filter searches. */
    label: string;
    /** The heading the command is listed under. Commands without one come first, under no heading. */
    group?: string;
    /** Other words the default filter finds the command by. They are not shown. */
    keywords?: string[];
    /** A short text at the end of the row: a keyboard shortcut, or where the command leads. */
    hint?: string;
    /** Drawn before the label, at 16px. Decorative: the label names the command. */
    icon?: CommandPaletteIcon;
    /** Makes the command a link to this address. */
    href?: string;
    /** Shown, but cannot be run; the arrow keys pass it. */
    disabled?: boolean;
    /** Called when the user runs this command, before the palette's own `onselect`. */
    onselect?: (detail: CommandPaletteSelectDetail) => void;
}

/**
 * What the user did to close the palette. Modal's reasons, and `shortcut`:
 * the palette's own shortcut pressed while it was open. Running a command is
 * not one: that is `onselect`.
 */
export type CommandPaletteCloseReason = ModalCloseReason | "shortcut";

/** Every word a `CommandPalette` says by itself, shown or only read out. */
export interface CommandPaletteStrings {
    /** The name of the dialog. */
    label: string;
    /** The name of the search field. */
    searchLabel: string;
    /** The placeholder of the search field. */
    placeholder: string;
    /** The name of the list. */
    listLabel: string;
    /** In the list's place and read out when no command matches the text. */
    empty: string;
    /** Under the list and read out while `loading` is set. */
    loading: string;
    /** Read out when the list changes: "3 commands". */
    results: (count: number) => string;
}

export const DEFAULT_COMMAND_PALETTE_STRINGS: CommandPaletteStrings = {
    label: "Command palette",
    searchLabel: "Search commands",
    placeholder: "Search commands…",
    listLabel: "Commands",
    empty: "No commands found",
    loading: "Loading…",
    results: (count) => (count === 1 ? "1 command" : `${count} commands`),
};

/** Lower case, with the accents taken off: "Överblick" and "overblick" are the same text. */
function fold(text: string): string {
    return text
        .normalize("NFD")
        .replace(/[\u0300-\u036f]/g, "")
        .toLowerCase();
}

/**
 * The default `filter` of CommandPalette: whether the text, without the
 * spaces around it, is a part of the command's label or of one of its
 * keywords. Case and accents are ignored. An empty text matches every command.
 *
 * Not exported from the package: what it matches may grow in a minor (words
 * in any order, say), and an app that needs matching to stay as it is passes
 * a `filter` of its own.
 */
export function commandPaletteMatches(item: Pick<CommandPaletteItem, "label" | "keywords">, query: string): boolean {
    const wanted = fold(query.trim());
    if (wanted === "") return true;
    if (fold(item.label).includes(wanted)) return true;
    return (item.keywords ?? []).some((keyword) => fold(keyword).includes(wanted));
}

/** The commands under one heading; `group` is undefined for the ones that have none. */
export interface CommandPaletteSection<T extends CommandPaletteItem = CommandPaletteItem> {
    group: string | undefined;
    items: T[];
}

/**
 * The list as it is drawn: the commands without a group first, then each
 * group where it is first named. The order inside a section is the order given.
 */
export function groupCommands<T extends CommandPaletteItem>(items: readonly T[]): CommandPaletteSection<T>[] {
    const loose: T[] = [];
    const groups = new Map<string, T[]>();
    for (const item of items) {
        if (!item.group) loose.push(item);
        else if (groups.has(item.group)) groups.get(item.group)!.push(item);
        else groups.set(item.group, [item]);
    }
    const sections: CommandPaletteSection<T>[] = [];
    if (loose.length > 0) sections.push({ group: undefined, items: loose });
    for (const [group, members] of groups) sections.push({ group, items: members });
    return sections;
}

interface ParsedShortcut {
    key: string;
    ctrl: boolean;
    meta: boolean;
    alt: boolean;
    shift: boolean;
    mod: boolean;
}

/** `"mod+k"` → its key and modifiers; null for one that cannot be read. */
function parseShortcut(shortcut: string): ParsedShortcut | null {
    // "ctrl++" is Control and the plus key.
    const parts = shortcut.toLowerCase().replace(/\+\+$/, "+plus").split("+");
    const last = parts.pop()?.trim() ?? "";
    const key = last === "plus" ? "+" : last === "space" ? " " : last;
    if (key === "") return null;
    const parsed: ParsedShortcut = { key, ctrl: false, meta: false, alt: false, shift: false, mod: false };
    for (const part of parts) {
        const name = part.trim();
        if (name === "mod") parsed.mod = true;
        else if (name === "ctrl" || name === "control") parsed.ctrl = true;
        else if (name === "meta" || name === "cmd" || name === "command") parsed.meta = true;
        else if (name === "alt" || name === "option") parsed.alt = true;
        else if (name === "shift") parsed.shift = true;
        else return null;
    }
    return parsed;
}

/** Whether `shortcut` has Control, Command or Alt in it: only then is it taken from a text field. */
export function shortcutHasModifier(shortcut: string): boolean {
    const parsed = parseShortcut(shortcut);
    return !!parsed && (parsed.mod || parsed.ctrl || parsed.meta || parsed.alt);
}

/**
 * Whether a keydown is the shortcut. A shortcut is modifiers and one key,
 * joined with `+`: `mod+k`, `ctrl+shift+p`, `/`. `mod` is Command on an Apple
 * device (`apple`) and Control elsewhere; `ctrl`, `meta`, `alt` and `shift`
 * are those keys. The key is `KeyboardEvent.key`, whatever its case. Control,
 * Command and Alt have to be exactly the ones named. Shift has to be down
 * when it is named; when it is not, it has to be up for a letter or a digit,
 * and is not looked at for any other key, which some keyboards only reach
 * with Shift (`?`, and `/` on many).
 */
export function shortcutMatches(event: KeyboardEvent, shortcut: string, apple: boolean): boolean {
    const parsed = parseShortcut(shortcut);
    if (!parsed) return false;
    if ((event.key ?? "").toLowerCase() !== parsed.key) return false;
    const ctrl = parsed.ctrl || (parsed.mod && !apple);
    const meta = parsed.meta || (parsed.mod && apple);
    if (event.ctrlKey !== ctrl || event.metaKey !== meta || event.altKey !== parsed.alt) return false;
    if (parsed.shift) return event.shiftKey;
    return /^[a-z0-9]$/.test(parsed.key) ? !event.shiftKey : true;
}

/** Whether this is an Apple device, where `mod` is the Command key. False on the server. */
export function isApplePlatform(): boolean {
    if (typeof navigator === "undefined") return false;
    return /mac|iphone|ipad|ipod/i.test(navigator.platform || navigator.userAgent || "");
}

/** Whether a key typed on `target` is text: a field, a text area, a select or editable content. */
export function isTextEntry(target: EventTarget | null): boolean {
    if (typeof Element === "undefined" || !(target instanceof Element)) return false;
    const element = target.closest("input, textarea, select, [contenteditable]");
    if (!element) return false;
    if (element.matches("[contenteditable]")) return element.getAttribute("contenteditable") !== "false";
    if (element instanceof HTMLInputElement) {
        return !["button", "checkbox", "color", "file", "image", "radio", "range", "reset", "submit"].includes(element.type);
    }
    return true;
}
