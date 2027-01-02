<script lang="ts">
    import { type FieldError, firstFieldError, type FieldRequired } from "../util/field.js";
    import { onMount, tick, untrack } from "svelte";
    import type { HTMLInputAttributes } from "svelte/elements";
    import type { SemanticVariant, SizeVariant } from "../types/variants.js";
    import { cn } from "../util/cn.js";
    import {
        DEFAULT_NUMBER_FIELD_STRINGS,
        checkNumber,
        currencyCode,
        formatNumber,
        fractionDigitsOf,
        numberInputMode,
        numberIssueMessage,
        numberSymbols,
        numberToPlain,
        parseNumberText,
        resolveDecimals,
        resolveNumberLocale,
        type NumberFieldStrings,
        type NumberIssue,
        type ParsedNumber,
    } from "../util/number-field.js";
    import { isDevBuild } from "../util/app-shell.js";
    import { afterPress, watchPresses } from "../util/press-guard.js";
    import { mergeStrings } from "../util/ready-made-strings.js";
    import { generateId } from "../util/ssr-safe.js";
    import { zabiStringsFor } from "../util/zabi-strings.js";
    import Input from "./Input.svelte";

    /**
     * An amount or a quantity, written the way people write it where they
     * live ("1 234,50", "1,234.50"), held as a real number.
     *
     * `value` is a `number` or `null`: an empty field is `null`, never `0` and
     * never `NaN`. It is a text input (`inputmode`, not `type="number"`), so
     * the text is the person's: it is never changed, and the caret never
     * moves, while they type. The field is formatted when it loses focus, and
     * the number is updated as they type, so a form submitted on Enter has the
     * right value.
     *
     * ```svelte
     * <NumberField label="Belopp" locale="sv" currency="SEK" bind:value={amount} name="amount" />
     * ```
     *
     * - **Locale.** Pass the page's language as `locale`. Without it the field
     *   is English ("en"), the same on the server and in the browser: it never
     *   asks the browser or the server for its own language, which would not
     *   be the same on both. A tag that is not known is English too.
     * - **Currency or unit.** `currency="SEK"` shows the code after the number
     *   and pads the decimals to the currency's own (2, or 0 for JPY).
     *   `unit="kg"` shows that text after the number. Both are drawn inside the
     *   field, are not part of the text, and are read out as the field's
     *   description ("Swedish krona"), not its name: the name stays the label.
     *   A pasted "1 234,50 kr" or "kr 1 234,50" is read; another currency is not.
     * - **Decimals.** At most `decimals` (default: the currency's, else 2).
     *   More is an error, never a rounding. At most 15 digits in all, which is
     *   what a JS number holds exactly. Keep money in minor units (öre, cents)
     *   when you add it up, and **round a calculated amount before you pass
     *   it in**: `0.1 + 0.2` is shown as `0.30000000000000004`, kept as the
     *   value and flagged, never rounded for you, since that would change an
     *   amount without you or the person knowing. A development build warns.
     * - **Minus zero** from the app is shown and submitted as `0`; the app's
     *   own `-0` is left alone (a binding cannot tell `-0` from `0`). What the
     *   person types never makes one: "-0" is `0`.
     * - **Range.** `min` and `max` are checked, never applied: a value out of
     *   range stays in the field with an error, and is still the number.
     * - **A leading zero.** "0,500" in English could be 0.5 or 500, so a
     *   grouped text that starts with a zero group is refused ("unclear" for
     *   exactly that shape, "not a number" for the rest); "0500" has one
     *   meaning and is 500. Where "," is the locale's decimal separator,
     *   "0,500" is 0.5.
     * - **A required field** left empty: the browser's own check stops the
     *   submit, with its own message in its own language, and the field says
     *   `strings.required` ("Enter a number.") on the page. The two can differ;
     *   the browser's is not replaced because a message of ours on the input
     *   could be left behind and block a number that was entered, and
     *   `validity.valueMissing` is what apps and tests ask.
     * - **Text that is not a number** is kept as typed, makes `value` `null`
     *   and blocks native form submission, and `onissuechange` tells the app
     *   (`value` alone cannot tell it from an empty field). The message
     *   shows on leaving the field or on a stopped submit, not while typing;
     *   it goes as soon as the text is right. "1.234" in Swedish could mean
     *   one thousand or about one, and is refused as unclear: see
     *   `util/number-field.ts` for the one rule, and the issue it gives.
     *   `required` and empty: the browser's own check stops the submit, and
     *   the field says `strings.required` once it has.
     * - **A press on a button below the field** takes focus from it, and a
     *   message that appeared then would push the button down before the mouse
     *   button is up, so the browser sends no click: the first press on Send or
     *   Cancel would do nothing. A new message waits until the press is over
     *   (after its click, mouse or touch; `util/press-guard.ts`). Tab, a script,
     *   a keyboard press and a stopped submit show it at once. The value, the
     *   issue and the form's check do not wait.
     * - **A value from the app** while the field has focus is written without
     *   zeros added, like a change of options; leaving the field writes it in
     *   full ("5" while focused, "5,00" for SEK once it is left).
     * - **Changing `locale`, `currency`, `decimals` or `unit`** never changes
     *   `value` and never calls `onchange`. A number is written again from
     *   `value` in the new options, even in a field that has focus. With
     *   focus it is plain digits and the new decimal separator, with the zeros
     *   and the decimal separator the person typed and the caret at the same
     *   digit, so the next key means what it would have (a zero added by a
     *   currency's decimals, or a thousands separator, would change it);
     *   leaving the field writes it in full. Text that was not a number stays
     *   exactly as it was and stays invalid until the person edits it: "1.234"
     *   may be another amount in the new locale, and nobody has confirmed that
     *   one. A reset that is cancelled (Svelte has already emptied a bound
     *   input by then) gets its text back.
     * - **`clear()`** empties the field, text that is not a number included.
     *   `value = null` cannot do that: it is the value the field already has.
     *   Not a change by the person: `onchange` is not called.
     * - **Forms.** With `name`, the field submits a plain number ("1234.5"),
     *   not the text. It needs scripts for that: **without them, or before
     *   the page has hydrated, nothing is submitted**, rather than local text
     *   or an old amount. A server must treat a missing amount as missing,
     *   never as 0 or as "unchanged", and must reject a form that needs it:
     *   the browser's `required` check only looks at the text that is shown,
     *   so it cannot catch a missing amount. The text is not sent under
     *   another name either, since a server could read it without knowing the
     *   locale. `required`,
     *   `disabled`, `readonly`, `form` and reset work as on `Input`.
     * - **Direction.** The number is aligned to the end of the field, next to
     *   the currency or unit, and its digits, separators and minus sign are
     *   laid out left to right whatever the page's direction
     *   (`unicode-bidi: plaintext`). The field's own direction stays the
     *   page's, so the padding and the currency are on the same side.
     * - **Phones.** Where nothing negative can be typed (`min={0}` or more)
     *   the number pad opens; otherwise the full keyboard, since a phone's
     *   decimal pad may have no minus key. Override with `inputmode`.
     *
     * Other attributes (`autocomplete`, `inputmode`, `data-*`, `onfocus`, ...)
     * land on the `<input>`.
     */
    type Props = Omit<
        HTMLInputAttributes,
        | "class"
        | "size"
        | "value"
        | "type"
        | "id"
        | "name"
        | "placeholder"
        | "required"
        | "disabled"
        | "readonly"
        | "min"
        | "max"
        | "step"
        | "maxlength"
        | "minlength"
        | "pattern"
        | "oninput"
        | "onblur"
        | "onchange"
        | "aria-label"
        | "aria-describedby"
    > & {
        /** Omit to auto-generate; pair with FormField `id` when used inside FormField. */
        id?: string;
        /** The number, or `null` while empty (or while the text is not a number). Supports `bind:value`. */
        value?: number | null;
        /** Name the number is submitted under, as a plain number such as "1234.5". */
        name?: string;
        class?: string;
        label?: string;
        /**
         * The label is not drawn and stays as the field's name. Inside a
         * FormField, whose label names the field, nothing is added.
         */
        hideLabel?: boolean;
        placeholder?: string;
        /** The field has to be filled in: the native `required`. `"mark"` only says so, with `aria-required` and the asterisk on the label: no native `required`, and the app does the checking. */
        required?: FieldRequired;
        disabled?: boolean;
        /** Shows the number without letting it be changed; it is still submitted. */
        readonly?: boolean;
        /** Without it, that of the nearest `ZabiSizeProvider`, or `md`. */
        size?: SizeVariant;
        variant?: SemanticVariant;
        /** Status text under the field. Shown with a `success`, `warning` or `error` variant; for neutral help, use `hint`. */
        message?: string;
        /** Help text under the field, read out with it. */
        hint?: string;
        /** An error under the field. It marks the field invalid and is announced; it wins over `variant` and `message` and over the field's own. One message, or a list, of which the first is shown; an empty list is no error. */
        error?: FieldError;
        /** The least the number may be. Never applied to what is typed: a smaller one is an error. */
        min?: number;
        /** The most the number may be. */
        max?: number;
        /** Most decimals. Default: the currency's own (2 for SEK, 0 for JPY), else 2. A whole number from 0 to 20. */
        decimals?: number;
        /** The page's language, as a BCP 47 tag or a list of them. Default "en", on the server and in the browser alike. */
        locale?: string | string[];
        /** A currency code (`SEK`, `USD`): shown after the number, and its symbol or code may be pasted with it. */
        currency?: string;
        /** A unit (`kg`, `pcs`) shown after the number. Ignored beside a `currency`. */
        unit?: string;
        /** The field's words: what it says about text that is not a number. A `ZabiStringsProvider` above may give them as `numberField`. */
        strings?: Partial<NumberFieldStrings>;
        /** Called with the new number (or `null`) when the person changes it, or the form is reset. Not for a change made from outside. */
        onchange?: (value: number | null) => void;
        /** Called with what is wrong with the text (see `NumberIssue`), or `null` once it is right. */
        onissuechange?: (issue: NumberIssue | null) => void;
        oninput?: (event: Event) => void;
        onblur?: (event: Event) => void;
        "aria-label"?: string;
        /** Ids of other elements that describe the field. The currency or unit, the hint and the message are added after them. */
        "aria-describedby"?: string | null;
    };

    let {
        id: idProp,
        value = $bindable<Exclude<Props["value"], undefined>>(),
        name = "",
        class: className = "",
        label = "",
        hideLabel = false,
        placeholder = "",
        required = false,
        disabled = false,
        readonly = false,
        size,
        variant = "default",
        message = "",
        hint = "",
        error: errorGiven = "",
        min,
        max,
        decimals,
        locale,
        currency,
        unit,
        strings,
        onchange,
        onissuechange,
        oninput,
        onblur,
        oninvalid,
        form,
        "aria-describedby": describedBy,
        ...restProps
    }: Props = $props();

    /** The one message shown: `error`, or the first of a list. */
    const error = $derived(firstFieldError(errorGiven));

    // No fallback on a bindable prop: Svelte refuses `bind:…={undefined}` on
    // one that has a fallback (`props_invalid_value`), and a page that throws
    // while it hydrates never becomes interactive. The default is applied
    // here instead: at once, for the server and the first render, and again
    // whenever a parent hands back `undefined`. A number that is not finite
    // is no number here either.
    const applyDefaults = () => {
        if (value === undefined || (typeof value === "number" && !Number.isFinite(value))) value = null;
    };
    applyDefaults();
    $effect.pre(applyDefaults);

    const provided = zabiStringsFor("numberField");
    const words = $derived(mergeStrings(DEFAULT_NUMBER_FIELD_STRINGS, provided(), strings));

    const fallbackId = generateId("number");
    const fieldId = $derived(idProp ?? fallbackId);
    const unitId = $derived(`${fieldId}-unit`);

    // ---- what the field is, from its props ---------------------------------

    /** The same on the server and in the browser: a tag Intl knows, else "en". */
    const tag = $derived(resolveNumberLocale(locale));
    const code = $derived(currencyCode(currency));
    const maxDecimals = $derived(resolveDecimals(decimals, code));
    const parseOptions = $derived({ locale: tag, currency: code, unit: code ? undefined : unit });
    const limits = $derived({ min, max, decimals: maxDecimals });
    const mode = $derived(numberInputMode(min, maxDecimals));
    /** What a text means depends on these: when one changes, a text typed under the old ones is not read under the new. */
    const optionsKey = $derived(`${tag}|${maxDecimals}|${code ?? ""}|${code ? "" : (unit?.trim() ?? "")}`);

    /** A number as the field writes it: never rounded, so never a different number from the value. */
    const written = (number: number | null) => formatNumber(number, { locale: tag, decimals: maxDecimals, currency: code });

    // ---- the text and the number -------------------------------------------

    /**
     * What the input shows. Written only by the person (as they type), on
     * blur, on reset and when `value` or the options are changed from outside:
     * never in response to their own typing.
     */
    // svelte-ignore state_referenced_locally
    let text = $state(written(value ?? null));
    // svelte-ignore state_referenced_locally
    const firstText = text;
    // svelte-ignore state_referenced_locally
    const initial = value ?? null;
    /**
     * The options the text was written or typed under. Text that is not a
     * number, under other options than these, is out of date: it stays as it
     * was typed, and stays invalid until the person edits it, whatever it would
     * mean in the new options. They have not confirmed that.
     */
    // svelte-ignore state_referenced_locally
    let textKey = $state(optionsKey);
    const setText = (next: string) => {
        text = next;
        textKey = optionsKey;
    };
    const stale = $derived((value ?? null) === null && text.trim() !== "" && textKey !== optionsKey);

    /**
     * What a text says. A value out of range is still a number; one that is
     * not readable, or has more decimals than the field holds, is not.
     */
    function read(source: string) {
        const parsed = parseNumberText(source, parseOptions);
        const found = checkNumber(parsed, limits);
        const number = parsed.ok && (found === null || found === "belowMin" || found === "aboveMax") ? parsed.value : null;
        return { parsed, issue: found, number };
    }
    const STALE = {
        parsed: { ok: false, issue: "notANumber" } as ParsedNumber,
        issue: "notANumber" as NumberIssue | null,
        number: null as number | null,
    };
    const reading = $derived(stale ? STALE : read(text));
    const issue = $derived(reading.issue);

    /** The browser stopped a submit on this field. */
    let failedSubmit = $state(false);
    /** The problem whose message is on the page: set on leaving the field or a stopped submit, gone when the problem is. */
    let shown = $state<NumberIssue | null>(null);
    let mounted = $state(false);
    let root: HTMLDivElement | undefined = $state();

    const nativeInput = () => root?.querySelector<HTMLInputElement>("input[data-number-field]") ?? null;

    /** Takes the number the text stands for in: the binding, then `onchange`. */
    function adoptText() {
        const next = reading.number;
        if (next === (value ?? null)) return;
        value = next;
        onchange?.(next);
    }

    /**
     * What waits for a press to be over: the message under the field. A press on
     * a button below takes focus from the field on mousedown, and a message that
     * appears then pushes the button down before the mouse button is up, so the
     * press ends elsewhere and the browser sends no click. Everything else
     * (Tab, a script, a stopped submit) shows it at once. See util/press-guard.ts.
     */
    let cancelShow: (() => void) | undefined;

    function handleInput(event: Event) {
        cancelShow?.();
        cancelShow = undefined;
        setText((event.currentTarget as HTMLInputElement).value);
        adoptText();
        oninput?.(event);
    }

    /** The focus leaves: the text is written the way the locale writes it, if it is a number. */
    function handleBlur(event: Event) {
        cancelShow?.();
        let now = true;
        cancelShow = afterPress(() => {
            cancelShow = undefined;
            // Looked at again when it runs later: the text may have been corrected, reset or changed by the
            // app (`issue` is what it is now), and the field may have focus again, in which case the message
            // waits for the next time it is left.
            if (!now && document.activeElement === nativeInput()) return;
            shown = issue;
        });
        now = false;
        // A text that is not a number, or has too many decimals to hold, stays as it was typed.
        if (reading.number !== null) setText(written(reading.number));
        else if (reading.parsed.ok && reading.parsed.value === null) setText("");
        onblur?.(event);
    }

    /** The browser's validation found the field invalid, on a submit: now it is time to say why. */
    function handleInvalid(event: Event) {
        shown = reading.issue;
        failedSubmit = true;
        oninvalid?.(event as never);
    }

    /** Empties the field, text that is not a number included: `value = null` cannot, it is what the field has. Not a change by the person. */
    export function clear() {
        shown = null;
        failedSubmit = false;
        setText("");
        if ((value ?? null) !== null) value = null;
    }

    /**
     * The number written again after `value` or the options changed, in a
     * field the person is typing in: plain digits and the locale's decimal
     * separator, with no grouping and no padding. A zero added at the end would
     * change what the next key means ("1,234.50" and a "6" is 1234.506, not
     * 1234.56), and a digit typed inside a grouped text ("1,2934.5") is no
     * longer a number. The decimals they typed are kept, a decimal separator
     * they typed last is kept, and the caret stays at the same digit. Leaving
     * the field writes it in full.
     *
     * Do not simplify this to `written(next)`: that adds grouping and zeros,
     * and the next key then means another amount (the browser tests of focus
     * and caret, and the nine caret cases in tests/number-field-focus-and-reset.test.ts,
     * fail with it).
     */
    function rewriteFocused(next: number, field: HTMLInputElement, oldOptions: typeof parseOptions, optionsChanged: boolean) {
        const oldText = text;
        const caret = field.selectionStart ?? oldText.length;
        let typedDecimals = 0;
        let trailingSeparator = false;
        let oldDigits: string[] = [];
        if (optionsChanged) {
            const typed = parseNumberText(oldText, oldOptions);
            if (typed.ok && typed.value === next) {
                typedDecimals = typed.fractionDigits;
                trailingSeparator = typedDecimals === 0 && /[.,\u066b]$/.test(oldText.trimEnd());
                oldDigits = ["0123456789", numberSymbols(oldOptions.locale).digits.join("")].join("").split("");
            }
        }
        const decimal = numberSymbols(tag).decimal;
        let fresh = numberToPlain(next).replace(".", decimal);
        const fractionNow = fractionDigitsOf(next);
        if (typedDecimals > fractionNow) fresh += (fractionNow === 0 ? decimal : "") + "0".repeat(typedDecimals - fractionNow);
        else if (trailingSeparator && fractionNow === 0) fresh += decimal;
        setText(fresh);

        // Where the caret goes: the same place among the digits.
        let position = fresh.length;
        const isDigit = (char: string) => /\d/.test(char) || oldDigits.includes(char);
        if (optionsChanged && caret < oldText.length && oldDigits.length) {
            const digitIndexes = [...oldText].flatMap((char, index) => (isDigit(char) ? [index] : []));
            const integerDigits = digitIndexes.length - typedDecimals;
            const before = digitIndexes.filter((index) => index < caret).length;
            let separatorAt = -1;
            if (typedDecimals > 0) {
                for (let index = digitIndexes[integerDigits] - 1; index >= 0; index -= 1) {
                    if (!isDigit(oldText[index])) {
                        separatorAt = index;
                        break;
                    }
                }
            }
            const freshDigits = [...fresh].flatMap((char, index) => (/\d/.test(char) ? [index] : []));
            const freshSeparator = fresh.lastIndexOf(decimal);
            const freshInteger = freshSeparator < 0 ? freshDigits.length : freshDigits.filter((index) => index < freshSeparator).length;
            if (separatorAt >= 0 && caret > separatorAt) {
                // After the decimal separator: the same number of decimals before it.
                const kept = Math.min(before - integerDigits, freshDigits.length - freshInteger);
                position = kept <= 0 ? freshSeparator + 1 : freshDigits[freshInteger + kept - 1] + 1;
            } else {
                // Among the integer digits: the same number of them after the caret.
                const after = Math.max(0, Math.min(integerDigits - before, freshInteger));
                const target = freshInteger - after;
                position = target <= 0 ? (freshDigits[0] ?? 0) : freshDigits[target - 1] + 1;
            }
        }
        void tick().then(() => {
            if (document.activeElement === field && field.value === text) field.setSelectionRange(position, position);
        });
    }

    // `value` or the options changed from outside: show it. What the person's
    // own typing sent through the binding is already what the text says (the
    // text parses to the value), so it is left alone: no reformatting under
    // their caret. Never changes `value`, and never reads a text in options it
    // was not typed in.
    // svelte-ignore state_referenced_locally
    let lastKey = optionsKey;
    // svelte-ignore state_referenced_locally
    let lastValue = value ?? null;
    // svelte-ignore state_referenced_locally
    let lastOptions = parseOptions;
    $effect.pre(() => {
        const next = value ?? null;
        const key = optionsKey;
        untrack(() => {
            const optionsChanged = key !== lastKey;
            const before = lastValue;
            const oldOptions = lastOptions;
            lastKey = key;
            lastValue = next;
            lastOptions = parseOptions;
            if (next !== null) {
                // A number: the text is that number, written in the options there are now.
                if (optionsChanged || textKey !== optionsKey || read(text).number !== next) {
                    const field = nativeInput();
                    if (field && document.activeElement === field) rewriteFocused(next, field, oldOptions, optionsChanged);
                    else if (text !== written(next) || textKey !== optionsKey) setText(written(next));
                }
            } else if (text.trim() === "") {
                textKey = optionsKey;
            } else if (optionsChanged ? before !== null : read(text).number !== null) {
                // The app emptied a field that held a number.
                setText("");
            }
        });
    });

    // A message is only for the problem that was there when the field was left
    // or the submit stopped: another problem, or none, takes it away, and the
    // same one coming back while typing does not bring it back.
    $effect.pre(() => {
        const current = issue;
        untrack(() => {
            if (shown !== current) shown = null;
        });
    });

    // ---- the browser's own validation ---------------------------------------

    // Text typed under other options than these is out of date: it says so, in words that name no amount.
    const issueMessage = $derived(
        !issue ? "" : stale ? words.outdated : numberIssueMessage(issue, text, { locale: tag, decimals: maxDecimals, min, max }, words),
    );

    // Not a hidden input's job: it takes no part in validation. The input the
    // person types in does, so a text that is not a number, or out of range,
    // stops a native submit there and the browser focuses it. The app's own
    // `error` is the text when there is one, but it does not make the field
    // invalid by itself: invalid text means no amount in the form, and that
    // must never depend on whether the app also has an error to show.
    // `required` and empty is the browser's own.
    $effect(() => {
        if (!mounted) return;
        nativeInput()?.setCustomValidity(issue ? error || issueMessage : "");
    });

    let notified: NumberIssue | null = null;
    $effect(() => {
        const current = issue;
        untrack(() => {
            if (current === notified) return;
            notified = current;
            onissuechange?.(current);
        });
    });

    // A value the app gave that the field cannot hold exactly (0.1 + 0.2).
    $effect(() => {
        if (!isDevBuild() || typeof value !== "number" || !Number.isFinite(value)) return;
        if (issue !== "tooManyDigits" && issue !== "tooManyDecimals") return;
        console.warn(
            `[zabi-components] NumberField: the value ${numberToPlain(value)} has more digits or decimals than the field takes (at most ${maxDecimals} decimals and 15 digits). It is shown as it is, and the field is invalid. Round a calculated amount before passing it in, for example Math.round(x * 100) / 100.`,
        );
    });

    const missing = $derived(failedSubmit && required === true && reading.parsed.ok && reading.parsed.value === null);
    /**
     * The message as it was when a reset began, until the task that decides the reset has run. Svelte
     * empties the text first, which would take the message away and draw it anew if the reset is
     * cancelled: a new live region, announced a second time. Held, the same element stays.
     */
    let heldMessage = $state<string | null>(null);
    const shownError = $derived(
        heldMessage ??
            (error || (shown !== null && shown === issue ? issueMessage : missing ? words.required : "")),
    );

    // ---- the form -----------------------------------------------------------

    /**
     * A reset: the browser puts the input back to the text it was made with,
     * and Svelte follows it; after both, the field goes back to its first
     * number. The form is looked for when the reset happens, so a `form` that
     * changed is the one that counts, and a task that has not run when the
     * field goes is cancelled.
     *
     * Svelte empties a bound input in the capture phase, before the form's own
     * handlers can cancel the reset, so a reset that is cancelled afterwards
     * has already cleared the text. It is put back: the field must not look
     * empty, or valid, while it holds something else. Heard in the capture
     * phase of the window, which is before Svelte's own.
     */
    $effect(() => {
        if (!mounted) return;
        let task: ReturnType<typeof setTimeout> | undefined;
        const reset = (event: Event) => {
            const owner = nativeInput()?.form;
            if (!owner || event.target !== owner) return;
            const textBefore = text;
            const keyBefore = textKey;
            // Svelte empties the text first, which takes the message away with the problem: a reset that is cancelled gives it back.
            const shownBefore = shown;
            const failedBefore = failedSubmit;
            heldMessage = shownError;
            clearTimeout(task);
            task = setTimeout(() => {
                heldMessage = null;
                if (event.defaultPrevented) {
                    if (text !== textBefore) text = textBefore;
                    textKey = keyBefore;
                    failedSubmit = failedBefore;
                    shown = shownBefore;
                    return;
                }
                failedSubmit = false;
                shown = null;
                setText(written(initial));
                if ((value ?? null) !== initial) {
                    value = initial;
                    onchange?.(initial);
                }
            }, 0);
        };
        window.addEventListener("reset", reset, true);
        return () => {
            window.removeEventListener("reset", reset, true);
            clearTimeout(task);
            heldMessage = null;
        };
    });

    onMount(() => {
        const release = watchPresses();
        mounted = true;
        // Typed before the page was interactive: Svelte took the text from the
        // input; the number it stands for was not told yet.
        if (text !== firstText) adoptText();
        return () => {
            cancelShow?.();
            release();
        };
    });

    // ---- the currency or unit ------------------------------------------------

    const adornment = $derived(code ?? (unit?.trim() ? unit.trim() : ""));
    /** What is read out: the currency's name in the locale once the browser can say it, else the code. Only the visible text is on the server. */
    const spoken = $derived.by(() => {
        if (!code) return adornment;
        if (!mounted) return code;
        try {
            return new Intl.DisplayNames([tag], { type: "currency" }).of(code) ?? code;
        } catch {
            return code;
        }
    });
    const describedByIds = $derived([describedBy, adornment ? unitId : ""].filter(Boolean).join(" ") || null);
    const submitted = $derived(numberToPlain(value));
</script>

{#snippet affix()}
    <span class="pe-1 text-sm whitespace-nowrap text-description" data-number-unit>
        <span aria-hidden="true">{adornment}</span>
        <span id={unitId} class="sr-only">{spoken}</span>
    </span>
{/snippet}

<div bind:this={root}>
    <Input
        id={fieldId}
        bind:value={text}
        {label}
        {hideLabel}
        {placeholder}
        {required}
        {disabled}
        {size}
        {variant}
        {message}
        {hint}
        error={shownError}
        {form}
        {readonly}
        inputmode={mode}
        autocomplete="off"
        autocapitalize="off"
        spellcheck={false}
        class={cn("text-end tabular-nums [unicode-bidi:plaintext]", className)}
        trailing={adornment ? affix : undefined}
        aria-describedby={describedByIds}
        data-number-field=""
        oninput={handleInput}
        onblur={handleBlur}
        oninvalid={handleInvalid}
        {...restProps}
    />
    {#if mounted && name}
        <!-- The number, written for machines. Not the field's text, and not before the page runs: a stale or local one would be submitted as an amount. -->
        <input type="hidden" {name} value={submitted} {form} disabled={disabled} />
    {/if}
</div>
