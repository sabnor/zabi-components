/** Public types for `RadioGroup`. */

/** One choice of a RadioGroup. */
export type RadioGroupOption = {
    value: string;
    label: string;
    disabled?: boolean;
    description?: string;
    /** What a screen reader says for the description, in its place; it is not drawn. */
    descriptionSpoken?: string;
};

/** What `optionVisual` is told about its option. */
export type RadioGroupOptionState = { checked: boolean; disabled: boolean };
