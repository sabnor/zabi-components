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

/**
 * The `aria-label` of a field whose label may not be drawn. A name the app
 * gives wins. With `hideLabel` the label is the name, unless a FormField
 * (`labelled`, the id it labels) already names this field.
 */
export function hiddenFieldName(field: {
    label: string;
    hideLabel: boolean;
    id: string | undefined;
    labelled: string | undefined;
    rest: object;
}): string | undefined {
    const given = field.rest as { "aria-label"?: string | null; "aria-labelledby"?: string | null };
    if (given["aria-label"]) return given["aria-label"];
    if (!field.hideLabel || !field.label || given["aria-labelledby"]) return undefined;
    return field.id !== undefined && field.labelled === field.id ? undefined : field.label;
}
