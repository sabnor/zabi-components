/** Public types for `CheckboxGroup`. */

/** One box of a CheckboxGroup. */
export type CheckboxGroupOption = {
    /** What the box adds to `value` when ticked. Each option needs its own. */
    value: string;
    label: string;
    disabled?: boolean;
    description?: string;
    /** What a screen reader says for the description, in its place; it is not drawn. */
    descriptionSpoken?: string;
};

/** What `onchange` is called with. */
export type CheckboxGroupChangeDetail = { value: string[] };

/** The values more than one option has, each once, in the order they are first repeated. */
export function repeatedValues(options: readonly { value: string }[]): string[] {
    const seen = new Set<string>();
    const repeated = new Set<string>();
    for (const option of options) {
        if (seen.has(option.value)) repeated.add(option.value);
        seen.add(option.value);
    }
    return [...repeated];
}

/** The words CheckboxGroup says. Replace any of them to translate. */
export interface CheckboxGroupStrings {
    /**
     * Said under the options while `max` is reached and holds a box back:
     * why the boxes that are not ticked cannot be. It is given the limit.
     * Return an empty string to say nothing.
     */
    maxHint: (max: number) => string;
}

export const CHECKBOX_GROUP_STRINGS: CheckboxGroupStrings = {
    maxHint: (max) => `You can choose up to ${max}.`,
};
