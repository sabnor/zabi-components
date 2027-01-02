<script lang="ts">
    import { getContext, onMount, setContext, type Snippet } from "svelte";
    import type { HTMLAttributes } from "svelte/elements";
    import { cn } from "../util/cn.js";
    import { isDevBuild } from "../util/app-shell.js";
    import { asksForReducedMotion } from "../util/motion.js";
    import { generateId } from "../util/ssr-safe.js";
    import { fieldDescribedBy, fieldMessageState, type FieldError, firstFieldError, type FieldRequired } from "../util/field.js";
    import FieldMessages from "../atoms/FieldMessages.svelte";
    import {
        CHIP_GAP,
        CHIP_GROUP_CONTEXT_KEY,
        SELECTED_CHIP_SELECTOR,
        chipBox,
        gridStep,
        watchRowHand,
        measureRowOverflow,
        scrollLeftToReveal,
        toggleValue,
        type ChipChoice,
        type ChipGroupContext,
        type RowHand,
        type RowMetrics,
    } from "../util/chip.js";

    /** Other attributes (`id`, `data-*`, `aria-label`, `aria-labelledby`, ...) land on the group element. */
    type Props = Omit<HTMLAttributes<HTMLDivElement>, "class" | "onchange" | "children"> & {
        class?: string;
        /**
         * `wrap` breaks onto as many lines as it needs; `row` is one line that
         * scrolls sideways, with the chosen chip kept in view.
         * `grid` lays the chips in equal cells (see `columns`), each chip
         * filling its cell. A group inside a group takes the layout of the one
         * around it.
         */
        layout?: "wrap" | "row" | "grid";
        /**
         * With `layout="grid"`: the number of equal columns. Without it the
         * columns fit the width, each at least 7rem wide, so a phone gets
         * fewer than a desktop. A radio group moves by a row with Up and Down.
         */
        columns?: number;
        /** The group's accessible name. Not shown unless `showLabel`. */
        label?: string;
        /** Show `label` as text above the group (beside it, in a group inside a group). */
        showLabel?: boolean;
        /**
         * `radio` or `checkbox`: the chips are inputs that share this group's
         * `name` and `value`. Without it the group only lays out its chips,
         * which are links or toggle buttons.
         */
        type?: "radio" | "checkbox";
        /**
         * For `type="radio"`: a press on the chosen chip leaves none chosen,
         * and `value` is then `undefined`. A radio cannot be cleared by a
         * press or a key, so the chips are checkboxes, of which one at most
         * is ticked: the group is a `group`, every chip is a Tab stop, Space
         * ticks and clears it, the arrow keys do nothing, and the chosen chip
         * has a checkmark. Enter does not tick a chip, as it presses a button:
         * in a form it submits, as in any checkbox. A form gets the one value under `name`, or
         * nothing; before the scripts have arrived two can be ticked, so a
         * form that works without them checks on the server. `required` is
         * ignored: for a choice that has to be made, leave this off.
         * A screen reader says "checkbox" and not that one at most can be
         * ticked, so put that in `hint`: "Choose one at most".
         */
        clearable?: boolean;
        /**
         * Name the inputs submit under. In Safari the input of a chosen radio
         * chip has no `name` while that chip is disabled, so that Tab reaches
         * the others: `[name=x]:checked` finds nothing, and the value in
         * `form.elements` is empty. `FormData`, validity and a reset are as
         * elsewhere. Read the choice from `value`.
         */
        name?: string;
        /**
         * What is chosen. Bindable: a string, or `undefined` for none, for
         * `radio`; an array of strings for `checkbox`.
         */
        value?: string | string[] | undefined;
        /** Disables every chip in the group. */
        disabled?: boolean;
        /** With `layout="row"`: `fade` dims the edge that has more chips beyond it; `none` never does. */
        edge?: "fade" | "none";
        /**
         * With `layout="row"`: bring the chosen chip into view when the row
         * appears, and again when another is chosen, whatever chose it: a
         * press, `value`, or a chip's own `selected`. Only the row scrolls,
         * and not while a person is scrolling it or has a finger on it.
         */
        scrollSelectedIntoView?: boolean;
        /**
         * Help text under the chips, read out with the group
         * (`aria-describedby`). With a shown label it is in the same column;
         * without one it is the element after the group, so give the group a
         * block or column parent, not a row. Not for a group inside a group.
         */
        hint?: string;
        /**
         * An error under the chips, announced as an alert and tied to the
         * group with `aria-describedby`. A `radio` group is also marked
         * invalid; a `checkbox` or `clearable` one is not, since its role
         * takes no `aria-invalid`. Placed as `hint` is; not for a group inside a group.
         * One message, or a list, of which the first is shown; an empty list is no error.
         */
        error?: FieldError;
        /**
         * For `type="radio"`: one chip has to be chosen. Said by the group
         * (`aria-required`); with a `name`, the radios are `required` too, so
         * the form around them does not submit without a choice. A
         * `checkbox` group has no way to say "at least one" and ignores it,
         * and so does a `clearable` one.
         * `"mark"` only says so: no native `required`, and the app does the
         * checking. Either way the group says `aria-required`, and the label,
         * with `showLabel`, has the asterisk.
         */
        required?: FieldRequired;
        /** Called with the new `value` when a person changes it. */
        onchange?: (value: string | string[] | undefined) => void;
        children?: Snippet;
    };

    let {
        class: className = "",
        layout = "wrap",
        columns,
        label = "",
        showLabel = false,
        type,
        clearable = false,
        name,
        value = $bindable<Props["value"]>(),
        disabled = false,
        edge = "fade",
        scrollSelectedIntoView = true,
        hint = "",
        error: errorGiven = "",
        required = false,
        onchange,
        children,
        ...restProps
    }: Props = $props();

    /** The one message shown: `error`, or the first of a list. */
    const error = $derived(firstFieldError(errorGiven));

    // No fallback on a bindable prop (see Rating): a checkbox group starts
    // empty, here, so the server renders it and `bind:value={undefined}` works.
    const applyDefaults = () => {
        if (type === "checkbox" && value === undefined) value = [];
    };
    applyDefaults();
    $effect.pre(applyDefaults);

    /** A group inside a group is a sub-group: it names its chips and does not scroll or wrap on its own. */
    const parent = getContext<ChipGroupContext | undefined>(CHIP_GROUP_CONTEXT_KEY);
    const nested = parent !== undefined;
    const effectiveLayout = $derived(parent ? parent.layout : layout);

    /** One choice that can be taken back: held as a radio group's, drawn as checkboxes (see `clearable`). */
    const clears = $derived(type === "radio" && clearable);
    const isRadio = $derived(type === "radio" && !clearable);

    $effect(() => {
        if (!isDevBuild() || !clears || !required) return;
        console.warn("[zabi-components] ChipGroup: `required` is ignored with `clearable`. For a choice that has to be made, leave `clearable` off.");
    });

    function isSelected(chip: string): boolean {
        if (type === "radio") return value === chip;
        if (type === "checkbox") return Array.isArray(value) && value.includes(chip);
        return false;
    }

    setContext<ChipGroupContext>(CHIP_GROUP_CONTEXT_KEY, {
        get type() {
            return clears ? "checkbox" : type;
        },
        get name() {
            return name;
        },
        get layout() {
            return effectiveLayout;
        },
        get disabled() {
            return disabled;
        },
        get required() {
            return isRadio && required === true && !!name;
        },
        get radioValue() {
            return isRadio && typeof value === "string" ? value : undefined;
        },
        isSelected,
        change(chip, checked, report) {
            if (clears) {
                // The chip that another choice has replaced has nothing left to clear.
                if (!checked && value !== undefined && value !== chip) return;
                value = checked ? chip : undefined;
            } else if (type === "radio") {
                // Single selection never clears: unchecking is not a thing a radio does.
                if (!checked) return;
                value = chip;
            } else if (type === "checkbox") {
                value = toggleValue(Array.isArray(value) ? value : [], chip, checked);
            } else {
                return;
            }
            if (report) onchange?.(value);
        },
        restore() {
            if (isRadio) value = undefined;
        },
        choice(change) {
            if (parent) parent.choice({ ...change, key: `${label} ${change.key}` });
            else takeChoice(change);
        },
        gone(chip) {
            if (parent) parent.gone(chip);
            else forgetChoice(chip);
        },
    });

    const labelId = generateId("chip-group-label");
    const role = $derived(isRadio ? "radiogroup" : "group");

    // The label's id is the one made for this group; the text's ids are built on it.
    const fieldId = labelId;
    // A group inside a group shows no text of its own: it is an item of the row around it.
    const status = $derived(fieldMessageState(nested ? {} : { hint, error }));
    const hasFieldText = $derived(status.showMessage || status.showHint);
    // The caller's ids, then the hint and the error.
    const describedBy = $derived(fieldDescribedBy(fieldId, status, restProps["aria-describedby"]));
    /**
     * `radiogroup` takes `aria-invalid` and `aria-required`; `group`, the role
     * of a checkbox group and of one that only lays out, takes neither. There
     * the error is said by the description alone, as a radio's is.
     */
    const invalid = $derived(role === "radiogroup" && status.variant === "error");
    const groupRequired = $derived(role === "radiogroup" && !!required);
    const isRow = $derived(effectiveLayout === "row");
    /** Only the outermost row scrolls; a sub-group is just inline. */
    const scrolls = $derived(isRow && !nested);
    const isGrid = $derived(effectiveLayout === "grid" && !nested);
    const columnCount = $derived(columns !== undefined && Number.isFinite(columns) && columns >= 1 ? Math.floor(columns) : undefined);

    /**
     * Radio chips are one Tab stop and the browser moves between them in
     * order with all four arrows. In a grid Up and Down move by a row, which
     * is what the eye expects; Left and Right keep the browser's own step.
     */
    function handleGridKeydown(event: KeyboardEvent) {
        if (!isGrid || !isRadio) return;
        if (event.key !== "ArrowUp" && event.key !== "ArrowDown") return;
        if (event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;
        const row = scroller;
        const target = event.target;
        if (!row || !(target instanceof HTMLInputElement) || target.type !== "radio") return;
        const radios = Array.from(row.querySelectorAll<HTMLInputElement>('input[type="radio"]:not(:disabled)'));
        let tracks = columnCount;
        if (tracks === undefined) {
            tracks = getComputedStyle(row).gridTemplateColumns.split(" ").filter(Boolean).length;
        }
        const next = gridStep(radios.indexOf(target), radios.length, tracks, event.key);
        if (next === undefined) return;
        event.preventDefault();
        // A click on a radio checks it, focuses it and reports the change, as the arrow does.
        radios[next].focus();
        radios[next].click();
    }

    // ---- The one-row layout: the chosen chip in view, and the edge cue. ----

    let scroller = $state<HTMLDivElement | null>(null);
    let overflowStart = $state(false);
    let overflowEnd = $state(false);

    function metricsOf(element: HTMLElement): RowMetrics {
        return {
            scrollLeft: element.scrollLeft,
            scrollWidth: element.scrollWidth,
            clientWidth: element.clientWidth,
            rtl: getComputedStyle(element).direction === "rtl",
        };
    }

    function measure() {
        if (!scroller) return;
        const overflow = measureRowOverflow(metricsOf(scroller));
        overflowStart = overflow.start;
        overflowEnd = overflow.end;
    }

    /** Room kept between the revealed chip and the edge: one gap, and the fade when there is one. */
    const FADE_WIDTH = 24;

    /** Scrolls the row, and only the row (it sets `scrollLeft`, so the page cannot move). Not animated. */
    function revealSelected() {
        const row = scroller;
        if (!row) return;
        const selected = row.querySelector(SELECTED_CHIP_SELECTOR);
        if (!selected) return;
        row.scrollLeft = leftToReveal(row, row.getBoundingClientRect(), chipBox(selected).getBoundingClientRect());
    }

    function leftToReveal(row: HTMLElement, box: DOMRect, item: DOMRect): number {
        return scrollLeftToReveal(
            metricsOf(row),
            { left: box.left, right: box.right },
            { left: item.left, right: item.right },
            edge === "fade" ? CHIP_GAP + FADE_WIDTH : CHIP_GAP,
        );
    }

    /** The chip a person pressed last: a link's choice comes back from the app later. */
    let pressed: Node | undefined;
    let hand: RowHand | undefined;
    let justChosen: Element[] = [];
    /** A finger is on the row: the choice is followed when it lifts. */
    let waiting = false;
    /** The chosen chips by key: one drawn again with the same choice is no new choice. */
    const chosenKeys = new Map<string, Element>();

    /** Whether the row has appeared: until then `onMount` places it, at once. */
    let revealed = false;

    /** Several can be chosen in one update, and only one of them can be followed: the first in the row. */
    function takeChoice({ chip, key, chosen, appeared }: ChipChoice) {
        const known = chosenKeys.has(key);
        if (chosen) chosenKeys.set(key, chip);
        else chosenKeys.delete(key);
        if (!chosen || (appeared && known)) return;
        if (!revealed || !scrolls || !scrollSelectedIntoView) return;
        if (waiting) {
            // A newer choice than the one that waits for the finger.
            waiting = false;
            justChosen = [];
        }
        if (justChosen.push(chip) === 1) queueMicrotask(followChosen);
    }

    /**
     * A chip that goes takes its choice with it, but at the end of the update:
     * one drawn again in the same update has taken its place by then.
     */
    function forgetChoice(chip: Element) {
        queueMicrotask(() => {
            for (const [key, owner] of chosenKeys) if (owner === chip) chosenKeys.delete(key);
        });
    }

    function handleLift(moved: boolean) {
        if (!waiting) return;
        waiting = false;
        // Moved by that finger, the row is where the person wants it.
        justChosen = moved ? [] : justChosen.filter((chip) => chip.matches(SELECTED_CHIP_SELECTOR));
        followChosen();
    }

    function followChosen() {
        if (hand?.touching()) {
            waiting = true;
            return;
        }
        const [first] = justChosen
            .filter((chip) => chip.isConnected)
            .sort((a, b) => (a.compareDocumentPosition(b) & Node.DOCUMENT_POSITION_FOLLOWING ? -1 : 1));
        justChosen = [];
        const row = scroller;
        if (!row || !first || !row.clientWidth || hand?.scrolling()) return;
        const chip = chipBox(first);
        const box = row.getBoundingClientRect();
        const item = chip.getBoundingClientRect();
        // Pressed or focused where it is, and whole: the person has it in front of them, under the fade or not.
        const atHand = chip.contains(document.activeElement) || (pressed !== undefined && chip.contains(pressed));
        const whole = item.left >= box.left && item.right <= box.right;
        const left = atHand && whole ? row.scrollLeft : leftToReveal(row, box, item);
        hand?.glide();
        // `scrollTo` on the row, so the page cannot move. Also when it is where it should be: that ends a glide to the chip before.
        if (typeof row.scrollTo === "function") row.scrollTo({ left, behavior: asksForReducedMotion() ? "instant" : "smooth" });
        else row.scrollLeft = left;
    }

    onMount(() => {
        if (scroller && scrolls && scrollSelectedIntoView) revealSelected();
        revealed = true;
    });

    $effect(() => {
        const row = scroller;
        if (!row || !scrolls) {
            overflowStart = false;
            overflowEnd = false;
            return;
        }
        measure();
        row.addEventListener("scroll", measure, { passive: true });
        const watched = watchRowHand(row, handleLift);
        hand = watched;
        const press = (event: Event) => (pressed = event.target instanceof Node ? event.target : undefined);
        row.addEventListener("pointerdown", press, { passive: true });
        let sizes: ResizeObserver | undefined;
        let nodes: MutationObserver | undefined;
        if (typeof ResizeObserver !== "undefined") {
            const sized = new ResizeObserver(measure);
            sizes = sized;
            const watch = () => {
                sized.disconnect();
                sized.observe(row);
                for (const child of row.children) sized.observe(child);
            };
            watch();
            if (typeof MutationObserver !== "undefined") {
                nodes = new MutationObserver(() => {
                    watch();
                    measure();
                });
                nodes.observe(row, { childList: true });
            }
        }
        return () => {
            row.removeEventListener("scroll", measure);
            row.removeEventListener("pointerdown", press);
            watched.stop();
            hand = undefined;
            sizes?.disconnect();
            nodes?.disconnect();
        };
    });

    const hostClasses = $derived.by(() => {
        if (nested) {
            return cn(isRow ? "flex shrink-0 items-center gap-2" : "flex flex-wrap items-center gap-2", className);
        }
        if (isGrid) return cn("chip-grid grid items-center gap-2", className);
        if (isRow) {
            // 4px of room on every side for the focus ring, which the scrolling box
            // would clip, taken back by the negative margin (as Tabs does). Above and
            // below it is 8px on touch, for the chips' 44px touch layer. A variable, so
            // that a margin or padding in `class` still wins there.
            return cn(
                "chip-row -mx-1 -my-(--chip-row-room) flex flex-nowrap items-center gap-2 overflow-x-auto overflow-y-hidden overscroll-x-contain px-1 py-(--chip-row-room) [--chip-row-room:0.25rem] pointer-coarse:[--chip-row-room:0.5rem] scroll-px-8 has-[>[data-chip-subgroup]]:gap-6",
                className,
            );
        }
        return cn("flex flex-wrap items-center gap-2 has-[>[data-chip-subgroup]]:gap-x-6", className);
    });
</script>

{#snippet group(labelledBy: string | undefined)}
    <div
        bind:this={scroller}
        {role}
        class={hostClasses}
        aria-label={labelledBy ? undefined : label || undefined}
        aria-labelledby={labelledBy}
        data-chip-subgroup={nested ? "" : undefined}
        data-layout={nested ? undefined : effectiveLayout}
        data-columns={isGrid ? columnCount : undefined}
        style:--chip-columns={isGrid ? columnCount : undefined}
        onkeydown={handleGridKeydown}
        data-overflow-start={scrolls && edge === "fade" && overflowStart ? "" : undefined}
        data-overflow-end={scrolls && edge === "fade" && overflowEnd ? "" : undefined}
        aria-required={groupRequired ? "true" : undefined}
        {...restProps}
        aria-describedby={describedBy}
        aria-invalid={invalid ? "true" : restProps["aria-invalid"]}
        data-invalid={status.variant === "error" ? "true" : undefined}
    >
        {#if nested && showLabel && label}
            <span id={labelId} data-field-label class="shrink-0 text-sm font-medium whitespace-nowrap text-label">{label}</span>
        {/if}
        {@render children?.()}
    </div>
{/snippet}

{#if !nested && showLabel && label}
    <div class="flex flex-col gap-2">
        <!-- Required: the asterisk of Input, drawn by `::after` with an empty alternative text, so the name stays the words alone. -->
        <span id={labelId} data-field-label class={cn("text-sm font-medium text-label", groupRequired && "after:ms-1 after:text-error after:content-['*'_/_'']")}>
            {label}
        </span>
        {@render group(labelId)}
        {#if hasFieldText}
            <!-- The column's 8px gap is the distance from the chips: the margin takes back the 4px the text adds. -->
            <div class="-mt-1">
                <FieldMessages {fieldId} {status} {hint} gap="mt-1" />
            </div>
        {/if}
    </div>
{:else if nested && showLabel && label}
    {@render group(labelId)}
{:else}
    {@render group(undefined)}{#if hasFieldText}
        <!-- After the group, not around it: a wrapper that came and went with
             the text would make the group and every chip in it again, and
             lose the row's scroll position and a chip's own state. -->
        <div>
            <FieldMessages {fieldId} {status} {hint} />
        </div>
    {/if}
{/if}

<style>
    /*
     * One line that scrolls sideways, with no scrollbar. The edge cue is a
     * mask, not a gradient laid over the chips, so it fades them into any
     * background, a brand block included, and nothing sits on a chip or its
     * focus ring. Only a side with more chips beyond it fades (the component
     * writes data-overflow-start and -end after it has measured), and there
     * is none on the server. The mask is physical; start is the right edge
     * in a right-to-left row.
     */
    /*
     * Equal cells: the columns are the given number, or as many 7rem ones as
     * fit. A cell may shrink below its content (minmax 0), and a chip fills it
     * and cuts a long label with an ellipsis, as a chip does anywhere.
     */
    :global(.chip-grid) {
        grid-template-columns: repeat(var(--chip-columns, auto-fill), minmax(var(--chip-column-min, 0px), 1fr));
    }

    :global(.chip-grid:not([data-columns])) {
        --chip-column-min: 7rem;
    }

    :global(.chip-grid > *) {
        min-width: 0;
    }

    :global(.chip-row) {
        scrollbar-width: none;
    }

    :global(.chip-row::-webkit-scrollbar) {
        display: none;
    }

    :global(.chip-row[data-overflow-start]),
    :global(.chip-row[data-overflow-end]) {
        --chip-fade-start: 0px;
        --chip-fade-end: 0px;
        --chip-fade-left: var(--chip-fade-start);
        --chip-fade-right: var(--chip-fade-end);
    }

    :global(.chip-row[data-overflow-start]) {
        --chip-fade-start: 1.5rem;
    }

    :global(.chip-row[data-overflow-end]) {
        --chip-fade-end: 1.5rem;
    }

    :global(.chip-row[data-overflow-start]:dir(rtl)),
    :global(.chip-row[data-overflow-end]:dir(rtl)) {
        --chip-fade-left: var(--chip-fade-end);
        --chip-fade-right: var(--chip-fade-start);
    }

    :global(.chip-row[data-overflow-start]),
    :global(.chip-row[data-overflow-end]) {
        -webkit-mask-image: linear-gradient(
            to right,
            transparent,
            black var(--chip-fade-left),
            black calc(100% - var(--chip-fade-right)),
            transparent
        );
        mask-image: linear-gradient(
            to right,
            transparent,
            black var(--chip-fade-left),
            black calc(100% - var(--chip-fade-right)),
            transparent
        );
    }

    /* Forced colours: a half-transparent label is harder to read than a cut-off one. */
    @media (forced-colors: active) {
        :global(.chip-row[data-overflow-start]),
        :global(.chip-row[data-overflow-end]) {
            -webkit-mask-image: none;
            mask-image: none;
        }
    }
</style>
