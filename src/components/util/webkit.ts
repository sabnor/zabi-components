/**
 * Whether this is Safari, or another browser on its engine (every browser on
 * an iPhone): the only engine with this event. For the few places where it
 * does something with focus that cannot be asked about in another way. False
 * on the server.
 */
export function isWebKit(): boolean {
    return typeof window !== "undefined" && "GestureEvent" in window;
}

/**
 * Whether this is Firefox, or another browser on its engine: the only one that
 * says where the page is on the screen by this name. For the same few places.
 * False on the server.
 */
export function isGecko(): boolean {
    return typeof window !== "undefined" && "mozInnerScreenX" in window;
}
