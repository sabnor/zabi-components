/** `createBackToClose`: the browser's Back closes an overlay instead of leaving the page. */

import { onDestroy } from "svelte";
import { createSubscriber } from "svelte/reactivity";

import { reportUncaught } from "./before-close.js";
import { listenForPickers } from "./open-picker.js";

export interface BackToCloseOptions {
    /**
     * Makes a history entry with the app's router, for the address the page
     * already has. In SvelteKit: `() => pushState("", { ...page.state })`.
     * Return what the router returns: the entry is looked up once that is done.
     */
    push: () => void | Promise<void>;
    /**
     * Called when Back has closed the overlay, which its `onclose` does not
     * hear: to answer the promise a question was opened for, or to clear what
     * was typed.
     */
    onback?: () => void;
    /**
     * With the list of a Select, the sheet of a DateField or another picker
     * open inside the overlay, Back closes only the picker, and the next Back
     * the overlay. Without it one Back closes both.
     *
     * The first picker opened makes one more history entry, which stays until
     * the overlay closes: choosing something never steps back, so it cannot
     * stop a refresh or a `goto()` of yours. After a navigation out of the
     * open overlay it costs one more Back. Default `false`.
     */
    pickersFirst?: boolean;
}

export interface BackToClose {
    /**
     * Whether the overlay is open. Bind it: `bind:open={sheet.open}`. Setting
     * it to `true` makes the history entry, setting it to `false` takes the
     * entry off again, and Back sets it to `false`.
     */
    open: boolean;
    /**
     * Closes the overlay. The promise resolves once the step back is done, or
     * at once when the entry has to stay (the app has navigated from it). The
     * router drops whatever it is loading when a step back comes, so wait for
     * this before `invalidate()`, `goto()` or the `update()` of a form:
     *
     * ```ts
     * await save();
     * await sheet.close();
     * await invalidate("app:notes");
     * ```
     */
    close: () => Promise<void>;
}

/** One overlay, or an entry for the pickers inside one. */
interface Layer {
    readonly open: boolean;
    /** Tells its history entry from the others. Null until it has been made, and once it is gone. */
    key: string | null;
    /** The entry the page was on when its own was made: arriving there, the user has gone back past it. */
    from: string;
    /** The browser's own name for its entry, or "" where it gives none. */
    entry: string;
    push: BackToCloseOptions["push"];
    /** Closes it because the user went back. */
    shut: () => void;
    onback: BackToCloseOptions["onback"];
    pickersFirst: boolean;
    /**
     * On an entry for pickers: the overlay they are in. Such an entry is made
     * when a picker opens and stays when it closes, for the next one: a step
     * back at every choice would stop whatever the choice made the app load.
     */
    owner: Layer | null;
    /** Closes the picker that is open on this entry. Null while there is none. */
    picker: (() => void) | null;
}

/** The key of an overlay whose entry could not be made. No entry has it, so nothing goes back for it. */
const NONE = "";
/** If the browser never reports a step back, what waits for it goes on. */
const STEP_TIMEOUT = 1000;

/**
 * What the router wrote on the entry the page is on: SvelteKit numbers its
 * entries there. Only read. The entries are the router's.
 */
function entryKey(): string {
    try {
        return JSON.stringify(history.state) ?? NONE;
    } catch {
        return NONE;
    }
}

/** The browser's name for the entry the page is on. Older browsers have no Navigation API. */
function entryName(): string {
    return window.navigation?.currentEntry?.key ?? "";
}

/** Overlays that are open, or whose entry is still in the history; the lowest entry first. */
let layers: Layer[] = [];
let listening = false;
let steppedBack: (() => void) | null = null;
let working: Promise<void> | null = null;

/** Whether the page is on the entry of this one. */
function isOn(layer: Layer): boolean {
    if (layer.key === null || layer.key === NONE) return false;
    const name = entryName();
    return name ? layer.entry === name : layer.key === entryKey();
}

