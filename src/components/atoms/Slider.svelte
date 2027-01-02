<script lang="ts">
    import type { HTMLInputAttributes } from "svelte/elements";
    import type { SemanticVariant, SizeVariant } from "../types/variants.js";
    import { generateId } from "../util/ssr-safe.js";
    import { formFieldId, hiddenFieldName } from "../util/form-field.js";
    import { defaultControlSize } from "../util/control-size.js";
    import { cn } from "../util/cn.js";
    import { isRtl } from "../util/radio-keys.js";
    import { isWebKit } from "../util/webkit.js";

    /** Other attributes (`data-*`, `aria-*`, `list`, ...) land on the `<input>`. */
    type Props = Omit<
        HTMLInputAttributes,
        "class" | "size" | "type" | "value" | "min" | "max" | "step" | "id"
    > & {
        /** Omit to auto-generate; pair with FormField `id` when used inside FormField. */
        id?: string;
        /** Current value; supports `bind:value`. Starts at `min` when not given. */
        value?: number;
        min?: number;
        max?: number;
        step?: number;
        name?: string;
        /** Extra classes for the host element. */
        class?: string;
        label?: string;
        /**
         * The label is not drawn and stays as the field's name. Inside a
         * FormField, whose label names the field, nothing is added.
         */
        hideLabel?: boolean;
        disabled?: boolean;
        /** Height of the row, on the scale Input and Button use. Without it, that of the nearest `ZabiSizeProvider`, or `md`. */
        size?: SizeVariant;
        /** Colours the message; `error` also marks the input invalid. */
        variant?: SemanticVariant;
        /** Helper or error text below the slider. */
        message?: string;
        /** Shows the current value beside the label. */
        showValue?: boolean;
        /**
         * Turns the value into text ("40 %", "2 h"). It is what `showValue`
         * shows, and what assistive technology reads instead of the bare
         * number.
         */
        formatValue?: (value: number) => string;
        /** Native `input` event: fires while the thumb moves. */
        oninput?: (event: Event) => void;
        /** Native `change` event: fires when the thumb is released. */
        onchange?: (event: Event) => void;
    };

    let {
        id: idProp,
        min = 0,
        max = 100,
        step = 1,
        value = $bindable<Exclude<Props["value"], undefined>>(),
        name = "",
        class: className = "",
        label = "",
        hideLabel = false,
        disabled = false,
        size: sizeGiven,
        variant = "default",
        message = "",
        showValue = false,
        formatValue,
        oninput,
        onchange,
        onkeydown,
        ...restProps
    }: Props = $props();

    const defaultSize = defaultControlSize();
    const size = $derived(sizeGiven ?? defaultSize());

    // No fallback on a bindable prop: Svelte refuses `bind:…={undefined}` on
    // one that has a fallback (`props_invalid_value`), and a page that throws
    // while it hydrates never becomes interactive. The default is applied
    // here instead: at once, for the server and the first render, and again
    // whenever a parent hands back `undefined`.
    const applyDefaults = () => {
        if (value === undefined) value = min;
    };
    applyDefaults();
    $effect.pre(applyDefaults);

    const fallbackId = generateId("slider");
    const inputId = $derived(idProp ?? fallbackId);
    const labelled = formFieldId();
    const fieldName = $derived(hiddenFieldName({ label, hideLabel, id: inputId, labelled: labelled(), rest: restProps }));

    /**
     * Row heights on the shared control scale (32 / 40 / 48), so a slider
     * lines up with an Input or a Button of the same size beside it. The
     * `<input>` itself is 44px tall in the two smaller rows, pulled back in
     * with a negative margin: the whole input takes the pointer, so that is
     * the touch target, and the row does not grow for it.
     */
    const sizeClass = $derived.by(() => {
        if (size === "sm") return { box: "h-8 pointer-coarse:min-h-11", input: "h-11 -my-1.5" };
        if (size === "lg") return { box: "h-12", input: "h-12" };
        return { box: "h-10 pointer-coarse:min-h-11", input: "h-11 -my-0.5" };
    });

    /** Where the thumb sits, 0 to 1; drives the filled part of the track. */
    const ratio = $derived.by(() => {
        if (!(max > min)) return 0;
        return Math.max(0, Math.min(1, (value - min) / (max - min)));
    });

    /**
     * In a right-to-left page the thumb moves left for a larger value, and
     * Left is the key for it. WebKit draws and drags it so, and still takes
     * Left for less, which moves the thumb the wrong way.
     */
    function handleKeydown(event: KeyboardEvent & { currentTarget: EventTarget & HTMLInputElement }) {
        onkeydown?.(event);
        const input = event.currentTarget;
        const left = event.key === "ArrowLeft";
        if (!(left || event.key === "ArrowRight") || !isWebKit() || !isRtl(input)) return;
        if (event.defaultPrevented || event.altKey || event.ctrlKey || event.metaKey) return;
        event.preventDefault();
        const before = input.value;
        if (left) input.stepUp();
        else input.stepDown();
        if (input.value === before) return;
        input.dispatchEvent(new Event("input", { bubbles: true }));
        input.dispatchEvent(new Event("change", { bubbles: true }));
    }

    const valueText = $derived(formatValue ? formatValue(value) : String(value));
    const labelVisible = $derived(!!label && !hideLabel);

    // The `-text` step clears 4.5:1 on a page surface, as in Input.
    const messageClasses = $derived.by(() => {
        const base = "text-sm mt-2";
        if (variant === "error") return `text-error-text ${base}`;
        if (variant === "success") return `text-success-text ${base}`;
        if (variant === "warning") return `text-warning-text ${base}`;
        return `text-description ${base}`;
    });
