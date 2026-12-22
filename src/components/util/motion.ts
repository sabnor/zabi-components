/**
 * Whether the person asked for less motion, for code that moves something
 * from script (an animation, a scroll, a drag settling). CSS transitions do
 * not need this: the duration tokens are zero under the same media query.
 */

const REDUCED = "(prefers-reduced-motion: reduce)";

/**
 * True only where the person has asked for less motion. Where that cannot be
 * asked (the server, jsdom, an engine without `matchMedia`) it is false, so
 * the motion runs as written.
 */
export function asksForReducedMotion(): boolean {
    return (
        typeof window !== "undefined" &&
        typeof window.matchMedia === "function" &&
        window.matchMedia(REDUCED).matches
    );
}

/**
 * True where the person has asked for less motion, or where that cannot be
 * asked. For motion that must not start unless it is known to be wanted.
 */
export function prefersReducedMotion(): boolean {
    return (
        typeof window === "undefined" ||
        typeof window.matchMedia !== "function" ||
        window.matchMedia(REDUCED).matches
    );
}
