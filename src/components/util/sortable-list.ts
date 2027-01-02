/** Types and pure helpers for `SortableList`. Kept out of the component so they can be tested without a DOM. */

import type { Snippet } from "svelte";
import type { SizeVariant } from "../types/variants.js";

/** Payload of `onreorder`: which item moved, and between which zero-based indexes. */
export interface SortableListReorderDetail<T> {
    item: T;
    from: number;
    to: number;
    /** The list in its new order (the same array `bind:items` receives). */
    items: T[];
}

/** What a live-region message is built from. `position` is one-based. */
export interface SortableListAnnouncement {
    label: string;
    position: number;
    total: number;
}

/** Second argument of the `item` snippet. */
export interface SortableListRow {
    /** Zero-based index in the current order. */
    index: number;
    /** True while this row is being dragged with a pointer. */
    dragging: boolean;
    /** True when the list or this item is disabled. */
    disabled: boolean;
    /** True while this row's move waits for the promise `onreorder` returned. */
    busy: boolean;
    /**
     * True on every row while any move waits for its answer or the list is
     * `unavailable`, when `moveTo` does nothing. Give it to a button of your own as `unavailable`, which
     * keeps focus where `disabled` drops it.
     */
    held: boolean;
    /**
     * Moves this item to a zero-based index, for a button of your own such as
     * "Move to first". The same as any other move: animated, announced, with
     * focus kept in the row and `onreorder` called. An index outside the list
     * is clamped. Does nothing when the item is already there, when `disabled`
     * is true, or while the row is `held`.
     */
    moveTo: (index: number) => void;
    /** The drag handle. Render it yourself when `controls="manual"`. */
    handle: Snippet;
    /** The move up / move down buttons. Render them yourself when `controls="manual"`. */
    moveButtons: Snippet;
}

/** Every built-in string. Pass a partial object to `strings` to translate. */
export interface SortableListStrings {
    /** Accessible name of the drag handle. */
    handleLabel: (label: string) => string;
    /** How to use the handle; referenced by every handle through `aria-describedby`. */
    handleDescription: string;
    moveUp: (label: string) => string;
    moveDown: (label: string) => string;
    /** Announced after every move, once `onreorder` has accepted it. */
    moved: (detail: SortableListAnnouncement) => string;
    /** Announced when `onreorder` refuses a move. `position` is where the item is after that. */
    refused: (detail: SortableListAnnouncement) => string;
    /** Announced when Escape (or a cancelled pointer) abandons a drag. */
    cancelled: (detail: SortableListAnnouncement) => string;
    /** Announced when Arrow Up or Home is pressed on the first item. */
    atStart: (detail: SortableListAnnouncement) => string;
    /** Announced when Arrow Down or End is pressed on the last item. */
    atEnd: (detail: SortableListAnnouncement) => string;
}

export const SORTABLE_LIST_STRINGS: SortableListStrings = {
    handleLabel: (label) => `Reorder ${label}`,
    // Kept short: a screen reader reads it after the name each time the
    // handle takes focus, and a move down can hand focus back to the handle.
    handleDescription:
        "Arrow keys move this item. Home and End move it to the start or the end.",
    moveUp: (label) => `Move ${label} up`,
    moveDown: (label) => `Move ${label} down`,
    moved: ({ label, position, total }) =>
        `${label}, moved to position ${position} of ${total}`,
    refused: ({ label, position, total }) =>
        `${label}, move not saved, now at position ${position} of ${total}`,
    cancelled: ({ label, position, total }) =>
        `${label}, move cancelled, still at position ${position} of ${total}`,
    atStart: ({ label }) => `${label}, already first`,
    atEnd: ({ label }) => `${label}, already last`,
};

/** The classes of one size of the handle and the move buttons. */
export interface SortableControlSize {
    box: string;
    /** Puts the 32px first line of a row's content on the centre of its controls. */
    content: string;
    icon: number;
}

/**
 * The shared control scale: 32 / 40 / 48px, and 44px on a coarse pointer
 * where it is less. `scripts/check-control-geometry.js` reads it here.
 */
export function sortableControlSize(size: SizeVariant): SortableControlSize {
    if (size === "sm") return { box: "size-8 pointer-coarse:min-h-11 pointer-coarse:min-w-11", content: "pointer-coarse:mt-1.5", icon: 16 };
    if (size === "lg") return { box: "size-12", content: "mt-2", icon: 20 };
    return { box: "size-10 pointer-coarse:min-h-11 pointer-coarse:min-w-11", content: "mt-1 pointer-coarse:mt-1.5", icon: 16 };
}

/** A copy of `items` with the entry at `from` moved to `to`. Out-of-range indexes are clamped. */
export function moveItem<T>(items: readonly T[], from: number, to: number): T[] {
    const next = [...items];
    if (from < 0 || from >= next.length) return next;
    const target = Math.max(0, Math.min(next.length - 1, to));
    const [moved] = next.splice(from, 1);
    next.splice(target, 0, moved);
    return next;
}

/** Top edge and height of a row, measured once when a drag starts. */
export interface SortableSlot {
    top: number;
    height: number;
}

/**
 * Index the dragged row would land on, given how far it has travelled.
 *
 * A row below counts as passed once the dragged row's bottom edge crosses its
 * centre, and a row above once the top edge does. Both are read from the
 * positions measured at drag start, so the answer depends on the pointer
 * alone: rows sliding out of the way cannot feed back into it and make the
 * target flicker, which is what happens when the live positions are compared.
 */
export function dropIndex(
    slots: readonly SortableSlot[],
    from: number,
    offset: number,
): number {
    const dragged = slots[from];
    if (!dragged) return from;
    const top = dragged.top + offset;
    const bottom = top + dragged.height;
    let to = from;
    for (let i = from + 1; i < slots.length; i += 1) {
        if (bottom > slots[i].top + slots[i].height / 2) to = i;
        else break;
    }
    for (let i = from - 1; i >= 0; i -= 1) {
        if (top < slots[i].top + slots[i].height / 2) to = i;
        else break;
    }
    return to;
}

/**
 * Takes one refused move back in a list that may have changed since. `previous`
 * and `moved` are the keys before and after the move, `current` those of the
 * list now. Gives the keys in their new order, with the item after the
 * neighbour it had, and what was added or removed meanwhile left as it is.
 * `undefined` when there is nothing to take back: the item is gone, or the
 * rest is no longer in the order the move gave it, which the app then set.
 */
export function undoMove<K>(current: readonly K[], previous: readonly K[], moved: readonly K[], key: K): K[] | undefined {
    const now = new Set(current);
    const then = new Set(moved);
    const kept = current.filter((entry) => then.has(entry));
    const expected = moved.filter((entry) => now.has(entry));
    if (!now.has(key) || kept.length !== expected.length || kept.some((entry, index) => entry !== expected[index])) return undefined;
    const rest = current.filter((entry) => entry !== key);
    const place = previous.indexOf(key);
    const before = previous.slice(0, place).filter((entry) => now.has(entry)).at(-1);
    const after = previous.slice(place + 1).find((entry) => now.has(entry));
    const index = before !== undefined ? rest.indexOf(before) + 1 : after !== undefined ? rest.indexOf(after) : 0;
    rest.splice(index, 0, key);
    return rest;
}