</script>

{#snippet valueOutput()}
    <!-- An empty `form` keeps it out of the form around it. A reset replaces the text of an
         output that is in one (Safari), and the number shown then never moved again. -->
    <output
        for={inputId}
        form=""
        class={cn(
            "shrink-0 text-sm tabular-nums",
            disabled ? "text-action-disabled-text" : "text-description",
        )}
        data-slider-value
    >
        {valueText}
    </output>
{/snippet}

<div class={cn(className)}>
    {#if labelVisible}
        <div class="mb-2 flex items-baseline justify-between gap-3">
            <label for={inputId} data-field-label class="block text-sm font-medium text-label">{label}</label>
            {#if showValue}
                {@render valueOutput()}
            {/if}
        </div>
    {/if}
    <div class={cn("flex items-center gap-3", sizeClass.box)}>
        <!-- A native range input: keyboard, touch, right-to-left and form
        submission come with it. Only its looks are replaced, below. -->
        <input
            type="range"
            id={inputId}
            class={cn("slider min-w-0 flex-1", sizeClass.input)}
            style:--zabi-slider-ratio={ratio}
            data-size={size}
            bind:value
            {min}
            {max}
            {step}
            name={name || undefined}
            {disabled}
            {oninput}
            {onchange}
            onkeydown={handleKeydown}
            aria-valuetext={formatValue ? valueText : undefined}
            aria-invalid={variant === "error" ? "true" : undefined}
            aria-describedby={message ? `${inputId}-message` : undefined}
            {...restProps}
            aria-label={fieldName}
        />
        {#if showValue && !labelVisible}
            {@render valueOutput()}
        {/if}
    </div>
    {#if message}
        <p
            id={`${inputId}-message`}
            data-field-hint={variant === "default" ? "" : undefined}
            class={messageClasses}
            role={variant === "error" ? "alert" : undefined}
        >
            {message}
        </p>
    {/if}
</div>

<style>
    /*
     * The parts of a range input are vendor pseudo-elements, which utilities
     * cannot reach without an arbitrary variant per declaration. WebKit/Blink
     * and Gecko each get their own rules: one unknown pseudo-element in a
     * selector list drops the whole rule.
     */
    .slider {
        --zabi-slider-thumb: 1.25rem;
        --zabi-slider-track: 0.375rem;
        --zabi-slider-fill: var(--color-brand-solid);
        --zabi-slider-rest: var(--color-control-track);
        --zabi-slider-halo: 0 0 0 0 transparent;
        /* The fill ends under the centre of the thumb, which travels less
           than the full width. */
        --zabi-slider-stop: calc(
            var(--zabi-slider-ratio, 0) * (100% - var(--zabi-slider-thumb)) +
                var(--zabi-slider-thumb) / 2
        );
        -webkit-appearance: none;
        appearance: none;
        background: transparent;
        cursor: pointer;
        outline: none;
        /* A touch that starts on the slider moves the thumb; vertical scrolling stays with the page. */
        touch-action: pan-y;
    }

    .slider[data-size="sm"] {
        --zabi-slider-thumb: 1rem;
        --zabi-slider-track: 0.25rem;
    }

    .slider[data-size="lg"] {
        --zabi-slider-thumb: 1.5rem;
        --zabi-slider-track: 0.5rem;
    }

    /* Only where a pointer can hover: after a tap, `:hover` stays on the slider until the next tap elsewhere. */
    @media (hover: hover) {
        .slider:hover {
            --zabi-slider-fill: var(--color-brand-solid-hover);
            --zabi-slider-rest: var(--color-control-track-hover);
            --zabi-slider-halo: 0 0 0 4px var(--color-surface-hover);
        }
    }

    .slider:active {
        --zabi-slider-fill: var(--color-brand-solid-active);
        --zabi-slider-rest: var(--color-control-track-active);
        --zabi-slider-halo: 0 0 0 6px var(--color-surface-active);
    }

    /* Same geometry as `.focus-ring`: a 2px gap, then a 2px ring, on the thumb. */
    .slider:focus-visible {
        --zabi-slider-halo:
            0 0 0 2px var(--color-focus-ring-offset), 0 0 0 4px var(--color-focus-ring);
    }

    .slider:disabled {
        --zabi-slider-fill: var(--color-action-disabled-text);
        --zabi-slider-rest: var(--color-action-disabled);
        --zabi-slider-halo: 0 0 0 0 transparent;
        cursor: not-allowed;
    }

    /* WebKit and Blink: one track, painted in two parts. */
    .slider::-webkit-slider-runnable-track {
        height: var(--zabi-slider-track);
        border-radius: 9999px;
        background: linear-gradient(
            to right,
            var(--zabi-slider-fill) 0 var(--zabi-slider-stop),
            var(--zabi-slider-rest) var(--zabi-slider-stop) 100%
        );
    }

    .slider:dir(rtl)::-webkit-slider-runnable-track {
        background: linear-gradient(
            to left,
            var(--zabi-slider-fill) 0 var(--zabi-slider-stop),
            var(--zabi-slider-rest) var(--zabi-slider-stop) 100%
        );
    }

    .slider::-webkit-slider-thumb {
        -webkit-appearance: none;
        appearance: none;
        box-sizing: border-box;
        width: var(--zabi-slider-thumb);
        height: var(--zabi-slider-thumb);
        margin-top: calc((var(--zabi-slider-track) - var(--zabi-slider-thumb)) / 2);
        border: 2px solid var(--zabi-slider-fill);
        border-radius: 9999px;
        background: var(--color-card);
        box-shadow: var(--zabi-slider-halo);
        transition: box-shadow 150ms;
    }

    /* Gecko: the filled part is its own pseudo-element and follows the direction. */
    .slider::-moz-range-track {
        height: var(--zabi-slider-track);
        border-radius: 9999px;
        background: var(--zabi-slider-rest);
    }

    .slider::-moz-range-progress {
        height: var(--zabi-slider-track);
        border-radius: 9999px;
        background: var(--zabi-slider-fill);
    }

    .slider::-moz-range-thumb {
        box-sizing: border-box;
        width: var(--zabi-slider-thumb);
        height: var(--zabi-slider-thumb);
        border: 2px solid var(--zabi-slider-fill);
        border-radius: 9999px;
        background: var(--color-card);
        box-shadow: var(--zabi-slider-halo);
        transition: box-shadow 150ms;
    }

    /* Forced colours: the fills are gone and a gradient is not trusted to stay,
       so the filled part is `Highlight` on a `Canvas` track with a `ButtonText`
       edge, and a disabled slider is `GrayText`. The thumb keeps its ring. */
    @media (forced-colors: active) {
        .slider {
            --zabi-slider-fill: Highlight;
            --zabi-slider-rest: Canvas;
        }

        .slider:disabled {
            --zabi-slider-fill: GrayText;
            --zabi-slider-rest: Canvas;
        }

        .slider::-webkit-slider-runnable-track {
            box-sizing: border-box;
            border: 1px solid ButtonText;
        }

        .slider::-moz-range-track {
            box-sizing: border-box;
            border: 1px solid ButtonText;
        }

        .slider:disabled::-webkit-slider-runnable-track,
        .slider:disabled::-moz-range-track {
            border-color: GrayText;
        }

        .slider::-webkit-slider-thumb,
        .slider::-moz-range-thumb {
            background: Canvas;
        }
    }

    @media (prefers-reduced-motion: reduce) {
        .slider::-webkit-slider-thumb {
            transition: none;
        }

        .slider::-moz-range-thumb {
            transition: none;
        }
    }
</style>
