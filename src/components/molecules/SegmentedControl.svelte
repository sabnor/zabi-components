<script lang="ts">
    import { tick, untrack } from "svelte";
    import type { HTMLAttributes } from "svelte/elements";
    import type { SizeVariant } from "../types/variants.js";
    import { cn } from "../util/cn.js";
    import { fieldDescribedBy, fieldMessageState, type FieldError, firstFieldError, type FieldRequired } from "../util/field.js";
    import FieldMessages from "../atoms/FieldMessages.svelte";
    import { resetValueOf, groupBinding } from "../util/hydration.js";
    import { isRtl, radioKeyIndex } from "../util/radio-keys.js";
    import { keepRadiosReachable } from "../util/radio-reach.js";
    import type { SegmentedControlOption } from "../util/segmented-control.js";
    import { generateId } from "../util/ssr-safe.js";
    import {
        afterFrame,
        nextIndicator,
        observeSizes,
        type IndicatorBox,
    } from "../util/sliding-indicator.js";

    /** Other attributes (`data-*`, `id`, ...) land on the host element. */
    type Props = Omit<
        HTMLAttributes<HTMLDivElement>,
        "class" | "onchange" | "aria-label" | "aria-labelledby"
    > & {
        /** Extra classes for the host element. */
        class?: string;
        /** Two to six choices, shown in one row. */
        options: SegmentedControlOption[];
        /** Selected value; supports `bind:value`. `undefined` for no selection. */
        value?: string | undefined;
        /** Accessible name of the group. Not shown. */
        label?: string;
        /** Accessible name of the group, the same as `label`. */
        "aria-label"?: string;
        /** Id of a visible element that names the group, in place of `label`. */
        "aria-labelledby"?: string;
        /** Height, on the scale Input and Button use. At least 44px on a touch screen. */
        size?: SizeVariant;
        /**
         * On (the default): equal-width segments that fill the width of the
         * container, which suits a form or a card. Off: each segment is as wide
         * as its label and the control only as wide as they are. Turn it off
         * beside other items in a flex row or toolbar, where on it takes the
         * whole row. Either way the control keeps one row (3.5rem a segment at
         * the least) and folds into rows only when its container is narrower
         * than that, as with zoomed text; give a row that can be narrower than
         * its items `flex-wrap: wrap`.
         */
        fullWidth?: boolean;
        /**
         * On (the default): a label that does not fit its segment wraps onto
         * a second line. Off: each label stays on one line, which suits a
         * number and its unit ("30 min"). A segment is then at least as wide
         * as its label, and the segments that do not fit go to a row below.
         * Only a label that is wider than the whole control still wraps, so
         * nothing is cut or runs outside.
         */
        wrapLabels?: boolean;
        /**
         * Name the value is submitted under in a form. Without a name the
         * control is not part of the form around it: it submits nothing and a
         * form reset leaves it alone.
         */
        name?: string;
        /**
         * The look of the selected segment. `neutral`: a card-coloured thumb with
         * the headline colour on a tinted track, which does not compete with the
         * screen's main button. `primary`: a solid primary fill, as in 8.1.
         * `text`: no track and no thumb; the chosen label is in the headline
         * colour with an underline that slides, and every face is 44px high.
         */
        tone?: "neutral" | "primary" | "text";
        disabled?: boolean;
        /**
         * Help text under the control, read out with the group
         * (`aria-describedby`). With a `hint` or an `error` the control and
         * the text share a wrapper; `class` and other attributes stay on the
         * control.
         */
        hint?: string;
        /**
         * An error under the control, announced as an alert. It marks the
         * group invalid and is tied to it with `aria-describedby`.
         * One message, or a list, of which the first is shown; an empty list is no error.
         */
        error?: FieldError;
        /**
         * One of the segments has to be chosen. Said by the group
         * (`aria-required`); with a `name`, the radios are `required` too, so
         * the form around them does not submit without a choice.
         * `"mark"` only says so: no native `required`, and the app does the
         * checking. Either way the group says `aria-required`. No asterisk is
         * drawn: the control has no label that is shown (`label` is its name
         * for a screen reader), so mark the text you put beside it.
         */
        required?: FieldRequired;
        /** Called with the new value when the user picks another segment. */
        onchange?: (value: string) => void;
    };

    let {
        class: className = "",
        options,
        value = $bindable(),
        label = "",
        "aria-label": ariaLabel,
        "aria-labelledby": ariaLabelledby,
        size = "md",
        fullWidth = true,
        wrapLabels = true,
        name = "",
        tone = "neutral",
        disabled = false,
        hint = "",
        error: errorGiven = "",
        required = false,
        onchange,
        ...restProps
    }: Props = $props();

    /** The one message shown: `error`, or the first of a list. */
    const error = $derived(firstFieldError(errorGiven));

    $effect(() => {
        if (import.meta.env?.DEV && (options.length < 2 || options.length > 6)) {
            console.warn(
                `[zabi-components] SegmentedControl is made for 2 to 6 options and got ${options.length}. Use Tabs, RadioGroup or Select for more.`,
            );
        }
    });

    /**
     * The radios always share a name, the caller's or one made here: without
     * one they are not a group to the browser, and before the page hydrates a
     * second choice would leave the first one checked beside it.
     *
     * With a name made here they are also kept out of any form around them
     * (`form` names a form that does not exist), so nothing is submitted
     * that the caller did not name, as before.
     */
    const fallbackName = generateId("segmented");
    const groupName = $derived(name || fallbackName);

    const status = $derived(fieldMessageState({ hint, error }));
    const hasFieldText = $derived(status.showMessage || status.showHint);
    // The caller's ids, then the hint and the error.
    const describedBy = $derived(fieldDescribedBy(fallbackName, status, restProps["aria-describedby"]));
    const invalid = $derived(status.variant === "error");
    // Without a name the radios belong to no form, and there is nothing to hold back.
    const nativeRequired = $derived(required === true && !!name ? true : undefined);

    const enabled = $derived(
        options.filter((option) => !disabled && !option.disabled),
    );

    /**
     * The sliding indicator. Until a box has been measured (on the server,
     * before hydration, with no layout) it is null and the checked segment draws
     * its own selected look; with a box, the host is marked ready and that look
     * moves to the indicator, which slides between segments.
     */
    let host = $state<HTMLDivElement | null>(null);
    let indicator = $state<IndicatorBox | null>(null);
    /** Off for the first placement, so the indicator appears in place and does not fly in. */
    let indicatorMotion = $state(false);

    const faceOf = (input: HTMLInputElement | undefined) =>
        input?.nextElementSibling as HTMLElement | null | undefined;

    function measure() {
        const face = value === undefined ? undefined : faceOf(inputs[value]);
        indicator = host && face ? nextIndicator(host, face, untrack(() => indicator)) : null;
    }

    // After the DOM has followed a change of selection, options, size or look.
    $effect(() => {
        void [options, size, fullWidth, wrapLabels, tone, host, value];
        measure();
    });

    // The segments wrap and resize with zoomed text, a loaded font or a narrower container.
    $effect(() => {
        void options;
        if (!host) return;
        return observeSizes([host, ...Object.values(inputs).map(faceOf)], measure);
    });

    $effect(() => {
        if (!indicator || indicatorMotion) return;
        return afterFrame(() => (indicatorMotion = true));
    });

    /** The segment that takes Tab: the selected one, or the first that can be chosen. */
    const tabStop = $derived(
        enabled.find((option) => option.value === value)?.value ?? enabled[0]?.value,
    );

    const inputs: Record<string, HTMLInputElement | undefined> = $state({});

    /**
     * The control moves into the wrapper it shares with its text, and out of
     * it, as the first hint or error comes and the last one goes, and its
     * radios are made again with it. An error often goes at the very press
     * that fixed it, so the segment that had focus is given it back.
     */
    $effect.pre(() => {
        void hasFieldText;
        const focused = untrack(() =>
            Object.keys(inputs).find((key) => inputs[key] !== undefined && inputs[key] === document.activeElement),
        );
        if (focused === undefined) return;
        void tick().then(() => inputs[focused]?.focus());
    });

    /**
     * While no radio that can have focus is checked, Chromium lets Tab go to the
     * one that had focus last alone, and skips the group if that one is disabled
     * or not the Tab stop. One that leaves the group and comes back, by its name,
     * is forgotten (see RadioGroup).
     */
    let lastFocused: HTMLInputElement | undefined;
    $effect(() => {
        if (!host) return;
        const onfocusin = (event: FocusEvent) => (lastFocused = event.target as HTMLInputElement);
        const node = host;
        node.addEventListener("focusin", onfocusin);
        return () => node.removeEventListener("focusin", onfocusin);
    });
    $effect(() => {
        void [value, options, disabled];
        if (!lastFocused || (!lastFocused.disabled && (lastFocused.tabIndex === 0 || lastFocused === document.activeElement))) return;
        const { name } = lastFocused;
        lastFocused.name = "";
        lastFocused.name = name;
        lastFocused = undefined;
    });

    // A selected segment that is disabled: in Safari the others would be out of reach of the keyboard.
    $effect(() => {
        void [value, disabled];
        const required = nativeRequired ?? options.some((option) => option.attrs?.required);
        keepRadiosReachable(options.map((option) => inputs[option.value]), groupName, required);
    });

    /** A press on the selected segment is not a change: a single selection never clears. */
    function select(next: string) {
        if (disabled || next === value) return;
        value = next;
        onchange?.(next);
    }

    /**
     * The radios are bound, so a segment picked before the page hydrated is
     * kept: Svelte's binding hands it over here instead of overwriting it
     * (see util/hydration.ts), and it goes through `select` like any other
     * choice, `onchange` included. A form reset empties the selection, as it
     * empties a bound native input.
     */
    const chosen = groupBinding<string>(
        () => value,
        (next) => select(next),
        () => {
            if (!disabled) value = resetValueOf<string>(Object.values(inputs));
        },
    );

    /** `focused` is the value of the segment the key was pressed on, which need not be the selected one. */
    function handleKeydown(event: KeyboardEvent, focused: string) {
        const next = radioKeyIndex(
            event.key,
            enabled.findIndex((option) => option.value === focused),
            enabled.length,
            isRtl(event.currentTarget as Element),
            enabled.some((option) => option.value === value),
        );
        if (next === -1) return;
        event.preventDefault();
        select(enabled[next].value);
        inputs[enabled[next].value]?.focus();
    }
