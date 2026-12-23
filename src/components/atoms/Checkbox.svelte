<script lang="ts">
    import type { FieldError } from "../util/field.js";
    import type { Snippet } from "svelte";
    import type { HTMLInputAttributes } from "svelte/elements";
    import type { SemanticVariant } from "../types/variants.js";
    import SelectionControl from "./SelectionControl.svelte";
    import type { SelectionControlMarkProps } from "./SelectionControl.svelte";

    /**
     * Other attributes (`required`, `data-*`, `aria-*`, ...) land on the `<input>`.
     * `indeterminate` is the native mixed state, for a box that stands for a
     * partly chosen set (TableSelectAll): drawn as a dash, announced as
     * "mixed", and cleared by the browser on the next press. It is a
     * property, not a value: set it from your own state.
     *
     * The row reaches 8px past the box on every side for the hit area
     * (`p-2 -m-2`), so a Checkbox flush with the edge of a scrolling container
     * sticks out 8px there. On the end side that adds sideways scroll. The
     * table select cells move the whole reach to the start side, the one a
     * scroller cannot scroll to, with `class="[&>label]:-ms-4 [&>label]:ps-4
     * [&>label]:me-0 [&>label]:pe-0"`; do the same, or leave 8px of room, elsewhere.
     */
    type Props = Omit<
        HTMLInputAttributes,
        "class" | "id" | "name" | "value" | "disabled" | "checked" | "type" | "onchange"
    > & {
        /** Extra classes for the host element. */
        class?: string;
        id?: string;
        name?: string;
        /** What a ticked box is posted as, under `name`. Default "on", as a native checkbox without a value. */
        value?: string;
        disabled?: boolean;
        loading?: boolean;
        label?: string;
        /**
         * Drawn in place of the label text, for markup of your own: a
         * name in `<bdi translate=no>`, or words with a link in them. It is
         * inside the one `<label>`, so it names the control; `label` is not
         * needed with it. A link in it opens without ticking the box.
         */
        labelContent?: Snippet;
        defaultChecked?: boolean;
        checked?: boolean;
        onChange?: (event: Event) => void;
        onchange?: (event: Event) => void;
        /**
         * Drawn inside the one label, between the box and the label text, as
         * decoration for the name `label` already gives. A leading image
         * should have an empty alt: the label names the row.
         */
        leading?: Snippet;
        /**
         * A line under the label, tied to the box with `aria-describedby`.
         * It is inside the label, so a tap on it ticks the box; it does not
         * join the name.
         */
        description?: string;
        /**
         * What a screen reader says for the description, when the drawn line
         * is in short forms. It takes the drawn line's place in
         * `aria-describedby`; it is not drawn.
         */
        descriptionSpoken?: string;
        /**
         * Where the box sits in the row. `end` puts it after the leading, the
         * label and the description, at the far edge; the row is still one
         * label and fills the width it is given.
         */
        controlPosition?: "start" | "end";
        variant?: SemanticVariant;
        /** Status text under the control. Shown with a `success`, `warning` or `error` variant; for neutral help, use `hint`. */
        message?: string;
        /** Help text under the control, read out with it. */
        hint?: string;
        /** An error under the control. It marks the input invalid and is announced; it wins over `variant` and `message`. One message, or a list, of which the first is shown; an empty list is no error. */
        error?: FieldError;
    };

    let {
        class: className = "",
        id,
        value = "on",
        name = "",
        disabled = false,
        loading = false,
        label = "",
        labelContent,
        defaultChecked = false,
        checked = $bindable<Exclude<Props["checked"], undefined>>(),
        onChange,
        onchange,
        leading,
        description,
        descriptionSpoken,
        controlPosition = "start",
        indeterminate,
        ...restProps
    }: Props = $props();

    // No fallback on a bindable prop: Svelte refuses `bind:…={undefined}` on
    // one that has a fallback (`props_invalid_value`), and a page that throws
    // while it hydrates never becomes interactive. The default is applied
    // here instead: at once, for the server and the first render, and again
    // whenever a parent hands back `undefined`.
    const applyDefaults = () => {
        if (checked === undefined) checked = defaultChecked;
    };
    applyDefaults();
    $effect.pre(applyDefaults);
</script>

{#snippet mark(props: SelectionControlMarkProps)}
    <!-- While loading the ring stands in for the tick, so the two never overlap;
         the fill still says whether the box is checked. The ring is only in the
         DOM while busy, which is what lets it take Spinner's reduced-motion
         pulse: a pulse animates opacity and would un-hide a ring that was
         merely transparent. It is drawn in the text colour so the gap in it
         survives: a hand-written border colour class repaints all four sides. -->
    {#if props.loading}
        <span
            class="pointer-events-none absolute z-10 inline-block size-3 shrink-0 animate-spin rounded-full border-2 border-current border-t-transparent motion-reduce:animate-pulse {props.checked
                ? 'text-action-primary'
                : 'text-brand-500'}"
            aria-hidden="true"
        ></span>
    {:else}
        <svg
            class="absolute w-3 h-3 text-(color:--color-control-checked-text,var(--color-action-primary-text)) pointer-events-none z-10 opacity-0 group-has-checked/control:opacity-100"
            fill="none"
            stroke="currentColor"
            viewBox="0 0 24 24"
            aria-hidden="true"
        >
            <path
                stroke-linecap="round"
                stroke-linejoin="round"
                stroke-width="2.5"
                d="M5 13l4 4L19 7"
            />
        </svg>
        <!-- A mixed state is drawn as a dash on the filled box: a different shape
             from the tick, so it does not rest on colour. The fill covers the
             border, and forced colours restate it in app.css. Only there for a
             Checkbox that is given `indeterminate`: the prop is the supported
             way. A page that sets the native property by itself gets the
             browser's "mixed" for assistive technology but no dash. -->
        {#if indeterminate != null}
            <span
                class="selection-control-mixed pointer-events-none absolute -inset-0.5 z-10 flex items-center justify-center rounded-[inherit] bg-(color:--color-control-checked,var(--color-action-primary)) text-(color:--color-control-checked-text,var(--color-action-primary-text)) opacity-0 group-has-[input:indeterminate]/control:opacity-100"
                aria-hidden="true"
            >
                <svg class="h-3 w-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path stroke-linecap="round" stroke-width="2.5" d="M6 12h12" />
                </svg>
            </span>
        {/if}
    {/if}
{/snippet}

<SelectionControl
    type="checkbox"
    shape="square"
    {id}
    {name}
    {value}
    {label}
    {labelContent}
    {disabled}
    {loading}
    bind:checked
    {defaultChecked}
    {onChange}
    {onchange}
    {mark}
    {leading}
    {description}
    {descriptionSpoken}
    {controlPosition}
    class={className}
    {...restProps}
    {...indeterminate == null ? {} : { indeterminate }}
/>
