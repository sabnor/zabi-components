<script lang="ts">
    import ChevronDown from "@lucide/svelte/icons/chevron-down";
    import type { Snippet } from "svelte";
    import type { HTMLAnchorAttributes, HTMLButtonAttributes } from "svelte/elements";
    import { defaultControlSize } from "../util/control-size.js";
    import { cn } from "../util/cn.js";
    import { fieldDescribedBy, fieldMessageState, type FieldError, firstFieldError, type FieldRequired } from "../util/field.js";
    import { FIELD_CONTROL_TRIGGER, fieldControlEdge, fieldControlSize } from "../util/field-control.js";
    import { generateId } from "../util/ssr-safe.js";
    import { zabiCommonStrings } from "../util/zabi-strings.js";
    import FieldMessages from "./FieldMessages.svelte";

    /**
     * A field-shaped trigger that opens whatever the app gives it, usually its
     * own BottomSheet: the app owns the list, the search and the value. It
     * looks like a Select of the same `size` and is one control: a `<button>`
     * (a link with `href`) named by its label and its current value.
     *
     * Other attributes (`data-*`, `aria-*`, `onfocus`, ...) land on that
     * element. The component does not open anything: `onclick` does, and the
     * app sets `expanded` while its sheet is open.
     *
     * `appearance="row"` is the same control as a row, for a sidebar's project
     * or account switcher: no box, so it sits flush with the navigation rows
     * around it (same radius, hover and pressed fills), full width, chevron
     * kept. Name it with `label` or, without a visible one, `aria-label`.
     * A `success`, `warning` or `error` status keeps its edge colour on the
     * row, which reads as a ring around it, and its message below.
     *
     * It is a select-only combobox, as Select's trigger is: a control that
     * shows a value and opens something to choose another from. That is the
     * role when it opens a dialog or a listbox (`haspopup`, `"dialog"` by
     * default) and has a name of its own: `label`, `aria-label`,
     * `aria-labelledby` or a `<label for>` elsewhere, FormField's say. The
     * name is then the label alone and the value is what the control shows,
     * so a screen reader says "Start date, combobox, 6 Oct 2026". As a
     * combobox it can say what a button cannot: `aria-invalid` with an
     * `error`, `aria-required` with `required`, and `aria-expanded` always
     * (false while `expanded` is not given). The Down arrow opens it, as
     * Enter and Space do: it presses the control.
     *
     * It stays a plain button when it opens a menu (`haspopup="menu"` or
     * `"true"`), which a combobox cannot, and when nothing names it: a
     * combobox is not named by its content, so the value would be all there
     * is and the control would have no name. A button is named by its label
     * and its value together, cannot be invalid or required, and says
     * "(required)", the shared word (`common.required`), in its name
     * instead: "Start date, (required), 6 Oct 2026". With `href` it is a link.
     *
     * With an error the control has `data-invalid="true"` whatever it is, so
     * a form that moves focus to its first wrong field can look for
     * `[aria-invalid="true"], [data-invalid="true"]`. The message is in the
     * control's description either way.
     *
     * `required` also draws the label's asterisk, as Input does, when the
     * field owns the label.
     */
    type Props = Omit<
        HTMLButtonAttributes,
        | "class"
        | "value"
        | "name"
        | "disabled"
        | "type"
        | "onclick"
        | "aria-describedby"
        | "aria-haspopup"
        | "aria-expanded"
        | "aria-controls"
        | "children"
    > & {
        /** Extra classes for the host element. */
        class?: string;
        /** Id of the control. Omit to auto-generate. */
        id?: string;
        /** The label above the field. It is part of the control's name. */
        label?: string;
        /** The text of what is chosen. It is display text; `formValue` is what a form sends. */
        value?: string;
        /** Shown in the placeholder colour while there is no `value`. */
        placeholder?: string;
        /** An icon or an avatar before the text. */
        leading?: Snippet;
        /** Replaces the chevron at the end: a calendar or a clock, say. It is decoration, so it should be `aria-hidden`. */
        trailing?: Snippet;
        /** Replaces the value text, for rich content. The control is still named by `value`, so give that too. */
        children?: Snippet;
        /**
         * How many lines the value may take. `"all"` wraps it, between words
         * and inside a word too long for the field, and the control grows
         * with it, the chevron centred: a pub's name stays readable at 200 %
         * text. `2` cuts it after two lines, `1` after one, with "…".
         * Default `"all"`.
         */
        lines?: 1 | 2 | "all";
        /** Without it, that of the nearest `ZabiSizeProvider`, or `md`. */
        size?: "sm" | "md" | "lg";
        /** `"field"` is the boxed field; `"row"` has no edge, fill or shadow at rest and fills on hover and press, as a navigation row. Default `"field"`. */
        appearance?: "field" | "row";
        disabled?: boolean;
        /** Sets `aria-required` on the combobox and draws the asterisk of the label. A plain button (see above) reads "(required)" in its name instead, which needs a `label`. `"mark"` is the same here: the field has no native `required`. */
        required?: FieldRequired;
        /** Status text under the field. Shown with a `success`, `warning` or `error` variant; for neutral help, use `hint`. */
        message?: string;
        variant?: "default" | "success" | "warning" | "error";
        /** Help text under the field, read out with it. */
        hint?: string;
        /**
         * An error under the field, announced: the error edge colour, the
         * described-by message, `aria-invalid` on the combobox and
         * `data-invalid` on the control. It wins over `variant` and `message`.
         * One message, or a list, of which the first is shown; an empty list is no error.
         */
        error?: FieldError;
        /** What the control opens: `aria-haspopup`. Default `"dialog"`. A dialog or a listbox makes the control a combobox; a menu leaves it a button. Not put on a link. */
        haspopup?: "dialog" | "listbox" | "menu" | "true";
        /** Whether what it opens is open now: `aria-expanded`, and the chevron turns. Left out, a combobox says it is closed and a plain button says nothing. Not put on a link. */
        expanded?: boolean;
        /** Id of what it opens: `aria-controls`. Give it while `expanded` is true: an open combobox has to say what it opened. */
        controls?: string;
        /** Makes the control a link to this address, which works without scripts: a page that does the picking. With scripts, `onclick` may call `preventDefault()` and open a sheet instead. */
        href?: string;
        /** With `href`: where the link opens. */
        target?: HTMLAnchorAttributes["target"];
        /** With `href`: the link's relationship, such as `noopener`. */
        rel?: HTMLAnchorAttributes["rel"];
        /** The name a hidden input submits `formValue` under. Without it there is no hidden input. */
        name?: string;
        /** What the form submits for the choice, such as an id. */
        formValue?: string;
        /** The inner `<button>` (or `<a>`). Bindable: the app focuses it when its sheet closes, so a keyboard user is back where they were. */
        element?: HTMLButtonElement | HTMLAnchorElement | null;
        /** Ids of other elements that describe the field. The hint and the message are added after them. */
        "aria-describedby"?: string | null;
        onclick?: (event: MouseEvent) => void;
    };

    let {
        class: className = "",
        id: idProp,
        label = "",
        value = "",
        placeholder = "",
        leading,
        trailing,
        children,
        lines = "all",
        size: sizeGiven,
        appearance = "field",
        disabled = false,
        required = false,
        variant = "default",
        message = "",
        hint = "",
        error: errorGiven = "",
        haspopup = "dialog",
        expanded,
        controls,
        href,
        target,
        rel,
        name = "",
        formValue = "",
        element = $bindable(),
        "aria-describedby": describedBy,
        onclick,
        ...restProps
    }: Props = $props();

    const defaultSize = defaultControlSize();
    const size = $derived(sizeGiven ?? defaultSize());

    /** The one message shown: `error`, or the first of a list. */
    const error = $derived(firstFieldError(errorGiven));

    const fallbackId = generateId("picker-field");
    const fieldId = $derived(idProp ?? fallbackId);
    const labelId = $derived(`${fieldId}-label`);
    const valueId = $derived(`${fieldId}-value`);
    const common = zabiCommonStrings();
    const isLink = $derived(href !== undefined && href !== null);

    /**
     * A `<label for>` that is not this component's own: FormField's. It is
     * only known in the browser, so the control is a button in the server's
     * markup and becomes a combobox once the page runs.
     */
    let labelledOutside = $state(false);
    $effect(() => {
        const control = element;
        labelledOutside = !!control && "labels" in control && (control.labels?.length ?? 0) > 0;
    });

    /** See the note at the top: a combobox needs a popup a combobox may have, and a name. */
    const isCombobox = $derived(
        !isLink &&
            (haspopup === "dialog" || haspopup === "listbox") &&
            !!(label || restProps["aria-label"] || restProps["aria-labelledby"] || labelledOutside),
    );

    /** The asterisk is drawn where the field owns the label. */
    const marksRequired = $derived(required && !!label);
    /** A button and a link cannot be required, so the word goes in the name. */
    const saysRequired = $derived(marksRequired && !isCombobox);
    /** The name with the word in it: label, word and value, set apart by commas as a hidden label's name is. */
    const requiredName = $derived(
        saysRequired ? [label, common().required, value === "" ? placeholder : value].filter(Boolean).join(", ") : undefined,
    );

    const status = $derived(fieldMessageState({ variant, message, hint, error }));
    const isEmpty = $derived(value === "");
    const sizeClass = $derived(fieldControlSize(size));

    /** Input's asterisk: drawn by the label, with an empty alternative so a screen reader does not say it. */
    const REQUIRED_MARK = "after:ms-1 after:text-error after:content-['*'_/_'']";

    const isRow = $derived(appearance === "row");

    /**
     * `data-readonly` on the control (DateField, TimeField and MonthField put
     * it there for `readonly`): a value that is shown and cannot be changed.
     * A combobox says so (`aria-readonly`); a plain button has no way to. It
     * keeps its Tab stop, so the value can be read, and loses the pointer
     * cursor and the hover and pressed fills.
     */
    const readOnly = $derived(
        (restProps as Record<string, unknown>)["data-readonly"] !== undefined &&
            (restProps as Record<string, unknown>)["data-readonly"] !== false &&
            (restProps as Record<string, unknown>)["data-readonly"] !== null,
    );

    /** A row has no field surface: the edge is transparent unless a status colours it, and the fills are a navigation row's. */
    const ROW_TRIGGER =
        "focus-ring flex w-full min-w-0 cursor-pointer items-center justify-between gap-2 rounded-control border bg-transparent text-body transition-colors duration-(--duration-base) hover:bg-surface-hover active:bg-surface-active focus:outline-none focus-visible:outline-none disabled:cursor-not-allowed disabled:bg-transparent disabled:text-action-disabled-text";

    const controlClasses = $derived(
        isRow
            ? cn(
                  ROW_TRIGGER,
                  sizeClass.box,
                  sizeClass.text,
                  status.variant === "default" ? "border-transparent" : fieldControlEdge(status.variant),
                  isLink && disabled && "cursor-not-allowed text-action-disabled-text hover:bg-transparent active:bg-transparent",
              )
            : cn(
                  FIELD_CONTROL_TRIGGER,
                  sizeClass.box,
                  sizeClass.text,
                  fieldControlEdge(status.variant),
                  // `disabled:` does not match an `<a>`: a disabled link wears the pair itself.
                  isLink && disabled && "cursor-not-allowed border-input-border bg-input-disabled text-action-disabled-text hover:bg-input-disabled active:bg-input-disabled",
                  // Shown, not changed: nothing about it says a press does something.
                  readOnly && "cursor-default hover:bg-input active:bg-input",
                  readOnly && status.variant === "default" && "enabled:hover:border-input-border",
              ),
    );

    /**
     * A combobox is named by the label alone: the value is its value, and in
     * the name too it would be said twice. A button or a link is named by the
     * label and the value (the placeholder while there is none); without a
     * label the content names it. A caller's own `aria-label` or
     * `aria-labelledby` wins.
     */
    const labelledBy = $derived(
        !label || saysRequired
            ? undefined
            : isCombobox
              ? restProps["aria-label"]
                  ? undefined
                  : labelId
              : `${labelId} ${valueId}`,
    );

    /** The Down arrow opens a combobox (Alt with it too), as the ARIA practices have it. It presses the control, so the app's `onclick` does the opening. */
    function handleKeydown(event: KeyboardEvent & { currentTarget: EventTarget & HTMLButtonElement }) {
        (restProps.onkeydown as ((event: KeyboardEvent) => void) | undefined)?.(event);
        if (!isCombobox || event.defaultPrevented || event.key !== "ArrowDown" || expanded) return;
        if (event.ctrlKey || event.metaKey || event.shiftKey) return;
        event.preventDefault();
        event.currentTarget.click();
    }

    /** A disabled link has no `href`, but a pointer can still press it. */
    function handleLinkClick(event: MouseEvent) {
        if (disabled) {
            event.preventDefault();
            event.stopPropagation();
            return;
        }
        onclick?.(event);
    }
