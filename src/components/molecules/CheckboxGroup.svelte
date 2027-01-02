<script lang="ts">
    import { onMount } from "svelte";
    import type { HTMLFieldsetAttributes } from "svelte/elements";
    import { isDevBuild } from "../util/app-shell.js";
    import {
        CHECKBOX_GROUP_STRINGS,
        repeatedValues,
        type CheckboxGroupChangeDetail,
        type CheckboxGroupOption,
        type CheckboxGroupStrings,
    } from "../util/checkbox-group.js";
    import { mergeStrings } from "../util/ready-made-strings.js";
    import { zabiStringsFor } from "../util/zabi-strings.js";
    import { generateId } from "../util/ssr-safe.js";
    import { cn } from "../util/cn.js";
    import { toggleValue } from "../util/chip.js";
    import { fieldDescribedBy, fieldMessageState, type FieldError, firstFieldError, type FieldRequired } from "../util/field.js";
    import Checkbox from "../atoms/Checkbox.svelte";
    import FieldMessages from "../atoms/FieldMessages.svelte";

    /** Other attributes (`id`, `data-*`, `aria-*`, ...) land on the `<fieldset>`. */
    type Props = Omit<HTMLFieldsetAttributes, "class" | "name" | "disabled" | "onchange"> & {
        /** Extra classes for the host element. */
        class?: string;
        /** The boxes. Each needs a `value` of its own: a dev build warns about one that two options share. */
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
         * One message, or a list, of which the first is shown; an empty list is no error.
         */
        error?: FieldError;
        /**
         * At least one option has to be ticked; the same as `min={1}`. See
         * `min` for how that is said and held.
         * `"mark"` only says so, with `aria-required` and the asterisk on the label: no native `required`, and the app does the checking.
         */
        required?: FieldRequired;
        /**
         * The least number of options that have to be ticked. A group of
         * boxes has no role that can say "required", so the boxes say it:
         * while fewer are ticked, each one that can still be ticked is
         * required (`required` with a `name`, so the form around them does
         * not submit; `aria-required` without one). Once enough are ticked,
         * no box is. The words that explain it are the `error` or `hint`.
         * In the markup of the server every such box says `aria-required`
         * and none is natively required, which would ask for all of them:
         * the browser holds the form once the page has run, and the server
         * that receives the form has to check the count itself.
         */
        min?: number;
        /**
         * The most options that can be ticked. At that number the boxes that
         * are not ticked are disabled until one is unticked, and a sentence
         * under the options says why (`strings.maxHint`).
         */
        max?: number;
        /**
         * The words the group says; replace any of them to translate.
         * `maxHint` is a function of the limit: the sentence shown while
         * `max` holds a box back. A `ZabiStringsProvider` can set them once,
         * as `checkboxGroup`.
         */
        strings?: Partial<CheckboxGroupStrings>;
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
        error: errorGiven = "",
        required = false,
        min,
        max,
        strings,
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
        if (value === undefined) value = defaultValue ? [...defaultValue] : [];
    };
    applyDefaults();
    $effect.pre(applyDefaults);

    const fieldId = generateId("checkboxgroup");
    const legendText = $derived(legend || label);

    const provided = zabiStringsFor("checkboxGroup");
    const text = $derived(mergeStrings(CHECKBOX_GROUP_STRINGS, provided(), strings));

    const chosen = $derived(value ?? []);
    const isChecked = (option: CheckboxGroupOption) => chosen.includes(option.value);
    /** Ticked boxes that are drawn: a value with no option is kept, and counts for nothing. */
    const count = $derived(options.filter(isChecked).length);

    const limit = (n: number | undefined) => (n !== undefined && Number.isFinite(n) ? Math.floor(n) : undefined);
    const needed = $derived(Math.max(required ? 1 : 0, limit(min) ?? 0));
    const short = $derived(count < needed);
    const most = $derived(limit(max));
    const full = $derived(most !== undefined && count >= Math.max(most, 0));

    /**
     * Native `required` asks for the one box it is on. The server cannot
     * take it off again when another box is ticked, so its markup would ask
     * for every box at once; it is added here, once the page has run.
     */
    let mounted = $state(false);
    onMount(() => {
        mounted = true;
    });

    // Two options with one value are ticked and unticked together. Said once per set of options.
    $effect(() => {
        if (!isDevBuild()) return;
        const repeated = repeatedValues(options);
        if (repeated.length === 0) return;
        console.warn(
            `[zabi-components] CheckboxGroup: more than one option has the value ${repeated.map((item) => JSON.stringify(item)).join(", ")}. Give each option its own \`value\`.`,
        );
    });

    /**
     * Why the rest cannot be ticked, while the limit is what stops them: not
     * when every box is ticked, or when the ones left were disabled anyway.
     * It follows the hint of the app in the same paragraph, so it is in the
     * description of the group with it.
     */
    const heldBack = $derived(
        full && !disabled && options.some((option) => !isChecked(option) && !option.disabled),
    );
    /**
     * The sentence, whatever the caller passed: `maxHint` is typed as a
     * function of the limit, but a JSON locale file or a JavaScript caller
     * can pass a plain sentence, `""` or `null`. A string is shown as it is;
     * anything else that is not a function says nothing.
     */
    function maxHintFor(limit: number): string {
        const words: unknown = text.maxHint;
        if (typeof words === "function") return words(limit) ?? "";
        return typeof words === "string" ? words : "";
    }
    const maxText = $derived(heldBack && most !== undefined ? maxHintFor(most) : "");
    const hintShown = $derived([hint, maxText].filter(Boolean).join(" "));

    const status = $derived(fieldMessageState({ hint: hintShown, error }));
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
    class={cn("min-w-auto space-y-3", className)}
    aria-disabled={disabled ? "true" : undefined}
    data-invalid={invalid ? "true" : undefined}
    {...restProps}
    aria-describedby={describedBy}
