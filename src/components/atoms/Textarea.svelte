<script lang="ts">
    import type { HTMLTextareaAttributes } from 'svelte/elements';
    import type { SemanticVariant, SizeVariant } from '../types/variants.js';
    import { generateId } from "../util/ssr-safe.js";
    import { formFieldId } from "../util/form-field.js";
    import { defaultControlSize } from "../util/control-size.js";
    import { cn } from "../util/cn.js";
    import { fieldDescribedBy, fieldMessageState, type TextareaCount, type FieldError, firstFieldError, type FieldRequired, fieldRequiredState } from "../util/field.js";
    import FieldMessages from "./FieldMessages.svelte";

    /**
     * Other attributes (`autocomplete`, `inputmode`, `maxlength`,
     * `enterkeyhint`, `data-*`, `onchange`, ...) land on the `<textarea>`.
     */
    type Props = Omit<
        HTMLTextareaAttributes,
        | 'class'
        | 'value'
        | 'id'
        | 'name'
        | 'placeholder'
        | 'required'
        | 'disabled'
        | 'rows'
        | 'oninput'
        | 'aria-describedby'
    > & {
        id?: string;
        value?: string;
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
        loading?: boolean;
        rows?: number;
        /**
         * The resize grip. `auto` (default): the browser's vertical grip with a mouse or
         * trackpad, none on a touch screen, where dragging it scrolls the page. `vertical`
         * shows it everywhere, `none` never. With `autogrow` there is no grip.
         */
        resize?: 'auto' | 'none' | 'vertical';
        /**
         * The padding and the text size, as on Input: `sm`, `md` or `lg`.
         * The height still comes from `rows`, or from `autogrow`; a one-row field is
         * 34, 42 and 50px tall, and at least 44px on a touch screen. Below the `sm`
         * breakpoint the text is 16px at every size.
         * Without it, that of the nearest `ZabiSizeProvider`, or `md`.
         */
        size?: SizeVariant;
        /** The field grows with its content, from `rows` up to `maxRows`, and scrolls after that. */
        autogrow?: boolean;
        /** The tallest an `autogrow` field gets, in rows. Without it the field has no limit. */
        maxRows?: number;
        variant?: SemanticVariant;
        /** Status text under the field. Shown with a `success`, `warning` or `error` variant; for neutral help, use `hint`. */
        message?: string;
        /** Help text under the field, read out with it. */
        hint?: string;
        /** An error under the field. It marks the field invalid and is announced; it wins over `variant` and `message`. One message, or a list, of which the first is shown; an empty list is no error. */
        error?: FieldError;
        /**
         * A character count under the field, at the end of the line the hint is on. It needs
         * `maxlength`; without one nothing is shown. It is part of the field's description
         * (`aria-describedby`) and is not a live region, so it is not read out at every key.
         */
        count?: boolean;
        /** The count is shown from this many characters on. `0` (default): always. */
        countFrom?: number;
        /** The words of the count, for the page's language. Default: "12 / 2000". */
        countText?: (count: TextareaCount) => string;
        oninput?: (event: Event) => void;
        /** Ids of other elements that describe the field. The hint and the message are added after them. */
        "aria-describedby"?: string | null;
    };

    let {
        id: idProp,
        value = $bindable<Exclude<Props["value"], undefined>>(),
        name = '',
        class: className = '',
        label = '',
        hideLabel = false,
        placeholder = '',
        required = false,
        disabled = false,
        loading = false,
        rows = 4,
        resize = 'auto',
        size: sizeGiven,
        autogrow = false,
        maxRows,
        variant = 'default',
        message = '',
        hint = '',
        error: errorGiven = "",
        count = false,
        countFrom = 0,
        countText,
        oninput,
        'aria-describedby': describedBy,
        ...restProps
    }: Props = $props();

    const defaultSize = defaultControlSize();
    const size = $derived(sizeGiven ?? defaultSize());

    /** `required` (true) is the native attribute; `"mark"` only says so. */
    const requiredState = $derived(fieldRequiredState(required));

    /** The one message shown: `error`, or the first of a list. */
    const error = $derived(firstFieldError(errorGiven));

    // No fallback on a bindable prop: Svelte refuses `bind:…={undefined}` on
    // one that has a fallback (`props_invalid_value`), and a page that throws
    // while it hydrates never becomes interactive. The default is applied
    // here instead: at once, for the server and the first render, and again
    // whenever a parent hands back `undefined`.
    const applyDefaults = () => {
        if (value === undefined) value = '';
    };
    applyDefaults();
    $effect.pre(applyDefaults);

    const fallbackId = generateId('textarea');
    const textareaId = $derived(idProp ?? fallbackId);
    const labelledBy = formFieldId();
    /** The name of a field whose label is not drawn. One the app gives wins, and so does a FormField's label. */
    const hiddenName = $derived(
        restProps["aria-label"] ??
            (hideLabel && label && !restProps["aria-labelledby"] && labelledBy() !== textareaId ? label : undefined),
    );
    const isDisabled = $derived(disabled || loading);

    const status = $derived(fieldMessageState({ variant, message, hint, error }));

    // The count: only with a `maxlength`, and only once `countFrom` is reached.
    // The length is the one `maxlength` counts (UTF-16 units).
    const countMax = $derived(Number(restProps.maxlength));
    const countLength = $derived((value ?? '').length);
    const showCount = $derived(
        count && Number.isFinite(countMax) && countMax > 0 && countLength >= countFrom,
    );
    const countLabel = $derived.by(() => {
        if (!showCount) return '';
        const state = { length: countLength, max: countMax, remaining: Math.max(0, countMax - countLength) };
        return countText ? countText(state) : `${state.length} / ${state.max}`;
    });
    const countId = $derived(`${textareaId}-count`);
    // The caller's ids, the hint and the message, then the count.
    const fieldDescription = $derived(
        [fieldDescribedBy(textareaId, status, describedBy), showCount ? countId : '']
            .filter(Boolean)
            .join(' ') || undefined,
    );

    const variantClass = $derived(() => {
        return status.variant === 'success'
            ? 'border-success focus-visible:border-success'
            : status.variant === 'warning'
              ? 'border-warning focus-visible:border-warning'
              : status.variant === 'error'
                ? 'border-error focus-visible:border-error'
                : 'border-input-border enabled:hover:border-input-border-hover';
    });

    const resizeClass = $derived(
        autogrow || resize === 'none'
            ? 'resize-none'
            : resize === 'vertical'
              ? 'resize-y'
              : 'resize-y pointer-coarse:resize-none',
    );

    // The size, as on Input: `sm` and `md` share the side padding and the 14px
    // text, `lg` has 16px of each. The padding above and below is what makes a
    // row of text a field of about Input's height: 34, 42 and 50px for one row
    // (Input: 32, 40 and 48px; a row here is a whole 24px line, and the two
    // borders come on top, as they always have at `md`). `sm` and `md` are
    // never under 44px tall on a touch screen, as Input's are not (`coarse`).
    const SIZES = {
        sm: { box: 'px-3 py-1 text-sm max-sm:text-base leading-6', pad: 0.5, coarse: true },
        md: { box: 'px-3 py-2 text-sm max-sm:text-base leading-6', pad: 1, coarse: true },
        lg: { box: 'px-4 py-3 text-base leading-6', pad: 1.5, coarse: false },
    } as const;
    const sizing = $derived(SIZES[size] ?? SIZES.md);

    // Autogrow: `field-sizing: content` where the browser has it, held between
    // `rows` and `maxRows` lines (`leading-6`, plus the padding of the size and
    // the two borders, since the box is border-box). Elsewhere the height is
    // measured from the content after each change; the same two limits clamp it.
    // The two heights are custom properties that classes read, not inline
    // `min-height` and `max-height`: an inline minimum wins over every class,
    // the 44px one of a touch screen among them.
    const linesHeight = (lines: number) => `calc(${lines * 1.5 + sizing.pad}rem + 2px)`;
    const minHeight = $derived(autogrow ? linesHeight(Math.max(1, rows)) : undefined);
    const maxHeight = $derived(
        autogrow && maxRows !== undefined ? linesHeight(Math.max(rows, maxRows)) : undefined,
    );
    const heightClasses = $derived(
        cn(
            // One rule for the minimum on a touch screen: 44px, or the rows when they are taller.
            minHeight && 'min-h-(--zabi-textarea-min)',
            sizing.coarse &&
                (minHeight
                    ? 'pointer-coarse:min-h-[max(var(--zabi-textarea-min),2.75rem)]'
                    : 'pointer-coarse:min-h-11'),
            maxHeight && 'max-h-(--zabi-textarea-max)',
        ),
    );

    let element: HTMLTextAreaElement | undefined = $state();

    $effect(() => {
        void value;
        if (!autogrow || !element) return;
        if (typeof CSS !== 'undefined' && CSS.supports?.('field-sizing', 'content')) return;
        const field = element;
        field.style.height = 'auto';
        field.style.height = `${field.scrollHeight + field.offsetHeight - field.clientHeight}px`;
        return () => {
            field.style.height = '';
        };
    });

    // 16px below `sm`: iOS Safari zooms the page when a focused field is smaller.
    const textareaClasses = $derived(() => {
        const baseClasses =
            // `block`: as an inline box it stood on a text line, which left 7px of room under it.
            'focus-ring block w-full border bg-input hover:bg-input-hover focus-visible:bg-input-focus disabled:bg-input-disabled rounded-control transition-colors duration-(--duration-base) placeholder:text-input-placeholder text-body focus:outline-none focus-visible:outline-none disabled:text-action-disabled-text disabled:cursor-not-allowed';

        return cn(`${baseClasses} ${sizing.box} ${heightClasses} ${resizeClass} ${variantClass()} ${className}`);
    });

    const labelClasses = $derived(
        // A required field's asterisk is drawn by the label's ::after, with an empty
        // alternative text: the label's text and the field's name stay the words
        // alone, and the native `required` is what a screen reader says.
        () => (required ? "mb-2 block text-sm font-medium text-label after:ms-1 after:text-error after:content-['*'_/_'']" : 'mb-2 block text-sm font-medium text-label'),
    );

    function handleInput(event: Event) {
        const target = event.target as HTMLTextAreaElement;
        value = target.value;
        oninput?.(event);
    }
