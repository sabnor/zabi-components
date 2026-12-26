/** What an app sets with an attribute on `<html>` or on a part of the page (THEMING.md, "Data attributes"). */
const SETTINGS = ["data-touch-targets", "data-required-marks"];

/**
 * For a node about to be moved out of its place in the page (to `<body>`):
 * when one of these settings is on a part of the page around it and not on
 * where it goes, writes the attribute on the node, so what is in it looks as
 * it does in the part it was opened from. Returns what takes them off again.
 * Call it before the move.
 */
export function carryPageSettings(node: HTMLElement, destination: HTMLElement): () => void {
    const written = SETTINGS.filter((name) => {
        const value = node.closest(`[${name}]`)?.getAttribute(name);
        if (value == null || node.hasAttribute(name) || destination.closest(`[${name}]`)) return false;
        node.setAttribute(name, value);
        return true;
    });
    return () => written.forEach((name) => node.removeAttribute(name));
}