/** A picker has opened. One in an overlay with `pickersFirst` gets an entry, unless the page is on a free one. */
function heardPicker(shut: () => void): (() => void) | undefined {
    prune();
    const top = layers.findLast((layer) => layer.open);
    const owner = top?.owner ?? top;
    if (!top || !owner?.pickersFirst) return undefined;
    let own = top;
    if (!top.owner || top.picker || !isOn(top)) {
        own = {
            // Open as long as its overlay is, but not worth making once its picker is closed.
            get open() {
                return owner.open && (this.key !== null || this.picker !== null);
            },
            key: null,
            from: NONE,
            entry: "",
            push: owner.push,
            shut: () => {},
            onback: undefined,
            pickersFirst: false,
            owner,
            picker: null,
        };
        layers = [...layers, own];
    }
    own.picker = shut;
    void bring();
    return () => {
        if (own.picker === shut) own.picker = null;
    };
}

/** Drops the overlays that are closed and have no entry. */
function prune() {
    layers = layers.filter((layer) => layer.open || layer.key !== null);
}

/** The user went back or forward, or the step back asked for here has been made. */
function popped(event: PopStateEvent) {
    if (steppedBack) {
        steppedBack();
        return;
    }
    const name = entryName();
    let at: number;
    let gone: Layer[];
    if (name) {
        // Looked up each time: a full history drops its first entry, and the others move down.
        const names = window.navigation.entries().map((entry) => entry.key);
        at = layers.findIndex((layer) => layer.key !== null && layer.entry === name);
        gone = layers.filter((layer) => names.indexOf(layer.entry) > names.indexOf(name));
    } else {
        // Without a state it is a link to a place on this page, which the router has not marked yet.
        const key = event.state == null ? NONE : entryKey();
        if (key === NONE) return;
        at = layers.findIndex((layer) => layer.key === key);
        const past = layers.findIndex((layer) => layer.key !== null && layer.from === key);
        // An entry of the app's own, which may well be above the overlay's: nothing is known to be gone.
        if (at === -1 && past === -1) return;
        gone = layers.slice(past === -1 ? at + 1 : past);
    }

    const landed = at === -1 ? undefined : layers[at];
    const shut: Layer[] = [];
    let picker: (() => void) | null = null;
    /** Back came from an entry for pickers with none open: it was meant for the overlay. */
    let passed: Layer | null = null;
    // The top one first. One without a key has its entry still being made.
    for (const layer of gone.reverse()) {
        if (layer.key === null) continue;
        if (layer.owner) {
            const { owner } = layer;
            layer.key = null;
            // A picker in an overlay that goes too goes with it.
            if (owner.open && !gone.includes(owner)) {
                if (layer.picker) picker = layer.picker;
                else if (landed === owner) passed = owner;
                else if (landed?.owner === owner) {
                    if (landed.picker) picker = landed.picker;
                    else passed = owner;
                }
            }
            layer.picker = null;
            continue;
        }
        layer.key = null;
        if (!layer.open) continue;
        layer.shut();
        shut.push(layer);
    }
    // An overlay that closed under another one: its entry stays, and costs
    // one more Back. Going on from here by script could cut off a page the
    // router is loading for this same event.
    if (landed && !landed.open) landed.key = null;
    prune();
    picker?.();
    for (const layer of shut) tellBack(layer);
    // A step past more than one entry has closed something already.
    if (passed && !picker && shut.length === 0) {
        // Its own entry is still there. Taken off first: the step back would
        // stop what the app loads in `onback`.
        const overlay = passed;
        overlay.shut();
        void bring().then(() => tellBack(overlay));
    }
}

function tellBack(layer: Layer) {
    try {
        layer.onback?.();
    } catch (error) {
        reportUncaught(error);
    }
}

/** Goes back `count` entries, and resolves once the browser has. */
function stepBack(count: number): Promise<void> {
    return new Promise((resolve) => {
        const done = () => {
            clearTimeout(timer);
            steppedBack = null;
            resolve();
        };
        const timer = setTimeout(done, STEP_TIMEOUT);
        steppedBack = done;
        history.go(-count);
    });
}

/**
 * Brings the history in line with what is open. One thing at a time: an entry
 * is made, or a step back taken, only when the one before it is done.
 */