</script>

<!-- `field-sizing: content` makes the longest word the least width of the field, and a grid
or a flex row around it grew to that. Contained, the field only grows in height; 12rem is
what it asks for where the width comes from the content. -->
<div class={autogrow ? 'min-w-0' : undefined}>
    {#if label && !hideLabel}
        <label for={textareaId} data-field-label class={labelClasses()}>{label}</label>
    {/if}
    <div class={cn('relative', autogrow && '[contain:inline-size] [contain-intrinsic-inline-size:12rem]')}>
        <textarea
            bind:this={element}
            id={textareaId}
            {name}
            bind:value
            {placeholder}
            required={requiredState.enforced}
            disabled={isDisabled}
            {rows}
            class={textareaClasses()}
            style:field-sizing={autogrow ? 'content' : undefined}
            style:--zabi-textarea-min={minHeight}
            style:--zabi-textarea-max={maxHeight}
            style:overflow-y={maxHeight ? 'auto' : undefined}
            oninput={handleInput}
            aria-invalid={status.variant === 'error' ? 'true' : undefined}
            aria-required={required ? 'true' : undefined}
            aria-busy={loading ? 'true' : undefined}
            aria-describedby={fieldDescription}
            {...restProps}
            aria-label={hiddenName}
        ></textarea>
        {#if loading}
            <span
                class="pointer-events-none absolute top-3 right-3 flex items-center text-description"
                aria-hidden="true"
            >
                <span
                    class="inline-block size-5 shrink-0 animate-spin rounded-full border-2 border-current border-t-transparent opacity-70 motion-reduce:animate-pulse"
                ></span>
            </span>
        {/if}
    </div>
    {#if showCount}
        <!-- The count ends the line the hint starts. Not a live region: it is read with the field. -->
        <div class="flex items-start gap-3">
            <div class="min-w-0 flex-1">
                <FieldMessages fieldId={textareaId} {status} {hint} />
            </div>
            <p id={countId} class="mt-2 shrink-0 text-sm text-description tabular-nums" data-textarea-count>
                {countLabel}
            </p>
        </div>
    {:else}
        <FieldMessages fieldId={textareaId} {status} {hint} />
    {/if}
</div>
