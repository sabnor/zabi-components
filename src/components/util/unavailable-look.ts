/** How long `unavailableLook="delayed"` keeps the ordinary look of a Button or IconButton, in milliseconds. */
export const UNAVAILABLE_LOOK_DELAY = 1000;

/** The classes without those of a press: a button that refuses one should not sink under it. Hover stays, since losing it is a change too. */
export function withoutPressed(classes: string): string {
    return classes
        .split(/\s+/)
        .filter((name) => !/(^|:)active:/.test(name))
        .join(" ");
}
