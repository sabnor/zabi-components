/**
 * Tells a field whether the FormField around it already labels it. Without
 * that, `hideLabel` cannot know if its label is said elsewhere or would be
 * lost. Svelte context: on a server it belongs to the request being rendered.
 */
import { getContext, setContext } from "svelte";

const KEY = Symbol("zabi-form-field");

/** For FormField: `id` returns the id its `<label for>` points at. */
export function provideFormFieldId(id: () => string): void {
    setContext(KEY, id);
}

/**
 * The id the nearest FormField labels, or `undefined` outside one. Call it
 * while the component initialises, and what it returns inside a `$derived`.
 */
export function formFieldId(): () => string | undefined {
    const id = getContext<(() => string) | undefined>(KEY);
    return () => id?.();
}
