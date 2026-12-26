<script lang="ts">
    import type { HTMLFieldsetAttributes } from "svelte/elements";
    import type { SizeVariant } from "../types/variants.js";
    import { cn } from "../util/cn.js";
    import { isRangeReversed, DATE_RANGE_FIELD_STRINGS, type DateRange, type DateRangeFieldStrings } from "../util/date-range.js";
    import { fieldDescribedBy, fieldMessageState, type FieldError, firstFieldError, type FieldRequired } from "../util/field.js";
    import { mergeStrings } from "../util/ready-made-strings.js";
    import { afterPress, watchPresses } from "../util/press-guard.js";
    import { generateId } from "../util/ssr-safe.js";
    import { zabiStringsFor } from "../util/zabi-strings.js";
    import DateField from "../atoms/DateField.svelte";
    import FieldMessages from "../atoms/FieldMessages.svelte";

    /**
     * A period: a first and a last date, for a report or a filter.
     *
     * It is a `<fieldset>` with a `<legend>` (`label`) around two DateFields,
     * "Start date" and "End date". Each is a whole DateField: the same native
     * input or, with a `locale`, the same Calendar in a sheet, and the same
     * `YYYY-MM-DD` / `""` values. `start` and `end` are bound separately and
     * submit under `startName` and `endName`.
     *
     * Either date may be left empty (an open range) unless the field is
     * `required`. In this version `required` applies to both dates: there is
     * no way to require only one. The same day twice is a range of one day.
     * With `required` the legend carries the marker (an asterisk the screen
     * reader does not say), and the two fields' own markers are not drawn, so
     * the native and the library's picker look alike; with `hideLabel` the
     * fields keep theirs. A screen reader is told by the fields, in every
     * mode: a native input says "required" itself, and the library's button
     * (and the platform picker's, with a `locale`) has "(required)" in its
     * name, as DateField says it. The group's name does not repeat it. That
     * way each field says it once whichever way it is reached, a person who
     * tabs straight to the end date included, and a group is never named
     * "required" in one mode and not in another.
     *
     * The two fields are not limited by each other. `min` and `max` are the
     * outer limits and apply to both; a start date is never held back by the
     * end that is there now, so a period can be moved later or earlier by
     * changing the dates in either order. Instead, an end before the start
     * is said so, under the fields, and stops the form from being sent: it
     * never swaps, clears or changes either date.
     *
     * When the message appears: while focus is in the group (typing a year
     * into a native field passes through years such as 0002 and 0020, which
     * would flash an error at each digit) it waits; it appears when focus
     * leaves the group, when the form is sent, when a date is chosen in the
     * library's sheet (one deliberate act), or when the app changes the dates
     * while focus is elsewhere. Switching to another window or tab is not
     * leaving.
     *
     * When focus leaves because a button below the group was pressed (a mouse
     * or a touch), the message waits until the press is over, so that it does
     * not push the button away before the click lands. Tab, a script and a
     * failed submit show it at once. The browser's hold on the form does not
     * wait.
     *
     * A form reset takes back what the group said about the dates it had.
     * It is decided after the event, so a reset that a listener cancels in
     * time leaves the message with the dates. One cancelled too late for
     * Svelte (after the document's capture listener has run, which is when a
     * listener on `window` in the bubble phase runs) has already emptied the
     * bound dates: the group then says what is true of the dates it has, and
     * a missing-date message may name one empty date and not the other.
     *
     * Only the browser, with scripts, checks the order. Before the page has
     * run, and without scripts, nothing stops a reversed range being sent, so
     * the server has to check that the end is not before the start itself.
     *
     * The message is described to the fields it concerns, not to the group:
     * both for a reversed range or an `error`, one for a missing date. The hint
     * is about the whole period, so it describes the group (the `<fieldset>`,
     * after any `aria-describedby` of the app's own) and is read when focus
     * enters the group. The start field is described by it too, as a safety
     * for screen readers that do not read a group's description; the end
     * field is not, so tabbing from the first to the second reads it at most
     * once. The legend is the
     * group's name and nothing more. Years of five and six digits, which a
     * native date input accepts, are compared as the numbers they are.
     *
     * With a `locale`, the end date's calendar, opened while there is no end
     * date, shows the month of the start date, so a period is chosen where it
     * begins. Nothing is chosen by it, and an end date that is there wins.
     *
     * ```svelte
     * <DateRangeField label="Period" startName="from" endName="to" bind:start bind:end min="2026-01-01" />
     * ```
     *
     * `onrangechange` runs after a person changes either date (typing, the
     * platform's picker, the Calendar, its Clear), once for each change and
     * after `start` and `end` have been updated, with both dates as the
     * fields now hold them, a reversed or half-empty range included. It does
     * not run for a change the app makes to `start` or `end`, for a form
     * reset, or at mount.
     *
     * The fields sit side by side when the group is wide enough for two of
     * 12rem, and one above the other when not; the width is in rem, so larger
     * text stacks them sooner.
     *
     * `locale`, `format`, `size` and `picker` are passed to both fields as
     * DateField takes them. Other attributes (`id`, `data-*`, `aria-*`) land on
     * the `<fieldset>`.
     */
    type Props = Omit<
        HTMLFieldsetAttributes,
        "class" | "id" | "name" | "disabled" | "form" | "onchange" | "onfocusout" | "aria-describedby"
    > & {
        /** Omit to auto-generate. The two fields' ids, and those of the hint and the error, are made from it. */
        id?: string;
        /** The name of the group, as its `<legend>`: "Report period". */
        label: string;
        /** True when the legend is not to be drawn (it is still the group's name). */
        hideLabel?: boolean;
        /** Help text under the fields, read out once with the group. */
        hint?: string;
        /** An error for the range, from the app. It marks both fields invalid and is announced; it wins over the field's own words. One message, or a list, of which the first is shown; an empty list is no error. */
        error?: FieldError;
        /** The first date as `YYYY-MM-DD`, or `""` while it is not chosen. Supports `bind:start`. */
        start?: string;
        /** The last date as `YYYY-MM-DD`, or `""` while it is not chosen. Supports `bind:end`. */
        end?: string;
        /** Name the first date is submitted under in a form. */
        startName?: string;
        /** Name the last date is submitted under in a form. */
        endName?: string;
        /** Earliest date either can be, as `YYYY-MM-DD`. */
        min?: string;
        /** Latest date either can be, as `YYYY-MM-DD`. */
        max?: string;
        /** Both dates are needed to send the form. There is no requiring just one. `"mark"` only says so, with `aria-required` and the asterisk on the label: no native `required`, and the app does the checking. */
        required?: FieldRequired;
        disabled?: boolean;
        /** Shows the dates without letting them be changed; they are still submitted. */
        readonly?: boolean;
        /** Id of the form the two fields belong to, when they are not inside it. */
        form?: string;
        /** Height of the fields, on the scale Input and Button use. Without it, that of the nearest `ZabiSizeProvider`, or `md`. */
        size?: SizeVariant;
        /** Extra classes for the `<fieldset>`. */
        class?: string;
        /** Language of both fields; see DateField. */
        locale?: string | string[];
        /** With `locale`: how the dates are shown; see DateField. */
        format?: Intl.DateTimeFormatOptions;
        /** With `locale`: `library` (default) or `native`; see DateField. */
        picker?: "library" | "native";
        /** The words the group says; replace any of them to translate. */
        strings?: Partial<DateRangeFieldStrings>;
        /** After a person changed either date; see above for exactly when. */
        onrangechange?: (range: DateRange) => void;
        /** Ids of other elements that describe the group; they go on the `<fieldset>`. */
        "aria-describedby"?: string | null;
    };

    let {
        id: idProp,
        label,
        hideLabel = false,
        hint = "",
        error: errorGiven = "",
        start = $bindable<Exclude<Props["start"], undefined>>(),
        end = $bindable<Exclude<Props["end"], undefined>>(),
        startName = "",
        endName = "",
        min,
        max,
        required = false,
        disabled = false,
        readonly = false,
        form,
        size,
        class: className = "",
        locale,
        format,
        picker = "library",
        strings,
        onrangechange,
        "aria-describedby": describedBy,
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
        if (start === undefined) start = "";
        if (end === undefined) end = "";
    };
    applyDefaults();
    $effect.pre(applyDefaults);

    /** The words of a provider above, then this field's own. */
    const provided = zabiStringsFor("dateRangeField");
    const text = $derived(mergeStrings(DATE_RANGE_FIELD_STRINGS, provided(), strings));

    // svelte-ignore state_referenced_locally
    const fallbackId = generateId("date-range");
    const baseId = $derived(idProp ?? fallbackId);
    const startId = $derived(`${baseId}-start`);
    const endId = $derived(`${baseId}-end`);

    let root: HTMLFieldSetElement | undefined = $state();

    const reversed = $derived(isRangeReversed(start, end));

    /**
     * Whether the reversed range has been said. It starts as the range
     * stands, so the server says it and the browser agrees; after that see
     * the effect below.
     */
    // svelte-ignore state_referenced_locally
    let revealed = $state(isRangeReversed(start, end));

    /** Focus is in the group: a native date field is being typed into, one digit of the year at a time. */
    function focusInside(): boolean {
        const active = document.activeElement;
        return !!active && !!root?.contains(active);
    }

    /**
     * What waits for a press to be over: the message, when focus leaves the group by a press. Pressing a
     * button below the fields takes focus on mousedown, and a message that appears then pushes the button
     * down before the mouse button is up, so the press ends elsewhere and the click is lost: the first press
     * on Send or Reset does nothing. Tab, a script, a stopped submit, a date chosen in the sheet and the app's
     * own changes show it at once. See util/press-guard.ts. The browser's own hold on the form (the custom
     * validity below) never waits.
     */
    let cancelReveal: (() => void) | undefined;
    function cancelWait() {
        cancelReveal?.();
        cancelReveal = undefined;
    }

    // Watching presses is for as long as the group is mounted; on the server nothing runs.
    $effect(() => {
        const release = watchPresses();
        return () => {
            cancelWait();
            release();
        };
    });

    // A reversed range is said at once unless someone is in the middle of the
    // group; then it waits for focus to leave, or for the form to be sent. No
    // timer: a slow typist is not told off at the second digit of a year.
    $effect(() => {
        if (!reversed) {
            revealed = false;
            // Corrected: what was waiting to be said is not true any more.
            cancelWait();
            return;
        }
        // Run again when either date changes, and when `revealed` goes back to false (a reset).
        void start;
        void end;
        if (revealed) return;
        if (!focusInside()) revealed = true;
    });

    /** Which required dates a form was sent without, until filled in, or the form is reset, or they stop being required. */
    let missing = $state({ start: false, end: false });

    $effect(() => {
        if (required !== true || disabled || readonly) {
            missing.start = false;
            missing.end = false;
            return;
        }
        if (missing.start && start !== "") missing.start = false;
        if (missing.end && end !== "") missing.end = false;
    });

    const endInput = () => root?.querySelector<HTMLInputElement>('input[data-range-part="end"]') ?? null;

    /**
     * A form reset puts the dates back to what they were; what was said about
     * the old ones goes too. It is decided in a task of its own, once the
     * event has finished: a reset that something cancels (`preventDefault`)
     * changes nothing, so nothing is taken away. And it is the form the
     * fields really belong to, which is not always the one around the
     * fieldset (`form`), and which the document is told about whichever it is.
     */
    $effect(() => {
        let timer: ReturnType<typeof setTimeout> | undefined;
        const onreset = (event: Event) => {
            const input = endInput();
            if (!input || !input.form || input.form !== event.target) return;
            // The dates may be about to change: whatever was waiting to be said is about the old ones.
            // If the reset is cancelled, it is looked at again below.
            cancelWait();
            clearTimeout(timer);
            timer = setTimeout(() => {
                if (event.defaultPrevented) {
                    // Nothing was reset: what was waiting for the press is still true, if it is (the dates
                    // may have been emptied by something that could not wait), and now it is over.
                    if (reversed && !revealed && !disabled && !readonly && !focusInside()) revealed = true;
                    return;
                }
                missing.start = false;
                missing.end = false;
                revealed = false;
            }, 0);
        };
        document.addEventListener("reset", onreset, true);
        return () => {
            document.removeEventListener("reset", onreset, true);
            clearTimeout(timer);
        };
    });

    /**
     * The browser's own validation, for the one thing it does not know: the
     * end is before the start. The end field carries it, so a form with a
     * reversed range is not sent. Its words are what the page says, the app's
     * `error` included, but only while the range really is reversed: an
     * `error` on its own blocks nothing, as it never did. Nothing is changed
     * or cleared.
     */
    $effect(() => {
        const input = endInput();
        input?.setCustomValidity(reversed ? error || text.endBeforeStart : "");
    });

    const messageText = $derived(
        error ||
            (reversed && revealed
                ? text.endBeforeStart
                : missing.start && missing.end
                  ? text.bothRequired
                  : missing.start
                    ? text.startRequired
                    : missing.end
                      ? text.endRequired
                      : ""),
    );
    const status = $derived(fieldMessageState({ error: messageText, hint }));

    /** An error from the app, or the reversed range, marks both fields; a missing date marks only that one (both, if both). */
    const bothInvalid = $derived(!!error || (reversed && revealed));
    const startInvalid = $derived(bothInvalid || missing.start);
    const endInvalid = $derived(bothInvalid || missing.end);

    /**
     * What a field is described by: the message, when it is one the field is named in, and for the start
     * field the hint too. The hint is the group's (below), and the start field repeats it as a safety: some
     * screen readers do not read a group's description on entering it, and a field can be reached by other
     * ways in. Not the end field, so tabbing from the start to the end never reads it a second time.
     */
    const describedFor = (invalid: boolean, withHint = false) =>
        fieldDescribedBy(baseId, { showHint: withHint && status.showHint, showMessage: status.showMessage && invalid });

    /** The fieldset is described by the app's own ids, then the hint. */
    const groupDescribedBy = $derived(fieldDescribedBy(baseId, { showHint: status.showHint, showMessage: false }, describedBy));

    /**
     * The error edge on whatever the field shows: the native input, or with a
     * `locale` the control that stands in for it (a `<button>` with the
     * combobox role, which is `aria-invalid` as the input is).
     */
    const INVALID_EDGE = "[&_:is(input,button[aria-haspopup=dialog])]:border-error!";

    /** The browser refused to send the form because of a field in the group. Nothing is cancelled and no focus is moved. */
    function handleInvalid(part: "start" | "end", event: Event) {
        if (reversed) revealed = true;
        if ((event.currentTarget as HTMLInputElement).validity.valueMissing) missing[part] = true;
    }

    function handleFocusOut(event: FocusEvent) {
        if (!reversed) return;
        const next = event.relatedTarget as Node | null;
        if (next) {
            if (root?.contains(next)) return;
        } else if (!document.hasFocus()) {
            // The window or the tab lost focus; the person has not left the field.
            return;
        }
        cancelWait();
        let now = true;
        cancelReveal = afterPress(() => {
            cancelReveal = undefined;
            // Looked at again when it runs later: the dates may have been corrected, reset or changed by the app,
            // the group may have been disabled, and focus may be back in it, in which case the message waits for
            // the next time it is left.
            if (!reversed || revealed || disabled || readonly) return;
            if (!now && focusInside()) return;
            revealed = true;
        });
        now = false;
    }

    function changed(part: "start" | "end", event: Event) {
        const input = event.currentTarget as HTMLInputElement;
        const range = part === "start" ? { start: input.value, end } : { start, end: input.value };
        onrangechange?.(range);
    }

    /**
     * A choice in the library's sheet (or the platform's picker) is one deliberate act, not a year being typed:
     * DateField's `onpick` says so, just before the change listener, and a reversed range is said at once.
     */
    function picked(part: "start" | "end", value: string) {
        const range = part === "start" ? { start: value, end } : { start, end: value };
        if (isRangeReversed(range.start, range.end)) revealed = true;
    }
