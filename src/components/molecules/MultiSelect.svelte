<script lang="ts">
    import { tick } from "svelte";
    import type { HTMLInputAttributes } from "svelte/elements";
    import Check from "@lucide/svelte/icons/check";
    import X from "@lucide/svelte/icons/x";
    import type { SemanticVariant } from "../types/variants.js";
    import FieldMessages from "../atoms/FieldMessages.svelte";
    import { defaultControlSize } from "../util/control-size.js";
    import { cn } from "../util/cn.js";
    import { fieldDescribedBy, fieldMessageState, type FieldError, firstFieldError, type FieldRequired } from "../util/field.js";
    import { fieldControlEdge, fieldControlSize } from "../util/field-control.js";
    import { fitBlock, liftLayer, type BlockFit } from "../util/float.js";
    import {
        DEFAULT_MULTI_SELECT_STRINGS,
        canAdd,
        edgeIndex,
        filterOptions,
        nextIndex,
        toggleValue,
        type MultiSelectOption,
        type MultiSelectStrings,
    } from "../util/multi-select.js";
    import { mergeStrings } from "../util/ready-made-strings.js";
    import { pickerOpened } from "../util/open-picker.js";
    import { generateId } from "../util/ssr-safe.js";
    import { isGecko } from "../util/webkit.js";
    import { zabiStringsFor } from "../util/zabi-strings.js";

    /**
     * Choose several options from a list, with a search field.
     *
     * A separate component, not Combobox with a flag: Combobox is one free
     * text and one chosen suggestion from an async `search`, and closes when
     * something is chosen. A MultiSelect holds a list of values from a fixed
     * set of `options`, filters it as the person types, keeps the list open
     * while they choose, and submits one entry per value. What they share is
     * the look (the field box and sizes of Input and Select, the shared
     * messages under the field) and the way the list is drawn.
     *
     * It is a combobox (the text field) with a multiselectable listbox. The
     * chosen options are chips in front of the text field, each with a remove
     * button named "Remove Stockholm". Other attributes (`autocomplete`,
     * `data-*`, `aria-*`) land on the text field.
     *
     * Keys in the field: Arrow Down / Up open the list and move through it
     * (skipping disabled options, wrapping); Home / End go to the first / last
     * option while the list is open, and move the caret as in any text field
     * while it is closed or with Ctrl, Cmd, Shift or Alt held; Enter toggles
     * the highlighted option; so does Space, while nothing has been typed
     * (once there is text a space is part of it); Escape closes the list, and
     * then clears the text; Backspace in an empty field takes off the last
     * chip. Typing filters by label, ignoring case and accents, and
     * highlights the first match, so Enter chooses it.
     *
     * The chips are not Tab stops (ten chips would be ten stops before the
     * field): Tab goes from the previous control to the text field and on.
     * Arrow Left with the caret at the start of an empty field (Arrow Right
     * in a right-to-left page) moves into the last chip; Left and Right move
     * between chips; Right past the last chip, or Escape, goes back to the
     * field; Delete or Backspace on a chip removes it, and focus goes to the
     * next chip, else the one before, else the field. The remove buttons are
     * still real, named buttons (`tabindex="-1"`): a tap, a click and a screen
     * reader's virtual cursor reach them.
     *
     * A polite live region says which option was chosen or removed and how
     * many are chosen ("Stockholm selected, 2 selected"), including a chip
     * taken off with Backspace, and, once typing has paused, how many options
     * match ("3 results", or "No matches"). It says nothing when focus
     * arrives.
     *
     * Without scripts the chosen values are still submitted (they are hidden
     * inputs), but the list cannot be opened.
     *
     * ```svelte
     * <MultiSelect label="Cities" name="city" {options} bind:value />
     * ```
     */
    type Props = Omit<
        HTMLInputAttributes,
        | "class"
        | "size"
        | "value"
        | "type"
        | "id"
        | "name"
        | "placeholder"
        | "disabled"
        | "required"
        | "readonly"
        | "form"
        | "max"
        | "oninput"
        | "onchange"
        | "children"
        | "aria-describedby"
        | "aria-label"
    > & {
        /** The choices. */
        options: MultiSelectOption[];
        /** The values of the chosen options, in the order they were chosen. Supports `bind:value`. */
        value?: string[];
        /** Name each chosen value is submitted under in a form (one entry per value). */
        name?: string;
        /** Id of the form the field belongs to, when it is not inside it. */
        form?: string;
        id?: string;
        /** Extra classes for the root element. */
        class?: string;
        label?: string;
        /** The label is still the field's name, but not drawn. */
        hideLabel?: boolean;
        /** Shown in the text field while nothing is chosen. */
        placeholder?: string;
        /** At least one choice is needed to send the form. `"mark"` only says so, with `aria-required` and the asterisk on the label: no native `required`, and the app does the checking. */
        required?: FieldRequired;
        disabled?: boolean;
        /** Shows the choice without letting it be changed; it is still submitted. */
        readonly?: boolean;
        /** The most options that can be chosen. Choosing one more says so; taking one off is always possible. */
        max?: number;
        /** Without it, that of the nearest `ZabiSizeProvider`, or `md`. */
        size?: "sm" | "md" | "lg";
        variant?: SemanticVariant;
        message?: string;
        hint?: string;
        /** An error under the field. One message, or a list, of which the first is shown; an empty list is no error. */
        error?: FieldError;
        "aria-label"?: string;
        "aria-describedby"?: string | null;
        /** The words the field says; replace any of them to translate. */
        strings?: Partial<MultiSelectStrings>;
        /**
         * The list opens in the browser's top layer, so no transformed, animated
         * or clipping ancestor can cover or cut it. False keeps it in the page's flow.
         */
        topLayer?: boolean;
        /** After a person changed the choice, with the values now chosen. Not for a change the app makes to `value`, or a form reset. */
        onchange?: (value: string[]) => void;
    };

    let {
        options,
        value = $bindable<string[] | undefined>(),
        name = "",
        form,
        id: idProp,
        class: className = "",
        label = "",
        hideLabel = false,
        placeholder = "",
        required = false,
        disabled = false,
        readonly = false,
        max,
        size: sizeGiven,
        variant = "default",
        message = "",
        hint = "",
        error: errorGiven = "",
        "aria-label": ariaLabel,
        "aria-describedby": describedBy,
        strings,
        topLayer = true,
        onchange,
        onkeydown,
        onfocus,
        onblur,
        onclick,
        oninvalid,
        ...restProps
    }: Props = $props();

    const defaultSize = defaultControlSize();
    const size = $derived(sizeGiven ?? defaultSize());

    /** The one message shown: `error`, or the first of a list. */
    const error = $derived(firstFieldError(errorGiven));

    // No fallback on a bindable prop: Svelte refuses `bind:…={undefined}` on
    // one that has a fallback (`props_invalid_value`). The default is applied
    // here instead, for the server and again whenever a parent hands back
    // `undefined`.
    const applyDefaults = () => {
        if (value === undefined) value = [];
    };
    applyDefaults();
    $effect.pre(applyDefaults);

    const provided = zabiStringsFor("multiSelect");
    const text = $derived(mergeStrings(DEFAULT_MULTI_SELECT_STRINGS, provided(), strings));

    // svelte-ignore state_referenced_locally
    const fallbackId = generateId("multi-select");
    const inputId = $derived(idProp ?? fallbackId);
    const listId = $derived(`${inputId}-listbox`);
    const optionId = (index: number) => `${inputId}-option-${index}`;

    /** What a form reset goes back to: the choice the field was rendered with. */
    // svelte-ignore state_referenced_locally
    const initial = [...(value ?? [])];

    /** The chosen values, each once. */
    const chosen = $derived([...new Set(value ?? [])]);
    const labelOf = (v: string) => options.find((option) => option.value === v)?.label ?? v;

    let root: HTMLElement | undefined = $state();
    let input: HTMLInputElement | undefined = $state();
    let query = $state("");
    let open = $state(false);
    let active = $state(-1);
    /** What the live region says; set by an event, never by focus alone. */
    let liveText = $state("");
    let resultsTimer: ReturnType<typeof setTimeout> | undefined;
    /** How long typing must pause before the number of matches is said. */
    const RESULTS_DELAY = 500;
    $effect(() => () => clearTimeout(resultsTimer));
    function announce(message: string) {
        clearTimeout(resultsTimer);
        liveText = message;
    }
    /** A required field was sent with nothing chosen, until something is. */
    let missing = $state(false);
    /** One more than `max` was tried, until something is taken off. */
    let limitHit = $state(false);

    const editable = $derived(!disabled && !readonly);
    const filtered = $derived(filterOptions(options, query));
    const showList = $derived(open && editable && (filtered.length > 0 || query.trim() !== ""));
    /** Back closes the list before the overlay the field is in, where the app asked for that. */
    $effect(() =>
        showList
            ? pickerOpened(() => {
                  open = false;
                  active = -1;
              })
            : undefined,
    );
    const atMax = $derived(!canAdd(chosen.length, max));
    const isOff = (index: number) => !!filtered[index]?.disabled;

    $effect(() => {
        if (required !== true || disabled || readonly || chosen.length > 0) missing = false;
    });
    $effect(() => {
        if (!atMax) limitHit = false;
    });
    // An option that is no longer there cannot stay highlighted.
    $effect(() => {
        if (active >= filtered.length) active = -1;
    });

    /**
     * A form refuses to be sent, with the field's own words, when nothing is
     * chosen. The native `required` is on the text field only while that is
     * true: a field that is always required would refuse a form that has a
     * choice, because the text field itself is empty.
     */
    $effect(() => {
        input?.setCustomValidity(required === true && editable && chosen.length === 0 ? text.required : "");
    });

    /**
     * Firefox shows its message over the page until the field is typed in or
     * left. A choice is neither, and the message lay over what is under the
     * field and took the presses meant for it, the submit button's too. An
     * `input` event is what tells Firefox to look again. It does not bubble,
     * which is how `handleInput` knows it from typing.
     */
    let refused = false;
    $effect(() => {
        if (chosen.length === 0 || !refused) return;
        refused = false;
        if (isGecko()) void tick().then(() => input?.dispatchEvent(new Event("input")));
    });

    /**
     * A form reset takes the choice back to what it was rendered with. It is
     * decided in a task of its own, once the event has finished: a reset that
     * a listener cancels changes nothing, and Svelte's own reset listener
     * looks at `defaultPrevented` before the page's listeners have run.
     */
    $effect(() => {
        let timer: ReturnType<typeof setTimeout> | undefined;
        const onreset = (event: Event) => {
            if (!input || !input.form || input.form !== event.target) return;
            clearTimeout(timer);
            timer = setTimeout(() => {
                if (event.defaultPrevented) return;
                value = [...initial];
                query = "";
                open = false;
                active = -1;
                missing = false;
                limitHit = false;
            }, 0);
        };
        document.addEventListener("reset", onreset, true);
        return () => {
            document.removeEventListener("reset", onreset, true);
            clearTimeout(timer);
        };
    });

    function commit(next: string[]) {
        value = next;
        onchange?.([...next]);
    }

    function toggle(option: MultiSelectOption) {
        if (!editable || option.disabled) return;
        const has = chosen.includes(option.value);
        if (!has && !canAdd(chosen.length, max)) {
            limitHit = true;
            return;
        }
        limitHit = false;
        const next = toggleValue(chosen, option.value);
        commit(next);
        announce((has ? text.removed : text.chosen)(option.label, text.selected(next.length)));
        // The text has done its work; the list is whole again, on the option just toggled.
        query = "";
        active = options.findIndex((o) => o.value === option.value);
    }

    function removeValue(v: string) {
        if (!editable || !chosen.includes(v)) return;
        limitHit = false;
        const next = chosen.filter((c) => c !== v);
        commit(next);
        announce(text.removed(labelOf(v), text.selected(next.length)));
    }

    function removeButtons(): HTMLButtonElement[] {
        return root ? [...root.querySelectorAll<HTMLButtonElement>("button[data-multi-remove]")] : [];
    }

    /**
     * A chip taken off with the keyboard (or by assistive technology: a click
     * with `detail` 0) is gone afterwards, and focus would fall to the page:
     * it goes to the next chip's button, or the one before, or the text field.
     * A press with a pointer keeps focus where it was (the mouse down is
     * cancelled), so a phone's keyboard neither opens nor closes.
     */
    async function removeChip(v: string, at: number) {
        removeValue(v);
        await tick();
        const left = removeButtons();
        (left[Math.min(at, left.length - 1)] ?? input)?.focus();
    }

    function handleRemove(event: MouseEvent, v: string) {
        if (event.detail !== 0) {
            removeValue(v);
            return;
        }
        void removeChip(v, removeButtons().indexOf(event.currentTarget as HTMLButtonElement));
    }

    const isRtl = () => !!root && getComputedStyle(root).direction === "rtl";

    /** Keys on a chip's remove button: the chips are one place, moved through with the arrows. */
    function handleChipKeydown(event: KeyboardEvent) {
        const button = (event.target as HTMLElement).closest<HTMLButtonElement>("button[data-multi-remove]");
        if (!button || event.ctrlKey || event.metaKey || event.altKey) return;
        const buttons = removeButtons();
        const at = buttons.indexOf(button);
        const toward = isRtl() ? "ArrowRight" : "ArrowLeft";
        const away = isRtl() ? "ArrowLeft" : "ArrowRight";
        if (event.key === toward) {
            event.preventDefault();
            buttons[Math.max(at - 1, 0)]?.focus();
        } else if (event.key === away) {
            event.preventDefault();
            (buttons[at + 1] ?? input)?.focus();
        } else if (event.key === "Backspace" || event.key === "Delete") {
            event.preventDefault();
            if (chosen[at] !== undefined) void removeChip(chosen[at], at);
        } else if (event.key === "Escape") {
            event.preventDefault();
            event.stopPropagation();
            input?.focus();
        }
    }

    function handleInput(event: Event) {
        if (!event.bubbles) return;
        query = (event.target as HTMLInputElement).value;
        if (!editable) return;
        open = true;
        // The first match is highlighted, so Enter chooses it.
        active = query.trim() === "" ? -1 : edgeIndex(filtered.length, 1, isOff);
        // The number of matches is said once typing has paused, not at every key.
        announce("");
        if (query.trim() !== "") {
            resultsTimer = setTimeout(() => {
                liveText = filtered.length === 0 ? text.noResults : text.results(filtered.length);
            }, RESULTS_DELAY);
        }
    }

    function handleKeydown(event: KeyboardEvent) {
        onkeydown?.(event as KeyboardEvent & { currentTarget: EventTarget & HTMLInputElement });
        if (event.defaultPrevented || disabled) return;
        const key = event.key;
        if (key === "ArrowDown" || key === "ArrowUp") {
            if (!editable) return;
            event.preventDefault();
            const step = key === "ArrowDown" ? 1 : -1;
            if (!showList) {
                open = true;
                active = edgeIndex(filtered.length, step, isOff);
            } else {
                active = nextIndex(filtered.length, active, step, isOff);
            }
        } else if (
            (key === "Home" || key === "End") &&
            showList &&
            !event.ctrlKey &&
            !event.metaKey &&
            !event.shiftKey &&
            !event.altKey
        ) {
            event.preventDefault();
            active = edgeIndex(filtered.length, key === "Home" ? 1 : -1, isOff);
        } else if (key === "Enter") {
            if (showList && active >= 0 && filtered[active]) {
                event.preventDefault();
                toggle(filtered[active]);
            }
        } else if (key === " " && query === "") {
            if (!editable) return;
            event.preventDefault();
            if (showList && active >= 0 && filtered[active]) toggle(filtered[active]);
            else open = true;
        } else if (key === "Escape") {
            if (showList) {
                event.preventDefault();
                event.stopPropagation();
                open = false;
                active = -1;
            } else if (query !== "") {
                event.preventDefault();
                event.stopPropagation();
                query = "";
            }
        } else if (
            key === (isRtl() ? "ArrowRight" : "ArrowLeft") &&
            editable &&
            query === "" &&
            !event.ctrlKey &&
            !event.metaKey &&
            !event.shiftKey &&
            !event.altKey &&
            (event.currentTarget as HTMLInputElement).selectionStart === 0 &&
            (event.currentTarget as HTMLInputElement).selectionEnd === 0 &&
            removeButtons().length > 0
        ) {
            event.preventDefault();
            open = false;
            active = -1;
            removeButtons().at(-1)?.focus();
        } else if (key === "Backspace") {
            const el = event.currentTarget as HTMLInputElement;
            if (editable && query === "" && chosen.length > 0 && el.selectionStart === 0 && el.selectionEnd === 0) {
                event.preventDefault();
                removeValue(chosen[chosen.length - 1]);
            }
        } else if (key === "Tab") {
            open = false;
            active = -1;
        }
    }

    function handleClick(event: MouseEvent) {
        (onclick as ((event: MouseEvent) => void) | null | undefined)?.(event);
        if (event.defaultPrevented) return;
        if (editable) open = true;
    }

    function handleInvalid(event: Event) {
        (oninvalid as ((event: Event) => void) | null | undefined)?.(event);
        if (required === true && chosen.length === 0) missing = refused = true;
    }

    let leaveTimer: ReturnType<typeof setTimeout> | undefined;
    $effect(() => () => clearTimeout(leaveTimer));

    function leave() {
        announce("");
        open = false;
        active = -1;
        query = "";
    }

    function handleFocusOut(event: FocusEvent) {
        const next = event.relatedTarget as Node | null;
        // Moving between the field and a chip's button is not leaving.
        if (next && root?.contains(next)) return;
        // Another window or tab took focus; the person has not left.
        if (!next && typeof document !== "undefined" && !document.hasFocus()) return;
        if (next) {
            leave();
            return;
        }
        // No target: either a click on something that cannot take focus (the person has left), or the
        // focused chip button was removed from the page (focus is on its way to the field, and what
        // was just said must not be cleared). Looked at once the page has settled.
        clearTimeout(leaveTimer);
        leaveTimer = setTimeout(() => {
            if (!root?.contains(document.activeElement)) leave();
        }, 0);
    }

    /** A press on the box around the text, but not on the text field or a chip's button, is a press on the field. */
    function handleBoxMousedown(event: MouseEvent) {
        if (!editable) return;
        const target = event.target as HTMLElement;
        if (target === input || target.closest("button")) return;
        // Keeps focus in the field: a blur would close the list first.
        event.preventDefault();
        input?.focus();
        open = true;
    }

    let frame: HTMLElement | undefined = $state();
    let layerElement: HTMLElement | undefined = $state();
    let popup: HTMLElement | undefined = $state();
    /** Which side of the box the list opens on, and its height limit when neither has room. */
    let fit = $state<BlockFit>({ block: "bottom", maxHeight: null });

    // In the top layer (`topLayer`) the layer follows the box, the list is
    // placed in it as it is in the box's wrapper, and it opens above the box
    // when only that side has room. In the page's flow it is placed as it
    // always was: under the box.
    $effect(() => {
        if (!showList || !frame || !popup) {
            fit = { block: "bottom", maxHeight: null };
            return;
        }
        if (!topLayer || !layerElement) return;
        const panel = popup;
        const anchor = frame;
        const update = () => {
            fit = fitBlock(anchor, panel, { gap: 4 });
        };
        const layer = liftLayer(layerElement, { frame: anchor, onplace: update, watchPanel: true });
        if (!layer) return;
        update();
        return () => layer.close();
    });

    // The highlighted option stays in view as the arrows move.
    $effect(() => {
        if (!showList || active < 0) return;
        const el = typeof document !== "undefined" ? document.getElementById(optionId(active)) : null;
        el?.scrollIntoView?.({ block: "nearest" });
    });

    const status = $derived(
        fieldMessageState({
            variant: missing || error ? "error" : limitHit ? "warning" : variant,
            message: error || (missing ? text.required : limitHit && max !== undefined ? text.maxReached(max) : message),
            hint,
            error,
        }),
    );

    const SIZES = {
        // The chip is at least as tall as its 24px remove button; the box keeps the height scale.
        sm: { box: "min-h-8 px-2 py-0 pointer-coarse:min-h-11", chip: "h-6 text-xs", gap: "gap-1", input: "pointer-coarse:min-h-11" },
        md: { box: "min-h-10 px-2 py-1 pointer-coarse:min-h-11", chip: "h-7 text-sm", gap: "gap-2", input: "pointer-coarse:min-h-11 pointer-coarse:-my-1" },
        lg: { box: "min-h-12 px-3 py-1", chip: "h-8 text-sm", gap: "gap-2", input: "pointer-coarse:min-h-11 pointer-coarse:-my-1" },
    } as const;
    const sz = $derived(SIZES[size] ?? SIZES.md);
    const fieldText = $derived(fieldControlSize(size).text);

    const boxClasses = $derived(
        cn(
            "flex w-full min-w-0 cursor-text flex-wrap items-center rounded-control border bg-input text-body transition-colors duration-(--duration-base) motion-reduce:transition-none hover:bg-input-hover has-[:focus-visible]:bg-input-focus has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-focus-ring has-[:disabled]:cursor-not-allowed has-[:disabled]:bg-input-disabled has-[:disabled]:text-action-disabled-text",
            sz.box,
            sz.gap,
            fieldText,
            fieldControlEdge(status.variant),
        ),
    );
