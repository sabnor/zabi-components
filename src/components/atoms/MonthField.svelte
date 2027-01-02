<script lang="ts">
    import type { FieldError, FieldRequired } from "../util/field.js";
    import type { HTMLInputAttributes } from "svelte/elements";
    import type { SizeVariant } from "../types/variants.js";
    import type { MonthFieldStrings } from "../util/month-field.js";
    import { cn } from "../util/cn.js";
    import TemporalField from "./TemporalField.svelte";

    /**
     * A month and a year, without a day: a card that expires, the month a
     * report covers, when someone started a job. `value` is always
     * `YYYY-MM`, or `""` while empty, as `<input type="month">` writes it.
     *
     * ```svelte
     * <MonthField label="Expires" name="expires" bind:value min="2026-12" required />
     * <p>{formatMonth(value, "sv")}</p>  <!-- oktober 2026 -->
     * ```
     *
     * It looks like DateField and opens the same way: a field-shaped control
     * that shows the month written by `Intl.DateTimeFormat` ("October 2026")
     * and opens a BottomSheet, at every width, with a grid of the twelve
     * months of a year, a button to the year before and one to the year
     * after, and Clear unless the field is `required`. A press on a month
     * chooses it and closes the sheet.
     *
     * Unlike DateField it does not wait for a `locale` to do so. A native
     * month input has a picker in some browsers only (not in Firefox, nor in
     * Safari on a desktop, where it is a text field), so the library's picker
     * is the one way in, in every browser. `locale` only says which language
     * the names are in: left out, it is the page's (`<html lang>`), then the
     * browser's.
     *
     * A native `<input type="month">` is still the form control: it holds
     * the value, submits it under `name`, and takes `required`, `min` and
     * `max`. Once the page has run it is out of sight, the tab order and the
     * accessibility tree. On the server and without scripts it is what shows,
     * so the form works before and without them: a picker where the browser
     * has one, a text field for `YYYY-MM` where it does not.
     *
     * In the grid the arrows move by a month and by a row, Home and End go to
     * the ends of the row (with Ctrl: January and December), Page Up and Page
     * Down move a year (ten with Shift), and Enter or Space chooses.
     *
     * The figures are tabular (`tabular-nums`); `class="proportional-nums"` turns that off.
     *
     * Other attributes (`autocomplete`, `data-*`, `onchange`, ...) land on the
     * `<input>`.
     */
    type Props = Omit<
        HTMLInputAttributes,
        "class" | "type" | "value" | "size" | "min" | "max" | "step" | "required" | "disabled" | "readonly" | "id" | "name"
    > & {
        /** Omit to auto-generate; pair with FormField's `id` when used inside FormField. */
        id?: string;
        /**
         * The month as `YYYY-MM`, or `""` while empty. Supports `bind:value`.
         * Anything that is not a month (`2026-13`, `October`, a whole date)
         * is shown as an empty field, with no Clear, and is left as you set
         * it until a month is chosen.
         */
        value?: string;
        /** Name the value is submitted under in a form. */
        name?: string;
        label?: string;
        /**
         * The label is not drawn and stays as the field's name. Inside a
         * FormField, whose label names the field, nothing is added.
         */
        hideLabel?: boolean;
        /** Help text under the field, read out with it. */
        hint?: string;
        /** An error under the field. It marks the field invalid and is announced. One message, or a list, of which the first is shown; an empty list is no error. */
        error?: FieldError;
        /** Earliest month that can be picked, as `YYYY-MM`. Years before it cannot be reached. */
        min?: string;
        /**
         * Latest month that can be picked, as `YYYY-MM`. Years after it cannot be reached.
         * With `min` after `max` no month can be picked, and a dev build warns.
         */
        max?: string;
        /** The field has to be filled in: the native `required`. `"mark"` only says so, with `aria-required` and the asterisk on the label: no native `required`, and the app does the checking. */
        required?: FieldRequired;
        disabled?: boolean;
        /** Shows the value without letting it be changed; it is still submitted. */
        readonly?: boolean;
        /** Height, on the scale Input and Button use. At least 44px on a touch screen. Without it, that of the nearest `ZabiSizeProvider`, or `md`. */
        size?: SizeVariant;
        /** Extra classes for the `<input>`. */
        class?: string;
        /**
         * Language of the month names, as a BCP 47 tag (`sv`, `en-GB`) or a list of them. Left out,
         * it is the language of the page, then of the browser. Pass it where the page has more than
         * one language, or no `lang`.
         */
        locale?: string | string[];
        /**
         * How the value is shown, as options of `Intl.DateTimeFormat`. Default: the long month and
         * the year, "October 2026". Written in the Gregorian calendar, as the value and the grid
         * are, in every language; `calendar` here changes the field only, not the grid.
         */
        format?: Intl.DateTimeFormatOptions;
        /** Shown in the placeholder colour while the field is empty. */
        placeholder?: string;
        /** The words the field says; replace any of them to translate. */
        strings?: Partial<MonthFieldStrings>;
        /**
         * While the field is empty: the month whose year the grid opens in, as `YYYY-MM`, kept
         * within `min` and `max`. It only says where to look: nothing is chosen and `value` stays
         * empty until a month is. A value wins; left out: this year.
         */
        openAt?: string;
        /**
         * Runs with the new value when a person chooses a month in the sheet, just before
         * `onchange` listeners. Pressing Clear calls it with `""`: the person chose nothing.
         */
        onpick?: (value: string) => void;
    };

    let {
        id,
        value = $bindable<Exclude<Props["value"], undefined>>(),
        name = "",
        label = "",
        hideLabel = false,
        hint = "",
        error = "",
        min,
        max,
        required = false,
        disabled = false,
        readonly = false,
        size,
        class: className = "",
        locale,
        format,
        placeholder,
        strings,
        openAt,
        onpick,
        ...restProps
    }: Props = $props();

    // No fallback on a bindable prop: Svelte refuses `bind:…={undefined}` on
    // one that has a fallback (`props_invalid_value`), and a page that throws
    // while it hydrates never becomes interactive. The default is applied
    // here instead: at once, for the server and the first render, and again
    // whenever a parent hands back `undefined`.
    const applyDefaults = () => {
        if (value === undefined) value = "";
    };
    applyDefaults();
    $effect.pre(applyDefaults);
</script>

<TemporalField
    kind="month"
    {id}
    bind:value
    {name}
    {label}
    {hideLabel}
    {hint}
    {error}
    {min}
    {max}
    {required}
    {disabled}
    {readonly}
    {size}
    class={cn("tabular-nums", className)}
    {locale}
    {format}
    {placeholder}
    {strings}
    {openAt}
    {onpick}
    {...restProps}
/>