async function bringInLine(): Promise<void> {
    try {
        // Once the handler that called has run: with one overlay closed and
        // another opened in it, the second takes over the entry of the first.
        await null;
        for (;;) {
            prune();
            const next = layers.find((layer) => layer.key === null);
            // The closed ones at the top. One that is under an open overlay waits for it.
            const made = layers.filter((layer) => layer.key !== null);
            const closed = made.slice(made.findLastIndex((layer) => layer.open) + 1);

            if (closed.length > 0) {
                const top = closed[closed.length - 1];
                if (top.key === NONE || top.key !== entryKey()) {
                    // The page is on another entry (the app has navigated), and
                    // a step back from there would leave it. The entry stays.
                    for (const layer of closed) layer.key = null;
                    continue;
                }
                // Those whose entries follow one another. An entry of the
                // app's in between is not taken back with them.
                let first = closed.length - 1;
                while (first > 0 && closed[first].from === closed[first - 1].key) first -= 1;
                const gone = closed.slice(first);
                if (next && gone.length === 1) {
                    next.key = top.key;
                    next.from = top.from;
                    next.entry = top.entry;
                    top.key = null;
                } else {
                    if (next) gone.shift();
                    for (const layer of gone) layer.key = null;
                    await stepBack(gone.length);
                }
                continue;
            }

            if (!next) return;
            const before = entryKey();
            let after = before;
            try {
                await next.push();
                after = entryKey();
            } catch (error) {
                reportUncaught(error);
            }
            next.from = before;
            next.entry = entryName();
            next.key = after === before ? NONE : after;
            // No entry for the pickers: forgotten, so the overlay's own is still found and taken off.
            if (next.owner && next.key === NONE) next.key = next.picker = null;
        }
    } finally {
        working = null;
    }
}

function bring(): Promise<void> {
    working ??= bringInLine();
    return working;
}

/**
 * Lets the browser's Back, which on a phone is the usual way out, close an
 * overlay. While it is open there is one more entry in the history; Back
 * takes that one, and any other way to close the overlay takes it off.
 *
 * ```svelte
 * <script lang="ts">
 *     import { pushState } from "$app/navigation";
 *     import { page } from "$app/state";
 *     import { BottomSheet, Button, createBackToClose } from "zabi-components";
 *
 *     const sheet = createBackToClose({ push: () => pushState("", { ...page.state }) });
 * </script>
 *
 * <Button onclick={() => (sheet.open = true)}>Filters</Button>
 * <BottomSheet bind:open={sheet.open} title="Filters">…</BottomSheet>
 * ```
 *
 * The entry is made by the app's router, handed in as `push`: one made behind
 * its back leaves the router on the wrong page after Back. Call it while the
 * component starts, once for each overlay. It works for every overlay with an
 * `open` prop, and for one opened over another.
 *
 * A close is a step back in the history, and the router drops whatever it is
 * loading when one comes: after a save, wait for `close()` and then read the
 * data again, or the page keeps the old data without a word.
 *
 * ```ts
 * await save();
 * await sheet.close();
 * await invalidate("app:notes");
 * ```
 *
 * It steps back only when it finds the page on an entry of its own. After a
 * navigation the entry is left in the history instead, and costs one more
 * Back. Back cannot be refused: `onbeforeclose` is not asked and `onclose` is
 * not called; `onback` is. With a picker open inside, Back closes the overlay
 * and the picker; with `pickersFirst: true` only the picker. The guide on
 * overlays has the rest.
 */
export function createBackToClose({ push, onback, pickersFirst = false }: BackToCloseOptions): BackToClose {
    let changed: (() => void) | undefined;
    const subscribe = createSubscriber((update) => {
        changed = update;
        return () => (changed = undefined);
    });
    let isOpen = false;
    const layer: Layer = {
        get open() {
            return isOpen;
        },
        key: null,
        from: NONE,
        entry: "",
        push,
        onback,
        shut: () => show(false),
        pickersFirst,
        owner: null,
        picker: null,
    };

    function show(open: boolean) {
        isOpen = open;
        changed?.();
    }

    function set(open: boolean) {
        if (open === layer.open) return;
        show(open);
        if (typeof window === "undefined") return;
        if (!listening) {
            // After the router's own listener, which is there from the start.
            window.addEventListener("popstate", popped);
            listening = true;
        }
        if (pickersFirst) listenForPickers(heardPicker);
        if (open && layer.key === null) layers = [...layers.filter((other) => other !== layer), layer];
        void bring();
    }

    // Gone with the page or the block it was in, and nobody to close it.
    onDestroy(() => set(false));

    return {
        get open() {
            subscribe();
            return layer.open;
        },
        set open(open) {
            set(!!open);
        },
        close() {
            set(false);
            return bring();
        },
    };
}
