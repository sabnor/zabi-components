<script lang="ts">
    import type { FieldError, FieldRequired } from "../util/field.js";
    import type { HTMLInputAttributes } from "svelte/elements";
    import type { SizeVariant } from "../types/variants.js";
    import type { DateFieldStrings } from "../util/temporal-field.js";
    import { cn } from "../util/cn.js";
    import TemporalField from "./TemporalField.svelte";

    /**
     * A date, picked with the device's own date picker and styled like Input.
     *
     * It is a native `<input type="date">`: an iPhone shows its wheels or
     * calendar, Android its calendar, a desktop browser its own. `value` is
     * always `YYYY-MM-DD`, or `""` while empty, whatever the field shows.
     *
     * What the field shows is the browser's decision, unless it has a
     * `locale`: without one, the date is in the format of the browser or
     * device, not of the page, and no attribute changes that. To show a date
     * as text in the page's language, use `formatDate`:
     *
     * ```svelte
     * <DateField label="Date" bind:value={date} min="2026-01-01" />
     * <p>{formatDate(date, "sv")}</p>  <!-- 6 okt. 2026 -->
     * ```
     *
     * With `locale`, the field shows the value in that language and its own
     * picker opens: a Calendar in a BottomSheet (at every width), with Clear
     * unless the field is `required`. Until the page has run, and without
     * scripts, it is the native input as above and submits as before; once
     * it has, the native input stays as the form control, out of sight, and a
     * button in its place shows the date. `picker="native"` opens the
     * platform's own picker instead. A `required` field says so to a screen
     * reader in either case: the native input does, and the button that
     * replaces it has "(required)" in its name.
     *
     * ```svelte
     * <DateField label="Datum" locale="sv" bind:value format={{ weekday: "short", day: "numeric", month: "short" }} />
     * ```
     *
     * The figures are tabular (`tabular-nums`) so a column of dates lines up; `class="proportional-nums"` turns that off.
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
        /** The date as `YYYY-MM-DD`, or `""` while empty. Supports `bind:value`. */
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
        /** Earliest date that can be picked, as `YYYY-MM-DD`. */
        min?: string;
        /** Latest date that can be picked, as `YYYY-MM-DD`. */
        max?: string;
        /** Steps between dates that can be picked, in days. */
        step?: number | "any";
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
         * Language of the field, as a BCP 47 tag (`sv`, `en-GB`) or a list of them. With it the
         * field shows the value in that language, whatever the browser's is, and opens the
         * library's own picker; see above. Left out, the field is the native input.
         */
        locale?: string | string[];
        /** With `locale`: how the value is shown, as options of `Intl.DateTimeFormat`. Default: what formatDate gives for the locale. */
        format?: Intl.DateTimeFormatOptions;
        /** With `locale`: shown in the placeholder colour while the field is empty. */
        placeholder?: string;
        /** With `locale`: `library` (default) opens the library's calendar in a sheet; `native` opens the platform's own picker. */
        picker?: "library" | "native";
        /** With `locale`: the words the field says; replace any of them to translate. */
        strings?: Partial<DateFieldStrings>;
        /**
         * With `locale`, while the field is empty: the day whose month the calendar opens in, as
         * `YYYY-MM-DD`, kept within `min` and `max`. It only says where to look: nothing is chosen
         * and `value` stays empty until a day is. A value wins; left out: today's month. Only a
         * valid `YYYY-MM-DD` is used: anything else (a month alone, a made-up date, a year above
         * 9999) is ignored and the calendar opens as if it were left out.
         */
        openAt?: string;
        /**
         * Runs with the new value when a person chooses it in the library's picker or the
         * platform's, just before `onchange` listeners, and not for a date typed into a native
         * input. Pressing Clear in the sheet (or clearing in the platform's picker) calls it with
         * `""`: the person chose nothing. Needs a `locale`: without one the field is the native
         * input, and every change is typing.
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
        step,
        required = false,
        disabled = false,
        readonly = false,
        size,
        class: className = "",
        locale,
        format,
        placeholder,
        picker = "library",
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
    kind="date"
    {id}
    bind:value
    {name}
    {label}
    {hideLabel}
    {hint}
    {error}
    {min}
    {max}
    {step}
    {required}
    {disabled}
    {readonly}
    {size}
    class={cn("tabular-nums", className)}
    {locale}
    {format}
    {placeholder}
    {picker}
    {strings}
    {openAt}
    {onpick}
    {...restProps}
/>
