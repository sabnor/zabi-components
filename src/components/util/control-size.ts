/**
 * The size of the controls that do not name one, set once for a whole app or
 * for a part of it.
 *
 * It reaches the controls that share one height scale (`sm`, `md` and `lg`
 * are 32, 40 and 48px) and so stand in line in a form or a toolbar. A
 * component whose `size` is a scale of its own (Chip, CodeField, Rating) or
 * is not about a control at all (Avatar, Modal, Text) does not read it.
 *
 * It is Svelte context, as the words of `ZabiStringsProvider` are: on a
 * server it belongs to the request being rendered, a provider inside another
 * wins for its own part of the page, and an overlay rendered in `<body>`
 * reads the provider it was written under. It is not an attribute in the page
 * for a style sheet to read, since a size also decides the size of an icon,
 * the room kept for one and what is measured.
 */
import { getContext, setContext } from "svelte";

import type { SizeVariant } from "../types/variants.js";

/** What the context holds: `current` is read when it is needed, so a change reaches every control. */
interface ControlSizeContext {
    readonly current: SizeVariant;
}

const KEY = Symbol("zabi-size");

/**
 * The size a control has when its own `size` is not given: the nearest
 * provider's, or `md`. Call it while the component initialises; call what it
 * returns inside a `$derived`.
 */
export function defaultControlSize(): () => SizeVariant {
    const context = getContext<ControlSizeContext | undefined>(KEY);
    return () => context?.current ?? "md";
}

/** For `ZabiSizeProvider`: makes `context` what everything below reads. */
export function provideControlSize(context: ControlSizeContext): void {
    setContext(KEY, context);
}

/** Whether every control has a look for it. Untyped code may pass `xl`, which only Button has. */
export function isControlSize(size: unknown): size is SizeVariant {
    return size === "sm" || size === "md" || size === "lg";
}
