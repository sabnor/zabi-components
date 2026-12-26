/**
 * Chip and ChipGroup: what they share, and the arithmetic of the one-row
 * layout.
 *
 * The scroll logic is pure, so it can be tested with made-up metrics: jsdom
 * has no layout. The component reads the real ones and passes them in.
 */

export type ChipGroupType = "radio" | "checkbox";
export type ChipGroupLayout = "wrap" | "row" | "grid";
export type ChipGroupEdge = "fade" | "none";

export interface ChipChoice {
    /** The chip's control: the link, the button or the input. */
    chip: Element;
    /** What the choice is, the same for a chip that is drawn again. */
    key: string;
    chosen: boolean;
    /** The chip has just been drawn; otherwise it was there and its choice changed. */
    appeared: boolean;
}

/** What a ChipGroup hands to the chips (and groups) inside it. */
export interface ChipGroupContext {
    /** Without a type the group is layout only. */
    readonly type: ChipGroupType | undefined;
    readonly name: string | undefined;
    readonly layout: ChipGroupLayout;
    readonly disabled: boolean;
    /** Whether the chip with this value is selected, by the group's `value`. */
    isSelected(value: string): boolean;
    /**
     * The chip with this value was checked or unchecked. `report` is true for
     * a person's change (the group's `onchange` hears it) and false for one
     * taken in by a binding on hydration, which is reported once afterwards.
     */
    change(value: string, checked: boolean, report: boolean): void;
    /** A radio group that is in a form has to have a choice: its radios are `required`. */
    readonly required: boolean;
    /** The value a radio group holds, for `bind:group`. */
    readonly radioValue: string | undefined;
    /** A form reset emptied a radio group. */
    restore(): void;
    /** A chip was chosen or not when it appeared, or has changed since. Every form of chip says it. */
    choice(change: ChipChoice): void;
    /** The chip with this control is taken out of the page. */
    gone(chip: Element): void;
}

export const CHIP_GROUP_CONTEXT_KEY = Symbol("zabi-chip-group");

/** Chip's own words. Pass a partial object to `strings` to translate. */
export interface ChipStrings {
    /** Read after the chip's name while `progress` is `true`. */
    loading: string;
    /** The same while `progress` is a number: `percent` is a whole number from 0 to 100. */
    loadingShare: (percent: number) => string;
}

export const CHIP_STRINGS: ChipStrings = {
    loading: "Loading",
    loadingShare: (percent) => `Loading, ${percent}%`,
};

/** The gap between chips, and the margin that keeps a revealed chip off the edge. */
export const CHIP_GAP = 8;

/** The next value of a checkbox group when `value` is checked or unchecked. Order is kept. */
export function toggleValue(current: readonly string[] | undefined, value: string, checked: boolean): string[] {
    const list = current ?? [];
    const has = list.includes(value);
    if (checked) return has ? [...list] : [...list, value];
    return has ? list.filter((item) => item !== value) : [...list];
}

/**
 * The index an Up or Down arrow moves to in a grid of `columns` equal cells
 * laid out in reading order, or `undefined` at the top or bottom edge (the
 * browser's own step then applies). A short last row is reached from the cell
 * above it, and from a cell with none below it the last one is not jumped to.
 */
export function gridStep(index: number, count: number, columns: number, key: "ArrowUp" | "ArrowDown"): number | undefined {
    if (columns < 1 || index < 0) return undefined;
    const next = key === "ArrowDown" ? index + columns : index - columns;
    return next >= 0 && next < count ? next : undefined;
}

export interface RowMetrics {
    /** `scrollLeft`: 0 at the start, negative towards the end in a right-to-left row. */
    scrollLeft: number;
    scrollWidth: number;
    clientWidth: number;
    rtl: boolean;
}

export interface RowOverflow {
    /** More chips are hidden before the first visible one. */
    start: boolean;
    /** More chips are hidden after the last visible one. */
    end: boolean;
}

/** Fractional scroll positions: less than this from an edge counts as at it. */
const TOLERANCE = 1;

/** Which sides of the row have chips out of view. Start and end follow the direction. */
export function measureRowOverflow(metrics: RowMetrics): RowOverflow {
    const hidden = metrics.scrollWidth - metrics.clientWidth;
    if (hidden <= TOLERANCE) return { start: false, end: false };
    // The distance from the start edge: `scrollLeft` itself, or its negative in a
    // right-to-left row. The wrong sign is rubber-banding, and counts as none.
    const fromStart = Math.min(Math.max(0, metrics.rtl ? -metrics.scrollLeft : metrics.scrollLeft), hidden);
    return { start: fromStart > TOLERANCE, end: fromStart < hidden - TOLERANCE };
}

