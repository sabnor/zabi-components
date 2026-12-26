/** Public types for `RadioGroup`. */

/** One choice of a RadioGroup. */
export type RadioGroupOption = {
    value: string;
    label: string;
    /** Cannot be chosen and is skipped by the keyboard; if it is the chosen one, it is not submitted. */
    disabled?: boolean;
    /**
     * Cannot be chosen now, and says why: the arrow keys stop on it without
     * choosing it, as `aria-disabled`, and a press or Space does nothing.
     * Give the reason in `description`, which is not dimmed. If it is the
     * chosen one, it stays chosen and is submitted. Use `disabled` for an
     * option nobody has to find; it wins over this.
     */
    unavailable?: boolean;
    description?: string;
    /** What a screen reader says for the description, in its place; it is not drawn. */
    descriptionSpoken?: string;
};

/** What `optionVisual` is told about its option. */
export type RadioGroupOptionState = { checked: boolean; disabled: boolean };