</script>

<div bind:this={root} class={cn("relative", className)} onfocusout={handleFocusOut}>
    {#if label}
        <label
            for={inputId}
            data-field-label
            class={cn(
                "mb-2 block text-sm font-medium text-label",
                required && "after:ms-1 after:text-error after:content-['*'_/_'']",
                hideLabel && "sr-only",
            )}>{label}</label
        >
    {/if}
    <div class="relative" bind:this={frame}>
        <!-- A press on the box focuses the text field: the box is not itself a control. -->
        <!-- svelte-ignore a11y_no_static_element_interactions -->
        <div class={boxClasses} onmousedown={handleBoxMousedown} data-multi-select-box>
            {#if chosen.length > 0}
                <!-- `contents`: the chips are items of the box's own wrapping row,
                so the text field goes on after the last chip when there is room
                there. A list of its own wrapped inside and took the whole width
                of the box, which pushed the field to an empty row of its own.
                `role="list"` because `display: contents` dropped a list's
                semantics in older Safari and Chromium. -->
                <!-- svelte-ignore a11y_no_noninteractive_element_interactions, a11y_no_redundant_roles -->
                <ul
                    class="contents"
                    role="list"
                    aria-label={text.chosenLabel}
                    onkeydown={handleChipKeydown}
                    data-multi-select-chips
                >
                    {#each chosen as v (v)}
                        <li
                            class={cn(
                                "inline-flex min-w-0 items-center gap-1 rounded-pill bg-chip ps-3 text-chip-text forced-colors:border pointer-coarse:min-h-11",
                                sz.chip,
                                !editable && "pe-3",
                                disabled && "opacity-60",
                            )}
                            data-multi-select-chip
                        >
                            <span class="min-w-0 truncate">{labelOf(v)}</span>
                            {#if editable}
                                <button
                                    type="button"
                                    class="focus-ring -me-0.5 inline-flex size-6 shrink-0 cursor-pointer items-center justify-center rounded-pill hover:bg-chip-hover active:bg-chip-active pointer-coarse:size-11 forced-colors:border"
                                    tabindex="-1"
                                    aria-label={text.remove(labelOf(v))}
                                    data-multi-remove
                                    onmousedown={(event) => event.preventDefault()}
                                    onclick={(event) => handleRemove(event, v)}
                                >
                                    <X size={12} aria-hidden="true" />
                                </button>
                            {/if}
                        </li>
                    {/each}
                </ul>
            {/if}
            <input
                bind:this={input}
                id={inputId}
                type="text"
                role="combobox"
                aria-haspopup="listbox"
                aria-autocomplete="list"
                aria-expanded={showList}
                aria-controls={showList ? listId : undefined}
                aria-activedescendant={showList && active >= 0 ? optionId(active) : undefined}
                aria-label={ariaLabel}
                aria-required={required ? "true" : undefined}
                aria-invalid={status.variant === "error" ? "true" : undefined}
                aria-describedby={fieldDescribedBy(inputId, status, describedBy)}
                autocomplete="off"
                autocapitalize="off"
                spellcheck="false"
                placeholder={chosen.length === 0 ? placeholder : ""}
                required={required === true && chosen.length === 0}
                {disabled}
                {readonly}
                {form}
                value={query}
                class={cn(
                    "min-w-16 flex-1 border-0 bg-transparent p-0 text-[inherit] outline-none placeholder:text-input-placeholder focus:outline-none focus-visible:outline-none disabled:cursor-not-allowed",
                    // The text field itself is the 44px touch target on a coarse pointer; the box's own padding is taken back.
                    sz.input,
                )}
                oninput={handleInput}
                onkeydown={handleKeydown}
                onclick={handleClick}
                oninvalid={handleInvalid}
                {onfocus}
                {onblur}
                {...restProps}
            />
        </div>
        {#if showList}
            <!-- The layer: display: contents until it is lifted into the top layer (util/float.ts). -->
            <div bind:this={layerElement} data-float-layer style="display: contents">
            <div
                bind:this={popup}
                class={cn(
                    // The list inside scrolls, not this box: the listbox is then the
                    // scrolling element, which the arrow keys of the field move through.
                    "absolute inset-x-0 z-20 flex max-h-64 flex-col overflow-hidden rounded-control border border-border bg-surface-overlay shadow-lg forced-colors:border-[CanvasText]!",
                    fit.block === "top" ? "bottom-full mb-1" : "top-full mt-1",
                )}
                style:max-height={fit.maxHeight !== null ? `${fit.maxHeight}px` : undefined}
                onmousedown={(event) => event.preventDefault()}
                role="presentation"
                data-multi-select-popup
                data-placement={fit.block}
            >
                <ul
                    id={listId}
                    role="listbox"
                    aria-multiselectable="true"
                    aria-label={label || ariaLabel || undefined}
                    hidden={filtered.length === 0}
                    class="m-0 min-h-0 flex-1 list-none overflow-y-auto p-0"
                >
                    {#each filtered as option, index (option.value)}
                        {@const picked = chosen.includes(option.value)}
                        {@const blocked = option.disabled || (atMax && !picked)}
                        <!-- svelte-ignore a11y_click_events_have_key_events -->
                        <li
                            id={optionId(index)}
                            role="option"
                            aria-selected={picked}
                            aria-disabled={blocked ? "true" : undefined}
                            class={cn(
                                "flex min-h-9 cursor-pointer items-center gap-2 px-3 py-2 text-sm text-headline pointer-coarse:min-h-11",
                                picked && "font-medium",
                                // Forced colours: the active option is Highlight with HighlightText, and one
                                // that cannot be chosen is GrayText. Important, because the role classes
                                // (`text-headline`) are outside the layers and would win.
                                // `forced-color-adjust-none`: Chromium paints a box of the page's colour
                                // behind text, which covered the fill behind the label. The option opts
                                // out, as the active row of CommandPalette does.
                                blocked && "cursor-not-allowed text-action-disabled-text forced-colors:text-[color:GrayText]!",
                                index === active &&
                                    "bg-surface-overlay-hover forced-color-adjust-none forced-colors:bg-[Highlight] forced-colors:text-[color:HighlightText]!",
                            )}
                            onmousedown={(event) => event.preventDefault()}
                            onclick={() => toggle(option)}
                            data-multi-select-option
                        >
                            <span class="min-w-0 flex-1 wrap-break-word">{option.label}</span>
                            {#if picked}
                                <Check size={16} class="shrink-0" aria-hidden="true" />
                            {/if}
                        </li>
                    {/each}
                </ul>
                {#if filtered.length === 0}
                    <div class="min-h-9 px-3 py-2 text-sm text-description" data-multi-select-empty>{text.noResults}</div>
                {/if}
            </div>
            </div>
        {/if}
    </div>
    <FieldMessages fieldId={inputId} {status} {hint} />
    {#if name}
        {#each chosen as v (v)}
            <input type="hidden" {name} value={v} {form} {disabled} />
        {/each}
    {/if}
    <span class="sr-only" aria-live="polite" aria-atomic="true" data-multi-select-live>{liveText}</span>
</div>