export interface Span {
    left: number;
    right: number;
}

/**
 * The `scrollLeft` that brings `item` fully into `box` with `margin` to spare,
 * or the current one if it is in view already. Both spans are in the same
 * coordinates (the viewport's). The result stays inside what the row can
 * scroll. An item wider than the box is lined up with its start edge.
 */
export function scrollLeftToReveal(
    metrics: RowMetrics,
    box: Span,
    item: Span,
    margin: number = CHIP_GAP,
): number {
    const hidden = Math.max(0, metrics.scrollWidth - metrics.clientWidth);
    let delta = 0;
    const tooWide = item.right - item.left > box.right - box.left - margin * 2;
    if (tooWide) {
        delta = metrics.rtl ? item.right - box.right + margin : item.left - box.left - margin;
    } else if (item.left < box.left + margin) {
        delta = item.left - box.left - margin;
    } else if (item.right > box.right - margin) {
        delta = item.right - box.right + margin;
    }
    const next = metrics.scrollLeft + delta;
    return metrics.rtl ? Math.min(0, Math.max(-hidden, next)) : Math.min(hidden, Math.max(0, next));
}

/** The first chosen chip in a row: a link, a toggle button or a checked input. */
export const SELECTED_CHIP_SELECTOR = '[aria-current]:not([aria-current="false"]), [aria-pressed="true"], input:checked';

/** After the last movement a person gave a row, how long it still counts as being scrolled. */
const SCROLL_REST = 150;

export interface RowHand {
    /** A finger is on the row. */
    touching(): boolean;
    /** A person is scrolling the row: a wheel or a flick has not come to rest. */
    scrolling(): boolean;
    /** The component starts a glide of its own: its `scroll` events are not a person's. */
    glide(): void;
    stop(): void;
}

/**
 * What a person's hand does with `row`. Its `scroll` events do not say who
 * caused them, so they count only when they follow a sideways wheel or a
 * finger closely, one after another, and not after a glide of the row's own.
 * A wheel up or down over the row scrolls the page and is not the row's.
 * `onlift` runs when the last finger leaves, with whether it moved the row.
 */
export function watchRowHand(row: HTMLElement, onlift: (moved: boolean) => void): RowHand {
    let handAt = -Infinity;
    let movedAt = -Infinity;
    let touching = false;
    let moved = false;
    const now = () => performance.now();
    const lift = (event: Event) => {
        const target = event.currentTarget;
        target?.removeEventListener("touchend", lift);
        target?.removeEventListener("touchcancel", lift);
        const left = Array.from((event as TouchEvent).touches ?? []);
        touching = left.some((touch) => touch.target instanceof Node && row.contains(touch.target));
        if (!touching) onlift(moved);
    };
    const listeners: [string, (event: Event) => void][] = [
        [
            "wheel",
            (event) => {
                const { deltaX, deltaY, shiftKey } = event as WheelEvent;
                if (shiftKey || Math.abs(deltaX) > Math.abs(deltaY)) handAt = now();
            },
        ],
        [
            "touchstart",
            (event) => {
                if (!touching) moved = false;
                touching = true;
                // On what was touched: a chip that is drawn again under the finger gets the end of the touch, and the row does not.
                event.target?.addEventListener("touchend", lift);
                event.target?.addEventListener("touchcancel", lift);
            },
        ],
        ["touchmove", () => (handAt = now())],
        [
            "scroll",
            () => {
                if (now() - Math.max(handAt, movedAt) > SCROLL_REST) return;
                movedAt = now();
                moved = true;
            },
        ],
    ];
    for (const [type, listener] of listeners) row.addEventListener(type, listener, { passive: true });
    return {
        touching: () => touching,
        scrolling: () => now() - movedAt < SCROLL_REST,
        glide: () => {
            handAt = -Infinity;
            movedAt = -Infinity;
        },
        stop: () => {
            for (const [type, listener] of listeners) row.removeEventListener(type, listener);
        },
    };
}

/** The element to bring into view for a selected chip: the label around an input, else the element. */
export function chipBox(selected: Element): Element {
    return selected instanceof HTMLInputElement ? (selected.closest("label") ?? selected) : selected;
}
