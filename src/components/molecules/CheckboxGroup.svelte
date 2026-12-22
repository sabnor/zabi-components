<script lang="ts">
    import type { HTMLFieldsetAttributes } from "svelte/elements";
    import { generateId } from "../util/ssr-safe.js";
    import { cn } from "../util/cn.js";
    import { toggleValue } from "../util/chip.js";
    import { fieldDescribedBy, fieldMessageState } from "../util/field.js";
    import Checkbox from "../atoms/Checkbox.svelte";
    import FieldMessages from "../atoms/FieldMessages.svelte";

    export type CheckboxGroupOption = {
        value: string;
        label: string;
        disabled?: boolean;
        description?: string;
        /** What a screen reader says for the description, in its place; it is not drawn. */
        descriptionSpoken?: string;
    };

    /** What `onchange` is called with. */
    export type CheckboxGroupChangeDetail = { value: string[] };

    /** Other attributes (`id`, `data-*`, `aria-*`, ...) land on the `<fieldset>`. */
    type Props = Omit<HTMLFieldsetAttributes, "class" | "name" | "disabled" | "onchange"> & {
        /** Extra classes for the host element. */
        class?: string;
        options: CheckboxGroupOption[];
        /**
         * The values of the ticked options, in the order they were ticked;
         * `bind:value`. `undefined` becomes the default, an empty array.
         */
        value?: string[] | undefined;
        /** What is ticked while `value` is `undefined`. */
        defaultValue?: string[] | undefined;
        /**
         * Name every box is submitted under in a form: one field per ticked
         * option, each with that option as its value. Without a name the
         * group submits nothing.
         */
        name?: string;
        /** Disables every box in the group. */
        disabled?: boolean;
        /** The group name, shown as the `<legend>`. */
        legend?: string;
        /** The same as `legend`, which wins when both are given. */
        label?: string;
        /** The group name when no legend is shown. */
        "aria-label"?: string;
        /** Help text under the options, read out with the group (`aria-describedby`). */
        hint?: string;
        /**
         * An error under the options, announced as an alert and tied to the
         * group with `aria-describedby`. Every box is marked invalid
         * (`aria-invalid`), and the fieldset has `data-invalid="true"`.
         */
        error?: string;
        /**
         * At least one option has to be ticked; the same as `min={1}`. See
         * `min` for how that is said and held.
         */
        required?: boolean;
        /**
         * The least number of options that have to be ticked. A group of
         * boxes has no role that can say "required", so the boxes say it:
         * while fewer are ticked, each one that can still be ticked is
         * required (`required` with a `name`, so the form around them does
         * not submit; `aria-required` without one). Once enough are ticked,
         * no box is. The words that explain it are the `error` or `hint`.
         */
        min?: number;
        /**
         * The most options that can be ticked. At that number the boxes that
         * are not ticked are disabled until one is unticked.
         */
        max?: number;
        /** Called with the new `value` when a person changes it. */
        onchange?: (detail: CheckboxGroupChangeDetail) => void;
    };

    let {
        class: className = "",
        options,
        defaultValue,
        value = $bindable<Props["value"]>(),
        name = "",
        disabled = false,
        legend = "",
        label = "",
        hint = "",
        error = "",
        required = false,
        min,
        max,
        onchange,
        ...restProps
    }: Props = $props();

    // No fallback on a bindable prop: Svelte refuses `bind:…={undefined}` on
    // one that has a fallback (`props_invalid_value`), and a page that throws
    // while it hydrates never becomes interactive. The default is applied
    // here instead: at once, for the server and the first render, and again
    // whenever a parent hands back `undefined`.
    const applyDefaults = () => {
        if (value === undefined) value = defaultValue ? [...defaultValue] : [];
    };
    applyDefaults();
    $effect.pre(applyDefaults);

    const fieldId = generateId("checkboxgroup");
    const legendText = $derived(legend || label);

    const status = $derived(fieldMessageState({ hint, error }));
    const hasFieldText = $derived(status.showMessage || status.showHint);
    // The caller's ids, then the hint and the error.
    const describedBy = $derived(fieldDescribedBy(fieldId, status, restProps["aria-describedby"]));
    /**
     * A `<fieldset>` is a `group`, and that role takes neither `aria-invalid`
     * nor `aria-required`. RadioGroup becomes a `radiogroup` to say them;
     * there is no such role for boxes, but the `checkbox` role takes both,
     * so here the boxes say them and the fieldset has the description.
     */
    const invalid = $derived(status.variant === "error");

    const chosen = $derived(value ?? []);
    const isChecked = (option: CheckboxGroupOption) => chosen.includes(option.value);
    /** Ticked boxes that are drawn: a value with no option is kept, and counts for nothing. */
    const count = $derived(options.filter(isChecked).length);

    const limit = (n: number | undefined) => (n !== undefined && Number.isFinite(n) ? Math.floor(n) : undefined);
    const needed = $derived(Math.max(required ? 1 : 0, limit(min) ?? 0));
    const short = $derived(count < needed);
    const most = $derived(limit(max));
    const full = $derived(most !== undefined && count >= Math.max(most, 0));

    function isOptionDisabled(option: CheckboxGroupOption): boolean {
        return disabled || !!option.disabled || (full && !isChecked(option));
    }

    /**
     * Each Checkbox is bound, so a box ticked before the page hydrated is
     * kept, and a form reset is taken in (see util/hydration.ts): both
     * arrive here, as a press does.
     */
    function take(option: CheckboxGroupOption, checked: boolean) {
        if (disabled || checked === isChecked(option)) return;
        value = toggleValue(chosen, option.value, checked);
    }
</script>

<fieldset
    class={cn("space-y-3", className)}
    aria-disabled={disabled ? "true" : undefined}
    data-invalid={invalid ? "true" : undefined}
    {...restProps}
    aria-describedby={describedBy}
>
    {#if legendText}
        <legend class="text-sm font-medium text-label mb-1">
            {legendText}
        </legend>
    {/if}

    <!-- A row reaches 8px past its box on every side for the press (see Checkbox), so 16px apart the rows meet
         and do not overlap. On a coarse pointer each row is 44px tall and has no such reach. -->
    <div class="flex flex-col gap-4 pointer-coarse:gap-2">
        {#each options as option (option.value)}
            {@const checked = isChecked(option)}
            {@const optionDisabled = isOptionDisabled(option)}
            <!-- A box that cannot be ticked is not asked for. -->
            {@const mustTick = short && !checked && !optionDisabled}
            <Checkbox
                {name}
                value={option.value}
                label={option.label}
                description={option.description}
                descriptionSpoken={option.descriptionSpoken}
                disabled={optionDisabled}
                bind:checked={() => checked, (next) => take(option, next)}
                onchange={() => onchange?.({ value: value ?? [] })}
                required={mustTick && name ? true : undefined}
                aria-required={mustTick && !name ? "true" : undefined}
                aria-invalid={invalid ? "true" : undefined}
            />
        {/each}
    </div>
    {#if hasFieldText}
        <!-- One child of the fieldset, so its `space-y-3` is the distance from the options. -->
        <div>
            <FieldMessages {fieldId} {status} {hint} gap="mt-1" />
        </div>
    {/if}
</fieldset>