</script>

{#snippet control()}
<!-- Native radio inputs: one Tab stop, Space selects, a press on the selected
one changes nothing, and the value goes with a form. -->
<div
    class={cn("segmented", fullWidth ? "w-full" : "", className)}
    data-size={size}
    data-tone={tone}
    data-indicator={indicator ? "ready" : undefined}
    data-indicator-motion={indicator && indicatorMotion ? "" : undefined}
    bind:this={host}
    data-full-width={fullWidth ? "" : undefined}
    data-one-line={wrapLabels ? undefined : ""}
    role="radiogroup"
    aria-label={ariaLabelledby ? undefined : label || ariaLabel}
    aria-labelledby={ariaLabelledby}
    aria-disabled={disabled ? "true" : undefined}
    aria-required={required ? "true" : undefined}
    {...restProps}
    aria-describedby={describedBy}
    aria-invalid={invalid ? "true" : restProps["aria-invalid"]}
    style:--zabi-segment-count={options.length}
>
    {#if indicator}
        <!-- Under the segments (it comes first and they are positioned), and never in their way. -->
        <!-- The text tone sizes and places its underline in the stylesheet, from the numbers alone: an inline size would win. -->
        <span
            class="segment-indicator"
            aria-hidden="true"
            data-disabled={disabled || options.find((option) => option.value === value)?.disabled
                ? ""
                : undefined}
            style="{tone === 'text'
                ? ''
                : `transform: translate(${indicator.x}px, ${indicator.y}px); width: ${indicator.width}px; height: ${indicator.height}px; `}--ind-x: {indicator.x}; --ind-y: {indicator.y}; --ind-w: {indicator.width}; --ind-h: {indicator.height};"
        ></span>
    {/if}
    {#each options as option (option.value)}
        {@const optionDisabled = disabled || !!option.disabled}
        {@const Icon = option.icon}
        <label class="segment">
            <input
                {...option.attrs}
                bind:this={inputs[option.value]}
                type="radio"
                class="sr-only"
                name={groupName}
                form={name ? undefined : groupName}
                value={option.value}
                bind:group={chosen.value}
                disabled={optionDisabled}
                required={nativeRequired ?? option.attrs?.required}
                tabindex={option.value === tabStop ? 0 : -1}
                onkeydown={(event) => handleKeydown(event, option.value)}
            />
            <span class="segment-face text-sm font-medium">
                {#if Icon}
                    <span class="flex shrink-0" aria-hidden="true"><Icon size={16} /></span>
                {/if}
                <span class="segment-label" lang={option.lang} data-label={wrapLabels ? undefined : option.label}>{option.label}</span>
            </span>
        </label>
    {/each}
</div>
{/snippet}

{#if hasFieldText}
    <!-- The text cannot go inside the control, which is the track. The wrapper
         takes the control's place in the layout: the full width, or its content's. -->
    <div class={fullWidth ? "w-full" : "inline-flex flex-col items-start"}>
        {@render control()}
        <FieldMessages fieldId={fallbackName} {status} {hint} />
    </div>
{:else}
    {@render control()}
{/if}

<style>
    /*
     * The states hang off the radio input (`:checked`, `:disabled`,
     * `:focus-visible`), which utilities on the face could only reach through
     * a `peer-*` variant per declaration.
     *
     * Columns are as many as fit at 3.5rem each, so two to four segments share
     * one row down to a 320px screen, and fold into rows instead of squeezing
     * the labels when the text is zoomed or the container is narrower still.
     *
     * The control is never narrower than that one row (3.5rem a segment, set
     * by min-width from --zabi-segment-count) unless its container is: as an
     * item of a flex row it was shrunk with the items beside it, down to a
     * single column, while they still had room to give.
     */
    .segmented {
        --zabi-segment-height: 2.125rem;
        /* In px: side padding that grew with zoomed text would take the room the text needs. */
        --zabi-segment-pad: 12px;
        --zabi-segment-min: 3.5rem;
        display: grid;
        grid-template-columns: repeat(auto-fit, minmax(min(100%, var(--zabi-segment-min)), 1fr));
        /* One value for the padding and the gap, and for the segments' corner radius below. */
        --zabi-segment-inset: 0.125rem;
        /* The segments and the gaps between them, the padding, 2px for the border (none in the text tone),
           and 1px so that a fractional rem rounding down cannot leave room for one column fewer. */
        min-width: min(
            100%,
            calc(
                var(--zabi-segment-count, 1) * (var(--zabi-segment-min) + var(--zabi-segment-inset)) +
                    var(--zabi-segment-inset) + 3px
            )
        );
        gap: var(--zabi-segment-inset);
        padding: var(--zabi-segment-inset);
        border: 1px solid var(--color-border);
        border-radius: var(--radius-control);
        background: var(--color-action-secondary);
        /* What the unselected labels are written in on that fill. */
        --zabi-segment-text: var(--color-action-secondary-text, var(--color-body));
        /* The sliding indicator is placed against the padding box. */
        position: relative;
    }

    /*
     * Content width: each segment as wide as its label, and narrower, down to
     * 3.5rem with the label on two lines, before the segments fold into rows.
     * Flex items line-break at their basis, so the basis is the 3.5rem floor
     * and they grow to the label's width; with the label's width as the basis
     * they folded while there was still room to narrow them. A flex container
     * still measures as the sum of its labels, so a parent that sizes to its
     * content (a grid's auto column, w-fit, a popover) gives it one row.
     */
    .segmented:not([data-full-width]) {
        display: inline-flex;
        flex-wrap: wrap;
        max-width: 100%;
    }

    .segmented:not([data-full-width]) .segment {
        flex: 1 1 var(--zabi-segment-min);
        /* min-width wins over max-width: a short label still gets a 3.5rem segment. */
        min-width: var(--zabi-segment-min);
        max-width: max-content;
    }

    /*
     * `wrapLabels={false}`. A segment is never narrower than its label (the
     * automatic minimum width of a flex item), and the segments that do not
     * fit wrap to a row below. Full width: they start from the same 3.5rem and
     * grow alike, so they are equally wide unless a label needs more than its
     * share. The side padding is only the least there is, since the label is
     * centred in what the segment has: 6px keeps five short labels in one row
     * on a phone.
     */
    .segmented[data-one-line] {
        display: flex;
        flex-wrap: wrap;
    }

    .segmented[data-one-line]:not([data-full-width]) {
        display: inline-flex;
    }

    .segmented[data-one-line] .segment {
        flex: 1 1 var(--zabi-segment-min);
        min-width: auto;
        max-width: 100%;
    }

    .segmented[data-one-line][data-full-width] .segment-face {
        padding-inline: 6px;
    }

    .segmented[data-one-line]:not([data-full-width]) .segment {
        flex: 0 1 auto;
    }

    .segmented[data-one-line]:not([data-full-width]) .segment-face {
        min-width: var(--zabi-segment-min);
    }

    /*
     * An unseen copy of the label on one line, with no height: it gives the
     * segment its minimum width. The label itself is still free to wrap, for
     * when it is alone in its row and wider than that (`nowrap` on the label
     * would run outside the control there).
     */
    .segmented[data-one-line] .segment-label::before {
        content: attr(data-label);
        display: block;
        height: 0;
        overflow: hidden;
        white-space: nowrap;
        visibility: hidden;
    }

    .segmented[data-size="sm"] {
        --zabi-segment-height: 1.625rem;
        --zabi-segment-pad: 8px;
    }

    .segmented[data-size="lg"] {
        --zabi-segment-height: 2.625rem;
        --zabi-segment-pad: 16px;
    }

    /* A finger needs 44px whatever the size says. */
    @media (pointer: coarse) {
        .segmented,
        .segmented[data-size] {
            --zabi-segment-height: 2.75rem;
        }
    }

    /* The same with a mouse, where the app asks for it (`data-touch-targets`, THEMING.md). */
    .segmented:global(:where([data-touch-targets="always"], [data-touch-targets="always"] *)),
    .segmented[data-size]:global(:where([data-touch-targets="always"], [data-touch-targets="always"] *)) {
        --zabi-segment-height: 2.75rem;
    }

    .segment {
        position: relative;
        display: flex;
        min-width: 0;
        cursor: pointer;
        -webkit-tap-highlight-color: transparent;
    }

    .segment-face {
        display: flex;
        flex: 1;
        align-items: center;
        justify-content: center;
        /* An icon moves above its label before the label has to break. */
        flex-wrap: wrap;
        gap: 0.125rem 0.5rem;
        min-width: 0;
        min-height: var(--zabi-segment-height);
        padding: 0.25rem var(--zabi-segment-pad);
        /* Nested corners: the track's radius less what lies between its edge and
           the segment, which is the track's padding and its 1px border. */
        border-radius: calc(var(--radius-control) - var(--zabi-segment-inset) - 1px);
        color: var(--zabi-segment-text);
        line-height: 1.25;
        text-align: center;
        transition:
            background-color var(--duration-base),
            color var(--duration-base);
    }

    /* A long label wraps onto a second line, and breaks inside a word only when a word alone does not fit. */
    .segment-label {
        min-width: 0;
        overflow-wrap: anywhere;
        hyphens: auto;
    }

    /* Only where a pointer can hover: after a tap, `:hover` stays on the segment until the next tap elsewhere. */
    @media (hover: hover) {
        .segment:hover input:enabled:not(:checked) + .segment-face {
            background: var(--color-surface-hover);
        }
    }

    .segment:active input:enabled:not(:checked) + .segment-face {
        background: var(--color-surface-active);
    }

    /*
     * The selected look, drawn by the segment itself: before the page hydrates,
     * and wherever the indicator cannot be measured. Neutral is a thumb: the
     * card colour with a soft shadow and an edge (the edge, held to 3:1 against
     * the track, is what tells it from the others; the fill is only a step).
     */
    input:checked + .segment-face {
        background: var(--color-segment-thumb);
        color: var(--color-segment-thumb-text);
        box-shadow:
            var(--shadow-sm),
            0 0 0 var(--zabi-segment-thumb-edge, 1px) var(--color-segment-thumb-border);
    }

    :where(.segmented[data-tone="primary"]) input:checked + .segment-face {
        background: var(--color-action-primary);
        color: var(--color-action-primary-text);
        box-shadow: none;
    }

    /* With an indicator the segment keeps only its label colour. */
    @media (forced-colors: none) {
        :where(.segmented[data-indicator="ready"]) input:checked + .segment-face {
            background: transparent;
            box-shadow: none;
        }
    }

    .segment-indicator {
        position: absolute;
        top: 0;
        left: 0;
        pointer-events: none;
        border-radius: calc(var(--radius-control) - var(--zabi-segment-inset) - 1px);
        background: var(--color-segment-thumb);
        box-shadow:
            var(--shadow-sm),
            0 0 0 var(--zabi-segment-thumb-edge, 1px) var(--color-segment-thumb-border);
    }

    .segmented[data-tone="primary"] .segment-indicator {
        background: var(--color-action-primary);
        box-shadow: none;
    }

    /* Only once the first placement is on screen: the thumb then slides and
       resizes, with no overshoot. `--zabi-segment-ease` and
       `--zabi-segment-duration`, on the host or above, change the slide alone. */
    .segmented[data-indicator-motion] .segment-indicator {
        transition:
            transform var(--zabi-segment-duration, var(--duration-moderate)) var(--zabi-segment-ease, var(--ease-standard)),
            width var(--zabi-segment-duration, var(--duration-moderate)) var(--zabi-segment-ease, var(--ease-standard)),
            height var(--zabi-segment-duration, var(--duration-moderate)) var(--zabi-segment-ease, var(--ease-standard));
    }

    /*
     * Text tone: no track, no thumb. The chosen label takes the headline colour
     * and an underline (`--zabi-segment-underline`, 2px). Before the indicator
     * is measured the face draws the underline itself; after, the indicator is
     * a 1px-wide bar that only moves (translate) and stretches (scaleX).
     */
    .segmented[data-tone="text"] {
        --zabi-segment-inset: 0px;
        --zabi-segment-pad: 8px;
        --zabi-segment-text: var(--color-body);
        border: 0;
        background: transparent;
    }

    .segmented[data-tone="text"],
    .segmented[data-tone="text"][data-size] {
        --zabi-segment-height: 2.75rem;
    }

    .segmented[data-tone="text"] .segment-face {
        border-radius: var(--radius-control);
    }

    :where(.segmented[data-tone="text"]) input:checked + .segment-face {
        background: transparent;
        color: var(--color-headline);
        box-shadow: inset 0 calc(-1 * var(--zabi-segment-underline, 2px)) 0 currentColor;
    }

    @media (forced-colors: none) {
        :where(.segmented[data-tone="text"][data-indicator="ready"]) input:checked + .segment-face {
            box-shadow: none;
        }
    }

    .segmented[data-tone="text"] .segment-indicator {
        width: 1px;
        height: var(--zabi-segment-underline, 2px);
        border-radius: 1px;
        background: var(--color-headline);
        box-shadow: none;
        transform-origin: 0 0;
        transform: translate(
                calc(var(--ind-x) * 1px),
                calc((var(--ind-y) + var(--ind-h)) * 1px - var(--zabi-segment-underline, 2px))
            )
            scaleX(var(--ind-w));
    }

    .segmented[data-tone="text"][data-indicator-motion] .segment-indicator {
        transition: transform var(--zabi-segment-duration, var(--duration-moderate)) var(--zabi-segment-ease, var(--ease-standard));
    }

    .segmented[data-tone="text"] .segment-indicator[data-disabled] {
        opacity: 0.5;
    }

    /* Forced colours keep the segment's own Highlight look below. */
    @media (forced-colors: active) {
        .segment-indicator {
            display: none;
        }
    }

    /* Same geometry as `.focus-ring`: a 2px gap, then a 2px ring. */
    input:focus-visible + .segment-face {
        box-shadow:
            0 0 0 2px var(--color-focus-ring-offset),
            0 0 0 4px var(--color-focus-ring);
    }

    .segment:has(input:disabled) {
        cursor: not-allowed;
    }

    input:disabled + .segment-face {
        opacity: 0.5;
    }

    /* A disabled neutral thumb keeps its edge at full strength, so it is still seen; only its label dims. */
    :where(.segmented[data-tone="neutral"]) input:checked:disabled + .segment-face {
        opacity: 1;
        color: color-mix(in srgb, var(--color-segment-thumb-text) 50%, transparent);
    }

    .segmented[data-tone="primary"] .segment-indicator[data-disabled] {
        opacity: 0.5;
    }

    /*
     * Forced colours paint every background with the canvas colour and drop
     * every box-shadow, which would leave the selected segment looking like
     * the others and keyboard focus with no mark. The selection takes the
     * system's own selection colours, and focus an outline, as `.focus-ring`
     * gets in app.css.
     */
    @media (forced-colors: active) {
        input:checked + .segment-face {
            forced-color-adjust: none;
            background: Highlight;
            color: HighlightText;
        }

        input:disabled + .segment-face {
            opacity: 1;
            color: GrayText;
        }

        input:checked:disabled + .segment-face {
            background: GrayText;
            color: Canvas;
        }

        /* The selected face opted out of forced colours above, so its shadow ring would come back beside the outline. */
        input:focus-visible + .segment-face {
            box-shadow: none;
            outline: 2px solid Highlight;
            outline-offset: 2px;
        }
    }

    @media (prefers-reduced-motion: reduce) {
        .segment-face,
        .segmented[data-indicator-motion] .segment-indicator {
            transition: none;
        }
    }
</style>
