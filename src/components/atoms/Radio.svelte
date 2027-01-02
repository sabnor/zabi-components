<script lang="ts">
    import type { FieldError } from "../util/field.js";
    import type { Snippet } from "svelte";
    import type { HTMLInputAttributes } from "svelte/elements";
    import type { SemanticVariant } from "../types/variants.js";
    import SelectionControl from "./SelectionControl.svelte";
    import type { SelectionControlMarkProps } from "./SelectionControl.svelte";
    import { RADIO_CHECKED_DOT_CLASSES } from "./selection-control.styles";

    /** Other attributes (`required`, `data-*`, `aria-*`, ...) land on the `<input>`. */
    type Props = Omit<
        HTMLInputAttributes,
        "class" | "id" | "name" | "value" | "disabled" | "checked" | "type" | "onchange"
    > & {
        /** Extra classes for the host element. */
        class?: string;
        id?: string;
        /**
         * The radios with one name are a group. In Safari a checked radio has
         * no `name` while it is disabled, so that Tab reaches the others:
         * `[name=x]:checked` finds nothing, and the value in `form.elements`
         * is empty. `FormData`, validity and a reset are as elsewhere. Read
         * the choice from `checked`.
         */
        name?: string;
        value?: string;
        label?: string;
        /**
         * Drawn in place of the label text, for markup of your own: a
         * name in `<bdi translate=no>`, or words with a link in them. It is
         * inside the one `<label>`, so it names the control; `label` is not
         * needed with it. A link in it opens without ticking the box.
         */
        labelContent?: Snippet;
        disabled?: boolean;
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
         * A line under the label, tied to the radio with `aria-describedby`.
         * The label names the radio; the description does not join the name.
         */
        description?: string;
        /**
         * What a screen reader says for the description, when the drawn line
         * is in short forms. It takes the drawn line's place in
         * `aria-describedby`; it is not drawn.
         */
        descriptionSpoken?: string;
        /**
         * Where the radio sits in the row. `end` puts it after the leading,
         * the label and the description, at the far edge; the row is still
         * one label and fills the width it is given.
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
        name = "",
        value = "",
        label = "",
        labelContent,
        disabled = false,
        defaultChecked = false,
        checked = $bindable<Exclude<Props["checked"], undefined>>(),
        onChange,
        onchange,
        leading,
        description,
        descriptionSpoken,
        controlPosition = "start",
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

{#snippet mark(_props: SelectionControlMarkProps)}
    <span class={RADIO_CHECKED_DOT_CLASSES} aria-hidden="true"></span>
{/snippet}

<SelectionControl
    type="radio"
    shape="circle"
    {id}
    {name}
    {value}
    {label}
    {labelContent}
    {disabled}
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
/>

