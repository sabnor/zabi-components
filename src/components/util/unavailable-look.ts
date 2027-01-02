/** How long `unavailableLook="delayed"` keeps the ordinary look of a Button or IconButton, in milliseconds. */
export const UNAVAILABLE_LOOK_DELAY = 1000;

/**
 * The fills whose pressed step is a plain `:active` rule in the stylesheet
 * and not a class: while held, the role that rule reads is the fill that
 * shows already, at rest or under a mouse. A link's label likewise: its
 * pressed colour is its hover colour, which a touch screen does not show.
 */
const STEADY: Record<string, string> = {
    "bg-action-primary":
        "[--color-action-primary-active:var(--color-action-primary)] hover:[--color-action-primary-active:var(--color-action-primary-hover)]",
    "bg-action-secondary":
        "[--color-action-secondary-active:var(--color-action-secondary)] hover:[--color-action-secondary-active:var(--color-action-secondary-hover)]",
    "bg-action-tonal":
        "[--color-action-tonal-active:var(--color-action-tonal)] hover:[--color-action-tonal-active:var(--color-action-tonal-hover)]",
    "bg-action-danger":
        "[--color-action-danger-active:var(--color-action-danger)] hover:[--color-action-danger-active:var(--color-action-danger-hover)]",
    "text-link": "[@media(hover:none)]:[--color-link-hover:var(--color-link)]",
};

/** The classes with nothing that shows a press: a button that refuses one should not sink or darken under it. Hover stays, since losing it is a change too. */
export function withoutPressed(classes: string): string {
    const kept = classes.split(/\s+/).filter((name) => !/(^|:)active:/.test(name));
    return [...kept, ...kept.flatMap((name) => STEADY[name] ?? [])].join(" ");
}
