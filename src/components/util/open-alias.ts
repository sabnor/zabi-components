/**
 * `open` and `isOpen` are one switch under two names: `open` is the name going
 * forward, `isOpen` the older one, kept until the next major. Both are
 * bindable, and an app uses either, bound or one-way.
 *
 * The component keeps the state itself and reads that; the two props are how
 * a parent speaks to it and hears from it. This decides, each time a prop or
 * the state may have changed, what the state is. The component then writes
 * that to both props.
 *
 * - At first: `open` if it was given, otherwise `isOpen`, otherwise closed.
 * - A prop that holds something other than what the component last wrote to
 *   it was changed by the parent, and is followed. If both were, `open`.
 * - A name the parent has used and now hands back as `undefined` means
 *   closed, as `isOpen` always did.
 * - A name the parent never used says nothing. Svelte may drop what the
 *   component wrote to it when the parent updates, and it is `undefined`
 *   again: that is not the parent closing anything.
 * - Otherwise the state stands, including a change the component made itself.
 */
export interface OpenAlias {
    /** The state to begin with. */
    start(open: boolean | undefined, isOpen: boolean | undefined): boolean;
    /** The state now, given both props and what the component holds. */
    next(open: boolean | undefined, isOpen: boolean | undefined, current: boolean): boolean;
}

export function createOpenAlias(): OpenAlias {
    /** What both props were last made to hold. */
    let written = false;
    let openGiven = false;
    let isOpenGiven = false;
    let settling = true;

    /** What the parent says through one name now, or `null` for nothing new. */
    const said = (value: boolean | undefined, given: boolean): boolean | null => {
        if (value === undefined) return given && written ? false : null;
        return value !== written ? value : null;
    };

    return {
        start(open, isOpen) {
            openGiven = open !== undefined;
            isOpenGiven = isOpen !== undefined;
            written = open ?? isOpen ?? false;
            return written;
        },
        next(open, isOpen, current) {
            // The first call only has the component write the starting state to both
            // props: what they held before that was weighed in `start`.
            if (settling) {
                settling = false;
                written = current;
                return written;
            }
            if (open !== undefined && open !== written) openGiven = true;
            if (isOpen !== undefined && isOpen !== written) isOpenGiven = true;
            written = said(open, openGiven) ?? said(isOpen, isOpenGiven) ?? current;
            return written;
        },
    };
}
