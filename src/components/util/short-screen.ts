import { isDevBuild } from "./app-shell.js";

/**
 * Whether the screen is short, and not only what an on-screen keyboard has
 * left of it.
 *
 * A keyboard either covers the page, and the viewport stays as tall as it was,
 * or shrinks it (Chrome on Android with `interactive-widget=resizes-content`,
 * and some web views). In the second case no property says why the viewport is
 * short, so these are used:
 *
 * - The device's own height does not change with a keyboard. When that is
 *   short, so is the screen.
 * - A keyboard is up for a text field that has focus. With none, a short
 *   viewport is a short screen: a small window, a split screen, a high zoom.
 * - While a text field has focus, what was found before it did still holds, for
 *   as long as the viewport keeps its width. Otherwise it cannot be told, and
 *   the answer is no.
 */

/** The lengths already warned about, so each is reported once per page load. */
const reported = new Set<string>();

/** A media query with a length the browser cannot read never matches, and says nothing about it. */
function checkLength(maxHeight: string): void {
    if (!isDevBuild() || typeof CSS === "undefined" || typeof CSS.supports !== "function") return;
    // `outline-offset` takes a length and no number, percentage or keyword of its own. A custom property has no value in a media query.
    if (CSS.supports("outline-offset", maxHeight) && !/var\(/i.test(maxHeight)) return;
    if (reported.has(maxHeight)) return;
    reported.add(maxHeight);
    console.warn(
        `[zabi-components] StickyActionBar: \`shortScreen.maxHeight\` takes a CSS length such as "30rem" or "480px", and was given "${maxHeight}": the bar never lets go.`,
    );
}

/** How long (ms) a keyboard may take to go after its field has lost focus. */
const KEYBOARD_LEAVES = 600;

/** Inputs that open no keyboard. The ones that open a picker of the system are not here. */
const NO_KEYBOARD = ["button", "checkbox", "color", "file", "hidden", "image", "radio", "range", "reset", "submit"];

/** Whether focus is where typing can open a keyboard. A frame can hold a field nobody can see from here. */
export function typingPossible(): boolean {
    let node = document.activeElement;
    while (node?.shadowRoot?.activeElement) node = node.shadowRoot.activeElement;
    if (!node) return false;
    if (node instanceof HTMLInputElement) return !NO_KEYBOARD.includes(node.type);
    return node.matches("textarea, iframe") || (node as HTMLElement).isContentEditable === true;
}

/**
 * Calls `onChange` with the answer now, and again whenever it changes. Call it
 * in the browser; the returned function stops it. `maxHeight` is a CSS length:
 * a screen that tall or shorter is short. One the browser cannot read never
 * matches.
 */
export function watchShortScreen(maxHeight: string, onChange: (short: boolean) => void): () => void {
    if (typeof window === "undefined" || typeof window.matchMedia !== "function") return () => {};
    checkLength(maxHeight);
    const viewport = window.matchMedia(`(max-height: ${maxHeight})`);
    const device = window.matchMedia(`(max-device-height: ${maxHeight})`);
    let short: boolean | undefined;
    // Not `innerWidth`, which a pinch zoom changes in some browsers.
    let width = document.documentElement.clientWidth;
    /** A field had focus a moment ago, so its keyboard can still be there. */
    let leaving: ReturnType<typeof setTimeout> | undefined;

    const read = () => {
        const sameWidth = document.documentElement.clientWidth === width;
        width = document.documentElement.clientWidth;
        let next = viewport.matches;
        if (next && !device.matches && (leaving !== undefined || typingPossible())) next = short === true && sameWidth;
        if (next === short) return;
        short = next;
        onChange(next);
    };
    const onFocusOut = () => {
        // Focus has not arrived anywhere yet: ask when the keyboard has had time to go.
        clearTimeout(leaving);
        leaving = setTimeout(() => {
            leaving = undefined;
            read();
        }, KEYBOARD_LEAVES);
    };

    read();
    viewport.addEventListener("change", read);
    window.addEventListener("resize", read);
    document.addEventListener("focusout", onFocusOut);
    return () => {
        clearTimeout(leaving);
        viewport.removeEventListener("change", read);
        window.removeEventListener("resize", read);
        document.removeEventListener("focusout", onFocusOut);
    };
}
