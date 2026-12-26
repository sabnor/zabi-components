/**
 * How a control that opens a list, a menu or a sheet of its own says so, for
 * `createBackToClose` with `pickersFirst`. Apart from that file, so a page
 * with a Select and no such overlay does not load the history code. Internal.
 */

/** Hears that a picker has opened, and how to close it. Returns what to call once it is closed. */
type Listener = (shut: () => void) => (() => void) | undefined;

let listener: Listener | undefined;

export function listenForPickers(heard: Listener) {
    listener = heard;
}

/**
 * Call it in an effect while the picker is open, and return what it returns:
 * `$effect(() => (isOpen ? pickerOpened(() => (isOpen = false)) : undefined))`.
 * `shut` closes the picker because the user went back.
 */
export function pickerOpened(shut: () => void): (() => void) | undefined {
    return listener?.(shut);
}
