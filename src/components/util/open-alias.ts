/**
 * `open` and `isOpen` are one switch under two names: `open` is the name going
 * forward, `isOpen` the older one, kept until the next major. Both are
 * bindable, and an app uses either, bound or one-way. The component's own code
 * reads and writes `isOpen`; this decides, each time either prop may have
 * changed, what both should hold.
 *
 * - At first: `open` if it was given, otherwise `isOpen`, otherwise closed.
 * - Afterwards: whichever of the two changed. If both changed at once, `open`.
 * - A name the parent has used and now hands back as `undefined` means closed,
 *   as `isOpen` always did.
 * - A name the parent never used says nothing. The component writes to it so
 *   the two agree, but Svelte may drop such a write when the parent updates,
 *   and the prop is `undefined` again: that is not the parent closing it.
 */
export function createOpenAlias(): (open: boolean | undefined, isOpen: boolean | undefined) => boolean {
    let started = false;
    let seen = false;
    let openGiven = false;
    let isOpenGiven = false;

    /** What one name says now: a value if the parent changed it, `null` if it said nothing new. */
    const said = (value: boolean | undefined, given: boolean): boolean | null => {
        if (value === undefined) return given ? false : null;
        return value;
    };

    return (open, isOpen) => {
        if (!started) {
            started = true;
            openGiven = open !== undefined;
            isOpenGiven = isOpen !== undefined;
            seen = open ?? isOpen ?? false;
            return seen;
        }
        if (open !== undefined && open !== seen) openGiven = true;
        if (isOpen !== undefined && isOpen !== seen) isOpenGiven = true;

        const fromOpen = said(open, openGiven);
        const fromIsOpen = said(isOpen, isOpenGiven);
        if (fromOpen !== null && fromOpen !== seen) seen = fromOpen;
        else if (fromIsOpen !== null && fromIsOpen !== seen) seen = fromIsOpen;
        return seen;
    };
}