>
    {#if legendText}
        <!-- Required: the asterisk of Input, drawn by `::after` with an empty alternative text,
             so the legend and the name of the group stay the words alone. -->
        <legend data-field-label class={cn("text-sm font-medium text-label mb-1", needed > 0 && "after:ms-1 after:text-error after:content-['*'_/_'']")}>
            {legendText}
        </legend>
    {/if}

    <!-- A row reaches 8px past its box on every side for the press (see Checkbox), so 16px apart the rows meet
         and do not overlap. On a coarse pointer each row is 44px tall and has no such reach. -->
    <div class="flex flex-col gap-4 pointer-coarse:gap-2">
        <!-- Keyed by place and value: two options that share a value must not stop the list from rendering. -->
        {#each options as option, index (`${index}:${option.value}`)}
            {@const checked = isChecked(option)}
            {@const optionDisabled = isOptionDisabled(option)}
            <!-- A box that cannot be ticked is not asked for. -->
            {@const mustTick = short && !checked && !optionDisabled}
            <!-- `required="mark"`: said, and left to the app to check. -->
            {@const held = !!name && mounted && required !== "mark"}
            <Checkbox
                {name}
                value={option.value}
                label={option.label}
                description={option.description}
                descriptionSpoken={option.descriptionSpoken}
                disabled={optionDisabled}
                bind:checked={() => checked, (next) => take(option, next)}
                onchange={() => onchange?.({ value: value ?? [] })}
                required={mustTick && held ? true : undefined}
                aria-required={mustTick && !held ? "true" : undefined}
                aria-invalid={invalid ? "true" : undefined}
            />
        {/each}
    </div>
    {#if hasFieldText}
        <!-- One child of the fieldset, so its `space-y-3` is the distance from the options. -->
        <div>
            <FieldMessages {fieldId} {status} hint={hintShown} gap="mt-1" />
        </div>
    {/if}
</fieldset>
