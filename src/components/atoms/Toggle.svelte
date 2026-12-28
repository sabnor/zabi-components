<script lang="ts">
    import type { Snippet } from "svelte";
    import type { HTMLButtonAttributes } from "svelte/elements";
    import { generateId } from "../util/ssr-safe.js";
    import { cn } from "../util/cn.js";
    import { playHaptic, zabiPlatform } from "../util/platform.js";
    import { TOUCH_HIT_AREA } from "../util/touch-target.js";
    import { fieldDescribedBy, fieldMessageState, type FieldError, firstFieldError } from "../util/field.js";
    import FieldMessages from "./FieldMessages.svelte";

    /** Other attributes (`data-*`, `aria-*`, ...) land on the switch, which is a `<button>`. */
    type Props = Omit<
        HTMLButtonAttributes,
        "class" | "id" | "name" | "value" | "disabled" | "type" | "role" | "onclick" | "onchange" | "children"
    > & {
        /** Extra classes for the host element. */
        class?: string;
        /** Omit to auto-generate; pass to pair with an external `<label for>`. */
        id?: string;
        /** When set, a hidden input submits `value` with native forms while checked. */
        name?: string;
        value?: string;
        checked?: boolean;
        disabled?: boolean;
        loading?: boolean;
        label?: string;
        /**
         * Drawn inside the one label, between the switch and the label text,
         * as decoration for the name `label` already gives. A leading image
         * should have an empty alt: the label names the row.
         */
        leading?: Snippet;
        /**
         * A line under the label, tied to the switch with `aria-describedby`.
         * It is inside the label, so a tap on it toggles; it does not join
         * the name. It needs a `label`.
         */
        description?: string;
        /**
         * What a screen reader says for the description, when the drawn line
         * is in short forms. It takes the drawn line's place in
         * `aria-describedby`; it is not drawn.
         */
        descriptionSpoken?: string;
        /** Ids of other elements that describe the switch. The description is added after them. */
        "aria-describedby"?: string | null;
        /**
         * The switch's accessible name when there is no visible `label`. With
         * neither this, `aria-labelledby` nor `label`, it is called "Toggle".
         */
        "aria-label"?: string;
        /** The id of an element of the page that names the switch. */
        "aria-labelledby"?: string;
        /**
         * Help text under the switch, read out with it (`aria-describedby`).
         * With a `hint` or an `error` the row and the text share a wrapper,
         * which takes `class`.
         */
        hint?: string;
        /**
         * An error under the switch, announced as an alert. It marks the
         * switch invalid and is tied to it with `aria-describedby`.
         * One message, or a list, of which the first is shown; an empty list is no error.
         */
        error?: FieldError;
        onclick?: (event: MouseEvent) => void;
        onchange?: (event: { checked: boolean }) => void;
    };

    let {
        class: className = "",
        id: idProp,
        name = "",
        value = "on",
        checked = $bindable<Exclude<Props["checked"], undefined>>(),
        disabled = false,
        loading = false,
        label = "",
        leading,
        description = "",
        descriptionSpoken = "",
        "aria-describedby": describedBy,
        "aria-label": ariaLabel,
        "aria-labelledby": ariaLabelledby,
        hint = "",
        error: errorGiven = "",
        onclick,
        onchange,
        ...restProps
    }: Props = $props();

    /** The one message shown: `error`, or the first of a list. */
    const error = $derived(firstFieldError(errorGiven));

    // No fallback on a bindable prop: Svelte refuses `bind:…={undefined}` on
    // one that has a fallback (`props_invalid_value`), and a page that throws
    // while it hydrates never becomes interactive. The default is applied
    // here instead: at once, for the server and the first render, and again
    // whenever a parent hands back `undefined`.
    const applyDefaults = () => {
        if (checked === undefined) checked = false;
    };
    applyDefaults();
    $effect.pre(applyDefaults);

    const fallbackId = generateId("toggle");
    const toggleId = $derived(idProp ?? fallbackId);
    const isDisabled = $derived(disabled || loading);
    const showDescription = $derived(!!description && !!label);
    const descriptionId = $derived(`${toggleId}-description`);

    const status = $derived(fieldMessageState({ hint, error }));
    const hasFieldText = $derived(status.showMessage || status.showHint);
    // The caller's ids, then the description, the hint and the error.
    const describedByIds = $derived(
        fieldDescribedBy(
            toggleId,
            status,
            [describedBy, showDescription ? descriptionId : ""].filter(Boolean).join(" "),
        ),
    );
    // `switch` takes `aria-invalid`, as the checkbox role it comes from does.
    const invalid = $derived(status.variant === "error");

    const platform = zabiPlatform();

    function handleClick(event: MouseEvent) {
        if (isDisabled) return;
        checked = !checked;
        playHaptic(platform, "toggle");

        if (onclick) onclick(event);
        if (onchange) onchange({ checked });
    }

    const toggleButtonClasses = $derived(() => {
        const base =
            `toggle-switch focus-ring relative inline-flex w-10 h-6 flex-shrink-0 rounded-pill border-0 transition-colors duration-(--duration-moderate) ease-standard focus:outline-none focus-visible:outline-none ${TOUCH_HIT_AREA}`;
        // Forced colours drop the fills and the ring, so `app.css` draws the track
        // there as a 1px edge with the thumb in a system colour (`.toggle-switch`).
        // A disabled switch has no hover or pressed fill: `:active` still matches a disabled button.
        // The off track is a light tint whose 1px edge carries the 3:1; the
        // edge is left off when on, where the primary fill is the boundary.
        // The on fill is `--color-toggle-track-checked` (the primary fill unless an app
        // sets it), with an optional edge from `--color-toggle-track-checked-border` and
        // `--zabi-toggle-checked-border-width` (no edge by default). It wears the control veil, as a primary Button does, but
        // not when disabled (a flat, dimmed switch).
        const colorClass = checked
            ? `${isDisabled ? "" : "bg-control-gradient "}toggle-track-checked ring-toggle-track-checked bg-(color:--color-toggle-track-checked,var(--color-action-primary)) hover:bg-(color:--color-toggle-track-checked-hover,var(--color-toggle-track-checked,var(--color-action-primary-hover))) active:bg-(color:--color-toggle-track-checked-active,var(--color-toggle-track-checked-hover,var(--color-toggle-track-checked,var(--color-action-primary-active))))`
            : isDisabled
              ? "bg-(--color-toggle-track) ring-toggle-track"
              : "bg-toggle-track ring-toggle-track";
        const stateClass = isDisabled
            ? "opacity-50 cursor-not-allowed"
            : "cursor-pointer";
        return `${base} ${colorClass} ${stateClass}`;
    });

    const toggleThumbClasses = $derived(() => {
        const base =
            "toggle-switch-thumb pointer-events-none absolute top-0.5 left-0.5 w-5 h-5 rounded-pill shadow-sm transition-transform duration-(--zabi-toggle-duration,var(--duration-moderate)) ease-(--zabi-toggle-ease,var(--ease-standard)) motion-reduce:transition-none flex items-center justify-center";
        const positionClasses = checked ? "bg-toggle-thumb-checked translate-x-4" : "bg-toggle-thumb translate-x-0";
        return `${base} ${positionClasses}`;
    });