</script>

<fieldset
    bind:this={root}
    {...restProps}
    id={baseId}
    class={cn("mx-0 min-w-0 border-0 p-0", required && !hideLabel && "[&_label]:after:hidden", className)}
    aria-describedby={groupDescribedBy}
    onfocusout={handleFocusOut}
>
    <legend
        data-field-label
        class={cn(
            "mb-2 p-0 text-sm font-medium text-label",
            required && "after:ms-1 after:text-error after:content-['*'_/_'']",
            hideLabel && "sr-only",
        )}>{label}</legend
    >
    <!-- Side by side when the group is wide enough for two dates of 12rem, one above the other when not
    (rem, so larger text stacks them sooner). In RTL the first is at the right. No container query here: in
    Chromium 156 the fields collapsed to 0x0 when the message was inserted into a fieldset that held a size
    container (`@container`); a wrapping flex row has no container to measure. -->
    <div>
        <div class="flex flex-wrap gap-3">
            <div class={cn("min-w-0 flex-[1_1_12rem]", startInvalid && INVALID_EDGE)}>
                <DateField
                    id={startId}
                    bind:value={start}
                    name={startName}
                    label={text.start}
                    {min}
                    {max}
                    {required}
                    {disabled}
                    {readonly}
                    {form}
                    {size}
                    {locale}
                    {format}
                    {picker}
                    aria-invalid={startInvalid ? "true" : undefined}
                    aria-describedby={describedFor(startInvalid, true)}
                    data-range-part="start"
                    onpick={(value: string) => picked("start", value)}
                    onchange={(event: Event) => changed("start", event)}
                    oninvalid={(event: Event) => handleInvalid("start", event)}
                />
            </div>
            <div class={cn("min-w-0 flex-[1_1_12rem]", endInvalid && INVALID_EDGE)}>
                <DateField
                    id={endId}
                    bind:value={end}
                    name={endName}
                    label={text.end}
                    {min}
                    {max}
                    {required}
                    {disabled}
                    {readonly}
                    {form}
                    {size}
                    {locale}
                    {format}
                    {picker}
                    aria-invalid={endInvalid ? "true" : undefined}
                    aria-describedby={describedFor(endInvalid)}
                    data-range-part="end"
                    openAt={start || undefined}
                    onpick={(value: string) => picked("end", value)}
                    onchange={(event: Event) => changed("end", event)}
                    oninvalid={(event: Event) => handleInvalid("end", event)}
                />
            </div>
        </div>
    </div>
    <FieldMessages fieldId={baseId} {status} {hint} />
</fieldset>
