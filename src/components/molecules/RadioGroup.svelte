<script lang="ts">
    import {
        RADIO_CHECKED_DOT_CLASSES,
        RADIO_GROUP_CONTROL_SHELL,
        RADIO_GROUP_OPTION_LABEL_ROW,
        RADIO_GROUP_RING_OVERLAY,
        SELECTION_CONTROL_INPUT,
    } from "../atoms/selection-control.styles";
    import { tick, type Snippet } from "svelte";
    import type { HTMLFieldsetAttributes } from "svelte/elements";
    import { generateId } from "../util/ssr-safe.js";
    import { SvelteMap } from "svelte/reactivity";
    import { cn } from "../util/cn.js";
    import { resetValueOf, groupBinding } from "../util/hydration.js";
    import { keepRadiosReachable } from "../util/radio-reach.js";
    import { fieldDescribedBy, fieldMessageState, type FieldError, firstFieldError, type FieldRequired } from "../util/field.js";
    import FieldMessages from "../atoms/FieldMessages.svelte";
    import type { RadioGroupOption, RadioGroupOptionState } from "../util/radio-group.js";

    /** Other attributes (`id`, `data-*`, `aria-*`, ...) land on the `<fieldset>`. */
    type Props = Omit<HTMLFieldsetAttributes, "class" | "name" | "disabled"> & {
        /** Extra classes for the host element. */
        class?: string;
        options: RadioGroupOption[];
        /** Selected value; `bind:value`. Use `undefined` for no selection. */
        value?: string | undefined;
        /**
         * The selection to start with when `value` is `undefined` as the
         * group is created. Applied once: it does not come back when the
         * value is set to `undefined` later, and it never replaces a choice.
         */
        defaultValue?: string | undefined;
        /**
         * Name the value is submitted under in a form. Without a name the
         * group is not part of the form around it: it submits nothing and a
         * form reset leaves it alone.
         */
        name?: string;
        disabled?: boolean;
        legend?: string;
        label?: string;
        /**
         * Draw a ring round the chosen row. Off, the filled radio alone shows
         * the choice; keyboard focus keeps its ring either way.
         */
        chosenRing?: boolean;
        /**
         * How the options are laid out. `"list"` is a column of rows.
         * `"tile"` is a wrapping grid of tiles, for a choice that is easier
         * to see than to read; the chosen tile has a 2px edge and
         * `chosenRing` does not apply.
         */
        appearance?: "list" | "tile";
        /**
         * A picture of the option. In a tile it is drawn above the label; in
         * a list, between the radio and the label. It is decoration and is
         * hidden from assistive technology: the option's `label` stays its
         * name and `description` still describes it.
         */
        optionVisual?: Snippet<[RadioGroupOption, RadioGroupOptionState]>;
        /**
         * Tiles only: a fixed number of equal columns, in place of as many as
         * fit at `tileMinWidth`. Three fit a 360px screen where the default
         * makes two.
         */
        columns?: number;
        /** Tiles only: the narrowest a tile gets before the grid drops a column (any CSS length). */
        tileMinWidth?: string;
        /**
         * Tiles only. `"column"`: the picture above the label, centred.
         * `"row"`: the picture beside the text, which starts at the inline
         * start, for a wide tile with a picture and a description.
         */
        tileLayout?: "column" | "row";
        /** Help text under the options, read out with the group (`aria-describedby`). */
        hint?: string;
        /**
         * An error under the options, announced as an alert. It marks the
         * group invalid and is tied to it with `aria-describedby`.
         * One message, or a list, of which the first is shown; an empty list is no error.
         */
        error?: FieldError;
        /**
         * One of the options has to be chosen. Said by the group
         * (`aria-required`); with a `name`, the radios are `required` too, so
         * the form around them does not submit without a choice.
         * `"mark"` only says so, with `aria-required` and the asterisk on the label: no native `required`, and the app does the checking.
         */
        required?: FieldRequired;
    };

    let {
        class: className = "",
        options,
        defaultValue,
        value = $bindable(),
        name: nameProp,
        disabled = false,
        legend = "",
        label = "",
        chosenRing = true,
        appearance = "list",
        optionVisual,
        columns,
        tileMinWidth,
        tileLayout = "column",
        hint = "",
        error: errorGiven = "",
        required = false,
        ...restProps
    }: Props = $props();

    /** The one message shown: `error`, or the first of a list. */
    const error = $derived(firstFieldError(errorGiven));

    // No fallback on the bindable prop: with one, `bind:value={undefined}`
    // (which the prop's own documentation names as "no selection") throws
    // `props_invalid_value` and the page never hydrates. The default is
    // applied once, here, so the server renders it too. A choice made in the
    // server markup before hydration is taken in after this and wins.
    (() => {
        if (value === undefined && defaultValue !== undefined) value = defaultValue;
    })();

    /**
     * The radios always share a name, the caller's or one made here: without
     * one they are not a group to the browser. With a name made here they are
     * kept out of any form around them (`form` names a form that does not
     * exist): it used to be submitted as `radiogroup-…`, a field nobody named.
     */
    const fallbackName = generateId("radiogroup");
    const groupName = $derived(nameProp || fallbackName);
    const legendText = $derived(legend || label);

    const status = $derived(fieldMessageState({ hint, error }));
    const hasFieldText = $derived(status.showMessage || status.showHint);
    // The caller's ids, then the hint and the error.
    const describedBy = $derived(fieldDescribedBy(fallbackName, status, restProps["aria-describedby"]));
    /**
     * A `<fieldset>` is a `group`, and that role takes neither `aria-invalid`
     * nor `aria-required`. `radiogroup` takes both and is a role a fieldset
     * may have, so the fieldset is one while it has an error or is required,
     * and only then: without them it is the plain fieldset it always was.
     */
    const invalid = $derived(status.variant === "error");
    const groupRole = $derived(invalid || required ? "radiogroup" : undefined);
    // Without a name the radios belong to no form (see `fallbackName`), and there is nothing to hold back.
    const nativeRequired = $derived(required === true && !!nameProp ? true : undefined);

    const enabledOptions = $derived.by(() =>
        options.filter((o: RadioGroupOption) => !disabled && !o.disabled),
    );

    const fallbackValue = $derived.by(() => enabledOptions[0]?.value ?? "");

    /** False if controlled `value` is set but missing from `options` (stale); roving tabindex then follows first enabled instead. */
    const valueMatchesOption = $derived(
        value === undefined ||
            value === "" ||
            options.some((o: RadioGroupOption) => o.value === value),
    );

    function isOptionDisabled(option: RadioGroupOption): boolean {
        return disabled || !!option.disabled;
    }

    /** `unavailable`, without `disabled`: it cannot be chosen, and can still have focus (see Button). */
    function isOptionHeld(option: RadioGroupOption): boolean {
        return !!option.unavailable && !isOptionDisabled(option);
    }

    /** A press on a held option, or Space: cancelled, the browser puts the earlier choice back and reports no change. */
    function handleOptionClick(event: MouseEvent, option: RadioGroupOption) {
        if (isOptionHeld(option)) event.preventDefault();
    }

    /**
     * The held option that has focus. It is the Tab stop of the group while
     * it has: with the chosen one as a second, Tab went there instead of
     * leaving the group.
     */
    let focusedValue = $state<string>();
    const heldFocus = $derived(options.find((o) => o.value === focusedValue && isOptionHeld(o))?.value);

    function tabIndexFor(option: RadioGroupOption): number {
        if (isOptionDisabled(option)) return -1;
        if (heldFocus !== undefined) return option.value === heldFocus ? 0 : -1;
        if (
            value !== undefined &&
            value !== "" &&
            valueMatchesOption &&
            // A chosen option that is disabled cannot have focus: the first that can stands in for it.
            enabledOptions.some((o) => o.value === value)
        ) {
            return option.value === value ? 0 : -1;
        }
        return option.value === fallbackValue ? 0 : -1;
    }

    const elementsByValue = new SvelteMap<string, HTMLInputElement>();

    /**
     * The radios are bound, so an option picked before the page hydrated is
     * kept: Svelte's binding hands it over here instead of overwriting it
     * (see util/hydration.ts). A form reset empties the selection, as it empties
     * a bound native input.
     */
    const chosen = groupBinding<string>(
        () => value,
        (next) => {
            // One picked before the page hydrated, when nothing held it back yet.
            if (next !== value && options.some((option) => option.value === next && isOptionHeld(option))) {
                void tick().then(showChoice);
                return;
            }
            if (!disabled) value = next;
        },
        () => {
            if (!disabled) value = resetValueOf<string>(elementsByValue.values());
        },
    );

    /**
     * While no radio that can have focus is checked, Chromium remembers the
     * one of the group that had it last and lets Tab go to that one alone. If
     * that is not the Tab stop, or it is disabled by now, Tab skips the whole
     * group. A radio that leaves the group and comes back, by its name, is
     * forgotten. Read after the page is updated: whatever changed, the
     * options, the choice or focus, one Tab stop is left.
     */
    let lastFocused: HTMLInputElement | undefined;
    $effect(() => {
        void [value, options, disabled, focusedValue];
        const focused = [...elementsByValue].find(([, node]) => node === document.activeElement);
        if (focused && !focused[1].disabled) {
            lastFocused = focused[1];
            focusedValue = focused[0];
            return;
        }
        // A radio that is disabled or removed while it has focus reports no blur.
        if (focusedValue !== undefined) focusedValue = undefined;
        else if (lastFocused && (lastFocused.disabled || lastFocused.tabIndex !== 0)) {
            const { name } = lastFocused;
            lastFocused.name = "";
            lastFocused.name = name;
            lastFocused = undefined;
        }
    });

    // A chosen option that is disabled: in Safari the others would be out of reach of the keyboard.
    $effect(() => {
        void [value, options, disabled];
        keepRadiosReachable(elementsByValue.values(), groupName, nativeRequired === true);
    });

    /** The radios as `value` has it, after a pick that was not taken: `value` did not change, so nothing else redraws them. */
    function showChoice() {
        for (const [key, node] of elementsByValue) node.checked = key === value;
    }

    function registerRadio(valueKey: string) {
        return (node: HTMLInputElement) => {
            elementsByValue.set(valueKey, node);
            return () => {
                elementsByValue.delete(valueKey);
            };
        };
    }

    function focusValue(nextValue: string) {
        const el = elementsByValue.get(nextValue);
        el?.focus();
    }

    /** Focus goes to the option, and the choice with it, unless the option is held. */
    function moveTo(option: RadioGroupOption) {
        if (!isOptionHeld(option)) value = option.value;
        focusValue(option.value);
    }

    function moveSelection(delta: number) {
        const enabled = enabledOptions;
        if (enabled.length === 0) return;

        // From the chosen option, which is where focus is; or from a held one that has focus.
        const focusedHeld = enabled.findIndex(
            (o) => isOptionHeld(o) && elementsByValue.get(o.value) === document.activeElement,
        );
        const rawIndex = focusedHeld !== -1 ? focusedHeld : enabled.findIndex((o) => o.value === value);
        const currentIndex =
            rawIndex === -1
                ? delta > 0
                    ? -1
                    : enabled.length
                : rawIndex;
        const nextIndex =
            (currentIndex + delta + enabled.length) % enabled.length;
        const next = enabled[nextIndex];
        if (!next) return;
        moveTo(next);
    }

    function handleKeydown(event: KeyboardEvent) {
        const key = event.key;
        if (
            key !== "ArrowRight" &&
            key !== "ArrowDown" &&
            key !== "ArrowLeft" &&
            key !== "ArrowUp" &&
            key !== "Home" &&
            key !== "End"
        ) {
            return;
        }

        const enabled = enabledOptions;
        if (enabled.length === 0) return;

        event.preventDefault();
        if (key === "ArrowRight" || key === "ArrowDown") {
            moveSelection(1);
        } else if (key === "ArrowLeft" || key === "ArrowUp") {
            moveSelection(-1);
        } else if (key === "Home") {
            moveTo(enabled[0]);
        } else if (key === "End") {
            moveTo(enabled[enabled.length - 1]);
        }
    }

    const optionLabelWrapperClasses = RADIO_GROUP_OPTION_LABEL_ROW;

    const radioControlShellClasses = RADIO_GROUP_CONTROL_SHELL;

    const radioRingOverlayClasses = RADIO_GROUP_RING_OVERLAY;

    const tile = $derived(appearance === "tile");

    // The tile's edge is a 1px border plus a 2px inset outline when chosen (no
    // layout shift); keyboard focus is the library ring, a box-shadow.
    const tileClasses =
        "tile relative flex flex-col items-center justify-center gap-2 p-3 text-center rounded-control border border-control-border bg-card cursor-pointer transition-colors duration-(--duration-base) not-has-[:disabled]:hover:bg-surface-hover not-has-[:disabled]:active:bg-surface-active has-[:checked]:border-action-primary has-[:checked]:outline-2 has-[:checked]:-outline-offset-1 has-[:checked]:outline-action-primary forced-colors:has-[:checked]:border-[Highlight] forced-colors:has-[:checked]:outline-[Highlight] has-[:focus-visible]:shadow-[0_0_0_2px_var(--color-focus-ring-offset),0_0_0_4px_var(--color-focus-ring)] has-[:disabled]:opacity-50 has-[:disabled]:cursor-not-allowed";
    /**
     * A held option is dimmed part by part, so the description, with the
     * reason, stays readable. It has none of the hover and pressed looks: the
     * row leaves out `group`, which those of the radio hang on.
     * The dimming makes a layer of the radio and one of the text after it, so the
     * radio is lifted on touch for its 44px area to stay on top. `isolate` keeps
     * that lift inside the row: without it the radio lay over a later sticky bar.
     */
    /** The picture of `optionVisual`: the child of the row that is hidden from assistive technology. */
    const HELD_VISUAL = "*:aria-hidden:opacity-50";
    const HELD_ROW = optionLabelWrapperClasses.split(" ").filter((name) => name !== "group").join(" ") + ` option-held isolate cursor-not-allowed ${HELD_VISUAL}`;
    const HELD_TILE = tileClasses.split(" ").filter((name) => !/:(hover|active):|^cursor-/.test(name)).join(" ") + ` cursor-not-allowed ${HELD_VISUAL}`;
    const HELD_RADIO = "opacity-50 pointer-coarse:z-10 forced-colors:opacity-100 forced-colors:border-[color:GrayText]!";
    const HELD_LABEL = "opacity-50 forced-colors:opacity-100 forced-colors:text-[color:GrayText]!";
    const tileGridClasses = "tile-grid grid gap-3";
    const rowTile = $derived(tile && tileLayout === "row");
    const gridStyle = $derived(
        tile
            ? [
                  columns && columns > 0 ? `--zabi-tile-columns: ${Math.floor(columns)}` : "",
                  tileMinWidth ? `--zabi-tile-min: ${tileMinWidth}` : "",
              ]
                  .filter(Boolean)
                  .join("; ") || undefined
            : undefined,
    );
