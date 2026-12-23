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
    /**
     * A short text at the end of the row: where the command leads, or the
     * keys that run it elsewhere in the app. Plain text, and not searched.
     * It has at most two fifths of the row and wraps; the label has the rest.
     */
    hint?: string;
    /** Drawn before the label, at 16px. Decorative: the label names the command. */
    icon?: CommandPaletteIcon;
    /**
     * Makes the command a link to this address. Running it follows the
     * link, and also calls `onselect` and closes the palette.
     */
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
    /**
     * In the list's place and read out when no command matches the text. A
     * plain text, not a function of what was typed: so are the texts of
     * MultiSelect (`noResults`) and Combobox (`empty`) for a search that
     * finds nothing.
     */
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
    loading: "Loading commands…",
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

/**
 * How long the list has to be still before the live region says what it
 * holds. A screen reader that is told after every key reads out counts the
 * user has already typed past, and "Loading" and a count in turn while an
 * app loads commands for each key.
 */
export const COMMAND_PALETTE_ANNOUNCE_DELAY = 500;

/** The `id`s more than one command has, each once, in the order they are first repeated. */
export function repeatedCommandIds(items: readonly Pick<CommandPaletteItem, "id">[]): string[] {
    const seen = new Set<string>();
    const repeated = new Set<string>();
    for (const item of items) {
        if (seen.has(item.id)) repeated.add(item.id);
        else seen.add(item.id);
    }
    return [...repeated];
}

interface ParsedShortcut {
    key: string;
    ctrl: boolean;
    meta: boolean;
    alt: boolean;
    shift: boolean;
    mod: boolean;
}

/** The names a shortcut may have before its key. Public: they are what the `shortcut` prop takes. */
const SHORTCUT_MODIFIERS = ["mod", "ctrl", "meta", "alt", "shift"] as const;

/**
 * `"mod+k"` → its key and modifiers; null for one that cannot be read: no
 * key, or a name before the key that is not one of `mod`, `ctrl`, `meta`,
 * `alt` and `shift`. The key is what `KeyboardEvent.key` says, in any case,
 * or `space` for the space bar. A `+` that stands alone or last is the plus
 * key: `+`, `ctrl++`.
 */
export function parseShortcut(shortcut: string): ParsedShortcut | null {
    const text = shortcut.trim().toLowerCase();
    const plusKey = text === "+" || text.endsWith("++");
    const parts = (plusKey ? text.slice(0, -1) : text).split("+").map((part) => part.trim());
    const last = parts.pop() ?? "";
    // "ctrl++" leaves an empty part after "ctrl+", which is the place of the key.
    const key = plusKey ? "+" : last === "space" ? " " : last;
    if (key === "" || (plusKey && last !== "")) return null;
    const parsed: ParsedShortcut = { key, ctrl: false, meta: false, alt: false, shift: false, mod: false };
    for (const name of parts) {
        if (!(SHORTCUT_MODIFIERS as readonly string[]).includes(name)) return null;
        parsed[name as (typeof SHORTCUT_MODIFIERS)[number]] = true;
    }
    return parsed;
}

/** Whether `shortcut` has Control, Command or Alt in it: only then is it taken from a text field. */
export function shortcutHasModifier(shortcut: string): boolean {
    const parsed = parseShortcut(shortcut);
    return !!parsed && (parsed.mod || parsed.ctrl || parsed.meta || parsed.alt);
}

const isLatinLetterOrDigit = (key: string) => /^[a-z0-9]$/.test(key);

/**
 * Whether the key of a keydown is `wanted`. It is when `KeyboardEvent.key`
 * says so. For a letter or a digit there is a second way: the key typed
 * something that is not a Latin letter or digit at all (a Cyrillic or Greek
 * layout, a letter with Option held on macOS, the digit row of AZERTY), and
 * it sits where `wanted` is on a US keyboard (`KeyboardEvent.code`). A key
 * that types another Latin letter is that letter: Control T on Dvorak, whose
 * T is in K's place, is not `mod+k`.
 */
function keyMatches(event: KeyboardEvent, wanted: string): boolean {
    const typed = (event.key ?? "").toLowerCase();
    if (typed === wanted) return true;
    if (!isLatinLetterOrDigit(wanted) || isLatinLetterOrDigit(typed)) return false;
    return event.code === (/[a-z]/.test(wanted) ? `Key${wanted.toUpperCase()}` : `Digit${wanted}`);
}

/**
 * Whether a keydown is the shortcut. A shortcut is modifiers and one key,
 * joined with `+`: `mod+k`, `ctrl+shift+p`, `/`. `mod` is Command on an Apple
 * device (`apple`) and Control elsewhere; `ctrl`, `meta`, `alt` and `shift`
 * are those keys. The key is `KeyboardEvent.key`, whatever its case, and for
 * a letter or a digit also the key in its place on a layout that types
 * something else there (see `keyMatches`). Control, Command and Alt have to
 * be exactly the ones named. Shift has to be down when it is named; when it
 * is not, it has to be up for a letter or a digit, and is not looked at for
 * any other key, which some keyboards only reach with Shift (`?`, and `/` on
 * many).
 */
export function shortcutMatches(event: KeyboardEvent, shortcut: string, apple: boolean): boolean {
    const parsed = parseShortcut(shortcut);
    if (!parsed) return false;
    if (!keyMatches(event, parsed.key)) return false;
    const ctrl = parsed.ctrl || (parsed.mod && !apple);
    const meta = parsed.meta || (parsed.mod && apple);
    if (event.ctrlKey !== ctrl || event.metaKey !== meta || event.altKey !== parsed.alt) return false;
    if (parsed.shift) return event.shiftKey;
    return isLatinLetterOrDigit(parsed.key) ? !event.shiftKey : true;
}

/**
 * Whether a keydown belongs to an input method that is composing a text:
 * `isComposing`, and key code 229, which is what Chromium and Safari send for
 * the Enter or Escape that ends a composition, after `isComposing` is false
 * again.
 */
export function isComposingKey(event: KeyboardEvent): boolean {
    return event.isComposing || event.keyCode === 229;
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
