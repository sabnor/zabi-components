/**
 * Whether this is Safari, or another browser on its engine (every browser on
 * an iPhone): the only engine with this event. For the few places where it
 * does something with focus that cannot be asked about in another way. False
 * on the server.
 */
export function isWebKit(): boolean {
    return typeof window !== "undefined" && "GestureEvent" in window;
}