</script>

<fieldset
    class={cn("space-y-3", className)}
    aria-disabled={disabled ? "true" : undefined}
    role={groupRole}
    aria-required={required ? "true" : undefined}
    onkeydown={handleKeydown}
    {...restProps}
    aria-describedby={describedBy}
    aria-invalid={invalid ? "true" : restProps["aria-invalid"]}
>
    {#if legendText}
        <!-- Required: the asterisk of Input, drawn by `::after` with an empty alternative text,
             so the legend and the name of the group stay the words alone. -->
        <legend data-field-label class={cn("text-sm font-medium text-label mb-1", required && "after:ms-1 after:text-error after:content-['*'_/_'']")}>
            {legendText}
        </legend>
    {/if}

    <div class={tile ? tileGridClasses : "space-y-3"} style={gridStyle}>
        {#each options as option, index (option.value)}
            {@const optionDisabled = isOptionDisabled(option)}
            {@const held = isOptionHeld(option)}
            {@const descriptionId = option.description ? `${fallbackName}-${index}-description` : undefined}
            {@const state = { checked: value === option.value, disabled: optionDisabled }}
            <!-- A one-line row is centred in its height; with a description the radio stays at the top, by the label. -->
            <label
                class={tile
                    ? cn(held ? HELD_TILE : tileClasses, rowTile && "tile-row")
                    : cn(
                          held ? HELD_ROW : optionLabelWrapperClasses,
                          !option.description && "items-center",
                          !chosenRing && "selection-control-option-row-quiet",
                      )}
            >
                {#if tile}
                    <input
                        type="radio"
                        name={groupName}
                        form={nameProp ? undefined : groupName}
                        value={option.value}
                        bind:group={chosen.value}
                        disabled={optionDisabled}
                        aria-disabled={held ? "true" : undefined}
                        onclick={(event) => handleOptionClick(event, option)}
                        onfocus={() => (focusedValue = option.value)}
                        onblur={() => (focusedValue = undefined)}
                        tabindex={tabIndexFor(option)}
                        aria-describedby={descriptionId}
                        required={nativeRequired}
                        class="sr-only"
                        {@attach registerRadio(option.value)}
                    />
                    {#if optionVisual}
                        <span class="flex shrink-0 items-center justify-center" aria-hidden="true">
                            {@render optionVisual(option, state)}
                        </span>
                    {/if}
                    <!-- The chosen mark besides the edge and the fill: a check, so the choice does not rest on colour. -->
                    <span class="tile-badge" aria-hidden="true">
                        <svg viewBox="0 0 16 16" width="12" height="12" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><path d="M3.5 8.5l3 3 6-7" /></svg>
                    </span>
                {:else}
                    <span class={cn(radioControlShellClasses, !option.description && "mt-0", held && HELD_RADIO)}>
                        <input
                            type="radio"
                            name={groupName}
                            form={nameProp ? undefined : groupName}
                            value={option.value}
                            bind:group={chosen.value}
                            disabled={optionDisabled}
                            aria-disabled={held ? "true" : undefined}
                            onclick={(event) => handleOptionClick(event, option)}
                            onfocus={() => (focusedValue = option.value)}
                            onblur={() => (focusedValue = undefined)}
                            tabindex={tabIndexFor(option)}
                            aria-describedby={descriptionId}
                            required={nativeRequired}
                            class={held ? cn(SELECTION_CONTROL_INPUT, "cursor-not-allowed") : SELECTION_CONTROL_INPUT}
                            {@attach registerRadio(option.value)}
                        />
                        <span class={radioRingOverlayClasses}></span>
                        <span class={RADIO_CHECKED_DOT_CLASSES} aria-hidden="true"></span>
                    </span>
                    {#if optionVisual}
                        <span class="flex shrink-0 items-center justify-center" aria-hidden="true">
                            {@render optionVisual(option, state)}
                        </span>
                    {/if}
                {/if}
                <span class={cn("flex flex-col gap-1", tile && !rowTile && "items-center")}>
                    {#if held}
                        <span class="text-sm font-medium text-label {HELD_LABEL}" data-field-choice>{option.label}</span>
                    {:else}
                        <span class="text-sm font-medium text-label" data-field-choice>
                            {option.label}
                        </span>
                    {/if}
                    {#if option.description}
                        <!-- aria-hidden keeps it out of the name; aria-describedby still reads it,
                             or reads the spoken words in its place. -->
                        <span
                            id={option.descriptionSpoken ? undefined : descriptionId}
                            class="text-sm text-description"
                            aria-hidden="true"
                        >
                            {option.description}
                        </span>
                        {#if option.descriptionSpoken}
                            <span id={descriptionId} hidden>{option.descriptionSpoken}</span>
                        {/if}
                    {/if}
                </span>
            </label>
        {/each}
    </div>
    {#if hasFieldText}
        <!-- One child of the fieldset, so its `space-y-3` is the distance from the options. -->
        <div>
            <FieldMessages fieldId={fallbackName} {status} {hint} gap="mt-1" />
        </div>
    {/if}
</fieldset>

<style>
    /*
     * Tiles. `--zabi-tile-columns` (from `columns`) and `--zabi-tile-min` (from
     * `tileMinWidth`) size the grid; `--zabi-tile-selected-bg` is the chosen
     * tile's fill and `--zabi-tile-badge-size` its check badge, both settable
     * on the group or above.
     */
    .tile-grid {
        grid-template-columns: repeat(
            var(--zabi-tile-columns, auto-fill),
            minmax(var(--zabi-tile-columns-min, var(--zabi-tile-min, 7rem)), 1fr)
        );
    }

    /* A fixed column count must not be held up by the minimum width. */
    .tile-grid[style*="--zabi-tile-columns"] {
        --zabi-tile-columns-min: 0px;
    }

    .tile:has(input:checked) {
        background: var(
            --zabi-tile-selected-bg,
            color-mix(in srgb, var(--color-action-primary) 10%, var(--color-card))
        );
    }

    .tile-row {
        flex-direction: row;
        justify-content: flex-start;
        gap: 0.75rem;
        text-align: start;
        /* Room for the badge at the end. */
        padding-inline-end: calc(var(--zabi-tile-badge-size, 1.25rem) + 1rem);
    }

    /* A held row in the list: no hover or pressed fill. */
    .option-held:active {
        background: transparent;
    }

    @media (hover: hover) {
        .option-held:hover {
            background: transparent;
        }
    }

    .tile-badge {
        position: absolute;
        inset-block-start: 0.375rem;
        inset-inline-end: 0.375rem;
        display: flex;
        align-items: center;
        justify-content: center;
        width: var(--zabi-tile-badge-size, 1.25rem);
        height: var(--zabi-tile-badge-size, 1.25rem);
        border-radius: 9999px;
        background: var(--color-action-primary);
        color: var(--color-action-primary-text);
        opacity: 0;
        transform: scale(0.8);
        transition:
            opacity var(--duration-base),
            transform var(--duration-base) var(--ease-standard);
        pointer-events: none;
    }

    .tile:has(input:checked) .tile-badge {
        opacity: 1;
        transform: scale(1);
    }

    @media (forced-colors: active) {
        .tile-badge {
            forced-color-adjust: none;
            background: Highlight;
            color: HighlightText;
        }
    }

    @media (prefers-reduced-motion: reduce) {
        .tile-badge {
            transition: none;
        }
    }
</style>
