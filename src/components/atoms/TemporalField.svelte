<script module lang="ts">
    /**
     * Remembered for the page's life: the platform's own picker refused to
     * open (or is not there), so a field that wanted it shows its native input.
     */
    let nativePickerFailed = false;
</script>

<script lang="ts">
    import type { FieldError, FieldRequired } from "../util/field.js";
    import CalendarIcon from "@lucide/svelte/icons/calendar";
    import Clock from "@lucide/svelte/icons/clock";
    import { onMount, tick } from "svelte";
    import type { SizeVariant } from "../types/variants.js";
    import { cn } from "../util/cn.js";
    import { clampDate, formatDate, formatMonth, formatTime, isIsoDate, isIsoMonth, monthOf, parseIsoMonth, todayIso } from "../util/date.js";
    import { MONTH_FIELD_STRINGS, clampMonth, monthBound, thisMonthIso, type MonthFieldStrings } from "../util/month-field.js";
    import { isDevBuild } from "../util/app-shell.js";
    import { mergeStrings } from "../util/ready-made-strings.js";
    import { pickerOpened } from "../util/open-picker.js";
    import { generateId } from "../util/ssr-safe.js";
    import { formFieldId, hiddenFieldName } from "../util/form-field.js";
    import {
        DATE_FIELD_STRINGS,
        TIME_FIELD_STRINGS,
        hasLocale,
        hourChoices,
        minuteChoices,
        minuteStep,
        openingTime,
        parseHourMinute,
        stepFitsLibraryPicker,
        timeInRange,
        type DateFieldStrings,
        type TimeFieldStrings,
    } from "../util/temporal-field.js";
    import { zabiStringsFor } from "../util/zabi-strings.js";
    import BottomSheet from "../molecules/BottomSheet.svelte";
    import Calendar from "../molecules/Calendar.svelte";
    import Button from "./Button.svelte";
    import Input from "./Input.svelte";
    import MonthGrid from "./MonthGrid.svelte";
    import PickerField from "./PickerField.svelte";
    import TimeColumn from "./TimeColumn.svelte";

    /**
     * What DateField, TimeField and MonthField share. Internal: it is not
     * exported from the package, and its props are those of the three fields.
     *
     * Without `locale` it is an `Input` with a native `type`, so the box, the
     * sizes, the label, the hint and the error message are Input's own and
     * cannot drift from it. What is added here is only what a native date or
     * time input needs to look like one: see the classes and the style block
     * below.
     *
     * With `locale`, the same on the server and until the page has run: the
     * native input, which works and submits without scripts. Once mounted the
     * native input stays as the form control, out of sight, the tab order and
     * the accessibility tree, and a field-shaped button (PickerField) takes
     * its place: it shows the value written by `Intl.DateTimeFormat` and opens
     * the library's picker in a BottomSheet (a Calendar; two columns for a
     * time), or, with `picker="native"`, the platform's own.
     *
     * `required`: the native input says it itself while it is the control
     * (the server, the first render, no locale, a platform picker that is not
     * there). Once the PickerField has taken its place the input is out of
     * the accessibility tree, so the PickerField says it: it is a combobox
     * and has `aria-required`. Never both. The same asterisk as Input's is
     * drawn on the label. An `error` is `aria-invalid` on it in the same way.
     *
     * `onpick` is the hook for "a person chose this", as distinct from typing:
     * it runs, with the new value, for a change made in the library's picker
     * or the platform's, and not for a change typed into a native input
     * (where a date passes through years such as 0002 on its way to 2026). It
     * runs just before `onchange` listeners, for the same event.
     *
     * `kind="month"` is the one kind that does not wait for a `locale`: a
     * native month input has no picker in Firefox or in Safari on a desktop,
     * where it is a text field, so the button and the library's picker (a
     * grid of months in the sheet) take its place as soon as the page has
     * run, in every browser. Without a `locale` the names are in the page's
     * language, then the browser's. On the server and without scripts it is
     * the native input, with a `pattern` for the browsers that show it as
     * text. It has no `picker="native"`.
     */
    interface Props {
        kind: "date" | "time" | "month";
        id?: string;
        value?: string;
        name?: string;
        label?: string;
        hideLabel?: boolean;
        hint?: string;
        /** An error under the field. One message, or a list, of which the first is shown; an empty list is no error. */
        error?: FieldError;
        min?: string;
        max?: string;
        step?: number | "any";
        /** The field has to be filled in: the native `required`. `"mark"` only says so, with `aria-required` and the asterisk on the label: no native `required`, and the app does the checking. */
        required?: FieldRequired;
        disabled?: boolean;
        readonly?: boolean;
        size?: SizeVariant;
        class?: string;
        locale?: string | string[];
        format?: Intl.DateTimeFormatOptions;
        placeholder?: string;
        picker?: "library" | "native";
        strings?: Partial<DateFieldStrings> | Partial<TimeFieldStrings> | Partial<MonthFieldStrings>;
        openAt?: string;
        onpick?: (value: string) => void;
        "aria-describedby"?: string | null;
    }

    let {
        kind,
        id: idProp,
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
        placeholder = "",
        picker = "library",
        strings,
        openAt,
        onpick,
        "aria-describedby": describedBy,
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

    /** The words of a provider above, then this field's own. */
    const dateProvided = zabiStringsFor("dateField");
    const timeProvided = zabiStringsFor("timeField");
    const monthProvided = zabiStringsFor("monthField");
    const dateText = $derived(mergeStrings(DATE_FIELD_STRINGS, dateProvided(), strings as Partial<DateFieldStrings>));
    const timeText = $derived(mergeStrings(TIME_FIELD_STRINGS, timeProvided(), strings as Partial<TimeFieldStrings>));
    const monthText = $derived(mergeStrings(MONTH_FIELD_STRINGS, monthProvided(), strings as Partial<MonthFieldStrings>));

    /** A month field has the library's picker with or without a `locale`; the other two only with one. */
    // svelte-ignore state_referenced_locally
    const isMonth = kind === "month";

    // The id of the field. Only a field with a locale needs to know it: the
    // native input and the button must not share one once the button is in.
    // svelte-ignore state_referenced_locally
    const ownId = isMonth || hasLocale(locale) ? generateId("input") : undefined;
    /** The sheet's id. An open combobox has to say what it opened (`aria-controls`). */
    const sheetId = generateId("picker-sheet");
    const baseId = $derived(idProp ?? ownId);

    let root: HTMLDivElement | undefined = $state();
    let trigger = $state<HTMLButtonElement | HTMLAnchorElement | null>(null);

    /** True once the page has run. The server and the first render never are. */
    let mounted = $state(false);
    let supportsNativePicker = $state(false);
    let sessionBroken = $state(false);
    /** This field's native input was put back in sight: the platform's picker would not open. */
    let unhidden = $state(false);
    let isOpen = $state(false);
    /** The page's or the browser's language, known once mounted: what a month field without a `locale` is written in. */
    let detectedLocale = $state<string | undefined>(undefined);

    onMount(() => {
        if (isMonth) detectedLocale = document.documentElement.lang || navigator.language || undefined;
        supportsNativePicker = typeof HTMLInputElement !== "undefined" && typeof HTMLInputElement.prototype.showPicker === "function";
        sessionBroken = nativePickerFailed;
        mounted = true;
    });

    /** `library`, unless the app asked for the platform's, or the library's picker cannot serve this `step`. */
    const effectivePicker = $derived(
        !isMonth && (picker === "native" || (kind === "time" && !stepFitsLibraryPicker(step))) ? "native" : "library",
    );
    const enhanced = $derived(
        mounted &&
            (isMonth || hasLocale(locale)) &&
            !unhidden &&
            (effectivePicker === "library" || (supportsNativePicker && !sessionBroken)),
    );

    // A `min` after `max` leaves no month to choose: said once in a dev build.
    $effect(() => {
        if (!isMonth || !isDevBuild()) return;
        const lower = monthBound(min);
        const upper = monthBound(max);
        if (!lower || !upper || lower <= upper) return;
        console.warn(
            `[zabi-components] MonthField: \`min\` (${lower}) is after \`max\` (${upper}), so no month can be chosen.`,
        );
    });

    /** The language a month field is written in: its `locale`, else the page's. */
    const monthLocale = $derived(hasLocale(locale) ? locale : detectedLocale);

    /**
     * Whether the field holds something. A month field holds a month or
     * nothing: a `value` that is not `YYYY-MM` ("2026-13", "October") is an
     * empty field in every respect (the placeholder, no Clear, nothing
     * marked in the grid), and is left as the app set it until a month is
     * chosen.
     */
    const filled = $derived(isMonth ? isIsoMonth(value) : !!value);

    const display = $derived(
        !filled
            ? ""
            : kind === "date"
              ? formatDate(value, locale, format)
              : kind === "month"
                ? formatMonth(value, monthLocale, format)
                : formatTime(value, locale, format),
    );

    const text = $derived(kind === "date" ? dateText : kind === "month" ? monthText : timeText);

    /**
     * What the control is named by when the label is not on the page: the label. The control is
     * a combobox (see PickerField), so the value is its value and `required` is `aria-required`;
     * neither is in the name.
     */
    const labelled = formFieldId();
    const hiddenLabelName = $derived(hiddenFieldName({ label, hideLabel, id: baseId, labelled: labelled(), rest: restProps }));
    /** An `aria-labelledby` from the app names whichever control is shown, as `aria-label` does. */
    const namedBy = $derived.by(() => {
        const given = (restProps as Record<string, unknown>)["aria-labelledby"];
        return given ? { "aria-labelledby": String(given) } : {};
    });

    /**
     * `aria-invalid` given from outside, as DateRangeField gives it to the end of the range that
     * is wrong: it is for whichever control is shown, so the PickerField has it too, with the
     * `data-invalid` an `error` of its own would give it.
     */
    const invalidFromOutside = $derived(
        String((restProps as Record<string, unknown>)["aria-invalid"]) === "true" ? { "aria-invalid": "true" as const, "data-invalid": "true" } : {},
    );

    const nativeInput = () => root?.querySelector<HTMLInputElement>("input[data-temporal-native]") ?? null;

    /**
     * What the picker chose goes into the native input, which is the form
     * control: its value, and real `input` and `change` events, so a listener
     * the app put on the field hears it as it hears a native change. The
     * binding follows from the `input` event.
     */
    function setValue(next: string) {
        if (next === value) return;
        const input = nativeInput();
        if (input) {
            input.value = next;
            input.dispatchEvent(new Event("input", { bubbles: true }));
            input.dispatchEvent(new Event("change", { bubbles: true }));
        }
        value = next;
    }

    async function closeAndFocus() {
        isOpen = false;
        await tick();
        trigger?.focus();
    }

    /** Back closes the sheet before the overlay the field is in, where the app asked for that. */
    $effect(() => (isOpen ? pickerOpened(() => void closeAndFocus()) : undefined));

    // ---- the sheet -------------------------------------------------------

    let calendarMonth = $state<string | undefined>();
    let gridYear = $state<number | undefined>();
    let sheetSnap = $state<"half" | "full">("half");
    let draftHour = $state("");
    let draftMinute = $state("");
    /** Where the columns stand while nothing is chosen. Set as the sheet opens; never written to `value`. */
    let anchorHour = $state("");
    let anchorMinute = $state("");

    function openPicker() {
        if (disabled || readonly) return;
        if (effectivePicker === "native") {
            openNative();
            return;
        }
        if (kind === "date") {
            // The value's month; with none, `openAt`'s day (kept within min and max), else today's.
            const anchor = isIsoDate(value) ? value : clampDate(isIsoDate(openAt) ? openAt : todayIso(), min, max);
            calendarMonth = monthOf(anchor) ?? undefined;
            sheetSnap = typeof window !== "undefined" && window.innerHeight >= 900 ? "half" : "full";
        } else if (kind === "month") {
            // The value's year; with none, `openAt`'s month (kept within min and max), else this month's.
            const anchor = isIsoMonth(value) ? value : clampMonth(isIsoMonth(openAt) ? openAt : thisMonthIso(), min, max);
            gridYear = parseIsoMonth(anchor)?.year;
            sheetSnap = typeof window !== "undefined" && window.innerHeight >= 700 ? "half" : "full";
        } else {
            const now = parseHourMinute(value);
            draftHour = now ? String(now[0]).padStart(2, "0") : "";
            draftMinute = now ? String(now[1]).padStart(2, "0") : "";
            const clock = new Date();
            [anchorHour, anchorMinute] = openingTime({
                openAt,
                now: [clock.getHours(), clock.getMinutes()],
                stepMinutes: minuteStep(step),
                min,
                max,
            });
            sheetSnap = typeof window !== "undefined" && window.innerHeight >= 700 ? "half" : "full";
        }
        isOpen = true;
    }

    /** The platform's picker, from inside the press that asked for it. Where it is refused, the native input comes back. */
    function openNative() {
        const input = nativeInput();
        try {
            if (!input) throw new Error("no input");
            input.showPicker();
        } catch {
            nativePickerFailed = true;
            unhidden = true;
            void tick().then(() => root?.querySelector<HTMLInputElement>("input")?.focus());
        }
    }

    const canClear = $derived(!required && filled);
    const sheetTitle = $derived(
        label || (kind === "date" ? dateText.chooseDate : kind === "month" ? monthText.chooseMonth : timeText.chooseTime),
    );

    function chooseDay(date: string) {
        setValue(date);
        void closeAndFocus();
    }

    /** A press on the month that is chosen already closes the sheet too: it is the answer. */
    function chooseMonth(month: string) {
        setValue(month);
        void closeAndFocus();
    }

    function clear() {
        setValue("");
        void closeAndFocus();
    }

    // ---- the time columns -----------------------------------------------

    const hours = $derived(hourChoices(locale, min, max));
    const minutes = $derived(
        minuteChoices({ locale, stepMinutes: minuteStep(step), hour: draftHour, current: value, min, max }),
    );

    function chooseHour(hour: string) {
        draftHour = hour;
        const options = minuteChoices({ locale, stepMinutes: minuteStep(step), hour, current: value, min, max });
        // A minute the new hour does not allow: the first one it does. None yet: the one
        // `openAt` asked for if the hour allows it (not the one "now" happens to stand at), else the first.
        if (!draftMinute && parseHourMinute(openAt) && options.find((option) => option.value === anchorMinute)?.disabled === false) {
            draftMinute = anchorMinute;
        } else if (!draftMinute || options.find((option) => option.value === draftMinute)?.disabled !== false) {
            draftMinute = options.find((option) => !option.disabled)?.value ?? draftMinute;
        }
    }

    const draftValid = $derived(
        draftHour !== "" && draftMinute !== "" && timeInRange(Number(draftHour), Number(draftMinute), min, max),
    );

    function done() {
        if (!draftValid) return;
        const next = `${draftHour}:${draftMinute}`;
        // The seconds of a value that is kept are kept.
        const kept = parseHourMinute(value);
        setValue(kept && `${String(kept[0]).padStart(2, "0")}:${String(kept[1]).padStart(2, "0")}` === next ? value : next);
        void closeAndFocus();
    }

    // ---- the native input, out of sight once the button is in -----------

    const HIDDEN_STYLE =
        "position:absolute;inline-size:1px;block-size:1px;margin:-1px;padding:0;border:0;overflow:hidden;clip:rect(0 0 0 0);white-space:nowrap;opacity:0;pointer-events:none";

    /**
     * The browser's own validation (`required` and empty) fires on the hidden
     * input, where its bubble cannot be shown: that is cancelled, and focus
     * goes to the button. The message people read is the field's `error`.
     */
    function handleInvalid(event: Event) {
        (restProps as { oninvalid?: (event: Event) => void }).oninvalid?.(event);
        if (!enhanced) return;
        event.preventDefault();
        trigger?.focus();
    }

    /** A change of the hidden input is the picker's, not typing: say so first, then the app's own listener. */
    function handleChange(event: Event) {
        if (enhanced) onpick?.((event.currentTarget as HTMLInputElement).value);
        (restProps as { onchange?: (event: Event) => void }).onchange?.(event);
    }

    /** What Input does not declare, but passes on to the `<input>`. */
    const native = $derived({
        min,
        max,
        step,
        readonly: readonly || undefined,
        "data-empty": value ? undefined : "",
        // Where a month input is a text field (Firefox, Safari on a desktop), what may be typed into it
        // without scripts; a real month input does not read it.
        ...(isMonth ? { pattern: "[0-9]{4}-(0[1-9]|1[0-2])" } : {}),
        ...restProps,
        ...(isMonth || hasLocale(locale) ? { oninvalid: handleInvalid } : {}),
        ...(onpick ? { onchange: handleChange } : {}),
        ...(enhanced
            ? {
                  tabindex: -1,
                  "aria-hidden": "true" as const,
                  "data-temporal-native": "",
                  style: HIDDEN_STYLE,
              }
            : {}),
    });

    const fieldClasses = $derived(
        cn(
            "zabi-temporal-field",
            // Its own look off: WebKit on iOS otherwise draws a date input as
            // a button, with its own height and centred text. `block` and
            // `min-w-0`: an empty one there has no intrinsic width.
            "block min-w-0 appearance-none",
            // The format the browser shows in an empty field ("mm/dd/yyyy")
            // is a hint, not a value: in the placeholder colour.
            !filled && "text-input-placeholder",
            className,
        ),
    );
</script>

<div bind:this={root}>
    {#if enhanced}
        <PickerField
            bind:element={trigger}
            id={baseId}
            label={hideLabel ? "" : label}
            value={display}
            {placeholder}
            {size}
            {disabled}
            {required}
            {hint}
            {error}
            expanded={isOpen}
            controls={isOpen ? sheetId : undefined}
            aria-describedby={describedBy}
            aria-label={hiddenLabelName}
            {...namedBy}
            {...invalidFromOutside}
            data-readonly={readonly ? "" : undefined}
            onclick={openPicker}
        >
            {#snippet trailing()}
                {#if kind === "time"}
                    <Clock size={20} aria-hidden="true" />
                {:else}
                    <CalendarIcon size={20} aria-hidden="true" />
                {/if}
            {/snippet}
        </PickerField>
    {/if}
    <Input
        id={enhanced && baseId ? `${baseId}-native` : baseId}
        type={kind}
        bind:value
        {name}
        label={enhanced ? "" : label}
        {hideLabel}
        {required}
        {disabled}
        {size}
        hint={enhanced ? "" : hint}
        error={enhanced ? "" : error}
        aria-describedby={enhanced ? undefined : describedBy}
        class={fieldClasses}
        {...native}
    />
</div>

{#snippet clearAction()}
    <Button variant="ghost" onclick={clear}>{text.clear}</Button>
{/snippet}

{#snippet doneAction()}
    {#if canClear}
        {@render clearAction()}
    {/if}
    {#if draftHour !== "" && draftMinute !== ""}
        <span data-chosen-time class="me-auto min-w-0 self-center text-sm text-body">
            {timeText.chosenTime}
            <span class="font-semibold">{formatTime(`${draftHour}:${draftMinute}`, locale, format)}</span>
        </span>
    {/if}
    <Button variant="primary" disabled={!draftValid} onclick={done}>{timeText.done}</Button>
{/snippet}

{#if enhanced && effectivePicker === "library"}
    {#if kind === "date"}
        <BottomSheet
            id={sheetId}
            bind:open={isOpen}
            title={sheetTitle}
            snap={sheetSnap}
            initialFocus="[data-date][tabindex='0']"
            data-temporal-sheet="date"
            {...canClear ? { footer: clearAction } : {}}
        >
            <Calendar
                bind:month={calendarMonth}
                selected={isIsoDate(value) ? value : null}
                locale={Array.isArray(locale) ? locale[0] : locale}
                {min}
                {max}
                onselect={chooseDay}
            />
        </BottomSheet>
    {:else if kind === "month"}
        <BottomSheet
            id={sheetId}
            bind:open={isOpen}
            title={sheetTitle}
            snap={sheetSnap}
            snapPoints={[sheetSnap]}
            initialFocus="[data-month][tabindex='0']"
            data-temporal-sheet="month"
            {...canClear ? { footer: clearAction } : {}}
        >
            <MonthGrid
                bind:year={gridYear}
                selected={isIsoMonth(value) ? value : null}
                locale={monthLocale}
                {min}
                {max}
                strings={monthText}
                onselect={chooseMonth}
            />
        </BottomSheet>
    {:else}
        <BottomSheet
            id={sheetId}
            bind:open={isOpen}
            title={sheetTitle}
            snap={sheetSnap}
            initialFocus="[role='option'][tabindex='0']"
            data-temporal-sheet="time"
            footer={doneAction}
        >
            <div class="flex gap-3">
                <TimeColumn label={timeText.hours} options={hours} selected={draftHour} openAt={anchorHour} onselect={chooseHour} />
                <TimeColumn label={timeText.minutes} options={minutes} selected={draftMinute} openAt={anchorMinute} onselect={(minute) => (draftMinute = minute)} />
            </div>
        </BottomSheet>
    {/if}
{/if}

<style>
    /*
     * The parts of a native date or time input that utilities cannot reach.
     * Global selectors under one class: the `<input>` is rendered by Input,
     * so a scoped selector would not match it.
     */

    /* WebKit on iOS centres the value, and gives an empty one no height. */
    :global(.zabi-temporal-field::-webkit-date-and-time-value) {
        min-height: 1.5em;
        text-align: start;
    }

    /* The editable segments in Chromium and desktop WebKit: no extra box
       inside the field, so the text sits where an Input's does. */
    :global(.zabi-temporal-field::-webkit-datetime-edit) {
        padding: 0;
    }

    /* The browser's calendar or clock button. It follows `color-scheme`,
       which the theme's dark block sets (see app.css); nothing here has to. */
    :global(.zabi-temporal-field::-webkit-calendar-picker-indicator) {
        cursor: pointer;
    }
    :global(.zabi-temporal-field:disabled::-webkit-calendar-picker-indicator),
    :global(.zabi-temporal-field:read-only::-webkit-calendar-picker-indicator) {
        cursor: default;
    }

</style>
