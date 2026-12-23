/**
 * Moves focus to the first field of the form that shows an error, and
 * scrolls it into view. Returns false when no field shows one.
 *
 * A field marks its control with aria-invalid="true". A group (RadioGroup,
 * CheckboxGroup, SegmentedControl, Rating) is marked on the element around
 * its inputs, a CheckboxGroup with data-invalid="true": that element cannot
 * take focus, so focus goes to the chosen input in it, or else the first.
 */
export function focusFirstInvalid(form: HTMLElement): boolean {
    const invalid = form.querySelector<HTMLElement>('[aria-invalid="true"], [data-invalid="true"]');
    if (!invalid) return false;
    const target = invalid.matches("input, select, textarea, button")
        ? invalid
        : (invalid.querySelector<HTMLElement>("input:checked:enabled") ?? invalid.querySelector<HTMLElement>("input:enabled, button:enabled"));
    if (!target) return false;
    target.focus({ preventScroll: true });
    target.scrollIntoView({ block: "center" });
    return true;
}