</script>

<!-- On a coarse pointer the row is 44px tall, so the switch's hit area (44px, around a
     24px switch) has room of its own: stacked 8px apart, the layer of one switch lay
     over the visible edge of the one above it and took its taps. -->
<div
    class={cn(
        // With a hint or an error the same host is a grid: the switch and the
        // label on the first row, the text under the label. The host and what
        // is in it stay the same elements, so the switch keeps focus when an
        // error comes or goes.
        hasFieldText ? "grid grid-cols-[auto_minmax(0,1fr)] gap-x-3" : "flex gap-3",
        "pointer-coarse:min-h-11",
        // With a description the row is two lines: the switch sits at the top.
        showDescription ? "items-start pointer-coarse:py-3" : "items-center",
        className,
    )}
>
    <button
        type="button"
        role="switch"
        id={toggleId}
        aria-checked={checked}
        aria-label={ariaLabel ?? (label || ariaLabelledby ? undefined : "Toggle")}
        aria-labelledby={ariaLabelledby}
        aria-describedby={describedByIds}
        aria-busy={loading ? "true" : undefined}
        disabled={isDisabled}
        onclick={handleClick}
        class={toggleButtonClasses()}
        {...restProps}
        aria-invalid={invalid ? "true" : restProps["aria-invalid"]}
    >
        <span class={toggleThumbClasses()}>
            {#if loading}
                <!-- The ring is drawn on the knob, so its colour is chosen against the
                     knob: the track colour on the grey off knob, the primary fill on
                     the white on knob. One fixed brand step was 1.5:1 on the off knob.
                     An app that sets its own knob (`--color-toggle-thumb`) sets
                     `--color-toggle-spinner` to a colour that reads on it. -->
                <span
                    class="inline-block size-3 shrink-0 animate-spin rounded-full border-2 border-current border-t-transparent motion-reduce:animate-pulse {checked
                        ? 'text-[color:var(--color-toggle-spinner,var(--color-toggle-track-checked,var(--color-action-primary)))]'
                        : 'text-[color:var(--color-toggle-spinner,var(--color-toggle-track))]'}"
                    aria-hidden="true"
                ></span>
            {/if}
        </span>
    </button>

    {#if name && checked}
        <input type="hidden" {name} {value} />
    {/if}

    {#if label || leading}
        <label
            for={toggleId}
            data-field-choice={label && !leading && !showDescription ? "" : undefined}
            class="text-sm font-medium text-label {leading
                ? 'inline-flex items-center gap-3 '
                : ''}{showDescription ? 'mt-0.5 ' : ''}{isDisabled
                ? 'cursor-not-allowed opacity-50'
                : 'cursor-pointer'}"
        >
            {#if leading}
                <span class="inline-flex shrink-0 items-center">
                    {@render leading()}
                </span>
            {/if}
            {#if showDescription}
                <span class="flex flex-col gap-1">
                    <span data-field-choice>{label}</span>
                    <!-- aria-hidden keeps it out of the name; aria-describedby still reads it,
                         or reads the spoken words in its place. -->
                    <span id={descriptionSpoken ? undefined : descriptionId} class="font-normal text-description" aria-hidden="true">
                        {description}
                    </span>
                    {#if descriptionSpoken}
                        <span id={descriptionId} hidden>{descriptionSpoken}</span>
                    {/if}
                </span>
            {:else if leading && label}
                <!-- An element of its own, so that `data-field-choice` is the words and not what leads them. -->
                <span data-field-choice>{label}</span>
            {:else}
                {label}
            {/if}
        </label>
    {/if}

    {#if hasFieldText}
        <!-- Under the label text; without a label, under the switch and as wide as the host. -->
        <div class={label || leading ? "col-start-2" : "col-span-2"}>
            <FieldMessages fieldId={toggleId} {status} {hint} gap="mt-1" />
        </div>
    {/if}
</div>