</script>

{#snippet content()}
    {#if leading}
        <span class="flex shrink-0 items-center" data-picker-field-leading>{@render leading()}</span>
    {/if}
    <!-- A value has no colour class of its own, and a disabled control none
    at all: the control's `text-body` and its disabled colour are inherited
    (a colour class here beat the disabled one in Select). -->
    <span
        id={valueId}
        class={cn(
            "min-w-0 flex-1 text-start",
            // The placeholder stays one line with "…" (Z-124); only a value wraps.
            lines === 1 || (isEmpty && !children) ? "truncate" : lines === 2 ? "line-clamp-2 wrap-break-word" : "wrap-break-word",
            isEmpty && !disabled && !children && "text-input-placeholder",
        )}
    >
        {#if children}
            {@render children()}
        {:else}
            {isEmpty ? placeholder : value}
        {/if}
    </span>
    {#if trailing}
        <span class="flex shrink-0 items-center text-description" data-picker-field-trailing>{@render trailing()}</span>
    {:else}
        <ChevronDown
            size={20}
            class={cn(
                "shrink-0 text-description transition-transform duration-(--duration-moderate) motion-reduce:transition-none",
                expanded && "rotate-180",
            )}
            aria-hidden="true"
        />
    {/if}
{/snippet}

<div class={cn("w-full min-w-0", className)}>
    {#if label}
        {#if isLink}
            <!-- A link cannot be a label's control. -->
            <span id={labelId} data-field-label class={cn("mb-2 block text-sm font-medium text-label", marksRequired && REQUIRED_MARK)}>{label}</span>
        {:else}
            <label id={labelId} for={fieldId} data-field-label class={cn("mb-2 block text-sm font-medium text-label", marksRequired && REQUIRED_MARK)}>{label}</label>
        {/if}
    {/if}

    {#if isLink}
        <!-- With `href` the control is a link with its role left native, and
        no `aria-haspopup` or `aria-expanded`: it goes to a page. Disabled, it
        has no `href` and says it is unavailable, as a disabled Button link. -->
        <a
            bind:this={element}
            id={fieldId}
            href={disabled ? undefined : href}
            {target}
            {rel}
            class={controlClasses}
            role={disabled ? "link" : undefined}
            aria-disabled={disabled ? "true" : undefined}
            aria-labelledby={labelledBy}
            aria-describedby={fieldDescribedBy(fieldId, status, describedBy)}
            data-invalid={status.variant === "error" ? "true" : undefined}
            {...(restProps as unknown as HTMLAnchorAttributes)}
            aria-label={restProps["aria-label"] ?? requiredName}
            onclick={handleLinkClick}
        >
            {@render content()}
        </a>
    {:else}
        <button
            bind:this={element}
            type="button"
            id={fieldId}
            {disabled}
            class={controlClasses}
            role={isCombobox ? "combobox" : undefined}
            aria-haspopup={haspopup}
            aria-expanded={isCombobox ? (expanded ?? false) : expanded}
            aria-controls={controls}
            aria-labelledby={labelledBy}
            aria-describedby={fieldDescribedBy(fieldId, status, describedBy)}
            aria-invalid={isCombobox && status.variant === "error" ? "true" : undefined}
            aria-required={isCombobox && required ? "true" : undefined}
            aria-readonly={isCombobox && readOnly ? "true" : undefined}
            data-invalid={status.variant === "error" ? "true" : undefined}
            {...restProps}
            aria-label={restProps["aria-label"] ?? requiredName}
            {onclick}
            onkeydown={handleKeydown}
        >
            {@render content()}
        </button>
    {/if}

    {#if name}
        <input type="hidden" {name} value={formValue} {disabled} />
    {/if}
    <FieldMessages {fieldId} {status} {hint} gap="mt-1" messageClass="w-full" />
</div>
