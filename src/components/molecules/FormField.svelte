<script lang="ts">
    import { type FieldError, type FieldRequired, firstFieldError } from "../util/field.js";
    import { zabiCommonStrings } from "../util/zabi-strings.js";
    import type { Snippet } from 'svelte';
    import { generateId } from "../util/ssr-safe.js";
    import { provideFormFieldId } from "../util/form-field.js";

    import { cn } from "../util/cn.js";
    export type FormFieldControlProps = {
        id: string;
        'aria-describedby'?: string;
        'aria-invalid'?: 'true';
        disabled?: boolean;
        required?: boolean;
        /** For `required="mark"`: the control says it is required and has no native `required`. */
        'aria-required'?: 'true';
    };

    interface Props {
        id?: string;
        label: string;
        description?: string;
        /** An error under the field. One message, or a list, of which the first is shown; an empty list is no error. */
        error?: FieldError;
        /** The asterisk, and `required` for the control. `"mark"` gives the control `aria-required="true"` in its place, so the browser checks nothing. */
        required?: FieldRequired;
        /** Read after the label of a required field, where the asterisk is only seen. */
        requiredLabel?: string;
        disabled?: boolean;
        class?: string;
        labelClass?: string;
        control: Snippet<[FormFieldControlProps]>;
        meta?: Snippet;
    }

    let {
        id: idProp,
        label,
        description,
        error: errorGiven = "",
        required = false,
        requiredLabel: requiredLabelGiven,
        disabled = false,
        class: className = '',
        labelClass = '',
        control,
        meta,
    }: Props = $props();

    /** The one message shown: `error`, or the first of a list. */
    const error = $derived(firstFieldError(errorGiven));

    /** Words many components share: a `ZabiStringsProvider` above this one may give them; else English. */
    const common = zabiCommonStrings();
    const requiredLabel = $derived(requiredLabelGiven ?? common().required);

    const fallbackId = generateId('field');
    const fieldId = $derived(idProp ?? fallbackId);
    // A field with `hideLabel` and this id is named by the label below.
    provideFormFieldId(() => fieldId);
    const descriptionId = $derived(
        description ? `${fieldId}-description` : undefined,
    );
    const errorId = $derived(error ? `${fieldId}-error` : undefined);
    const describedBy = $derived(
        [descriptionId, errorId].filter(Boolean).join(' ') || undefined,
    );
</script>

<div class={cn('space-y-2', className)}>
    <div class="flex items-baseline justify-between gap-3">
        <label
            class={[
                'text-sm font-medium text-label',
                disabled ? 'opacity-60' : '',
                labelClass,
            ]
                .filter(Boolean)
                .join(' ')}
            for={fieldId}
            data-field-label
        >
            {label}
            {#if required}
                <span class="ml-1 text-error" data-field-asterisk aria-hidden="true">*</span>
                <span class="sr-only">{requiredLabel}</span>
            {/if}
        </label>

        {#if meta}
            <div class="text-xs text-description">{@render meta()}</div>
        {/if}
    </div>

    {@render control({
        id: fieldId,
        'aria-describedby': describedBy,
        'aria-invalid': error ? 'true' : undefined,
        disabled,
        required: required === true,
        'aria-required': required === 'mark' ? 'true' : undefined,
    })}

    {#if description}
        <p id={descriptionId} data-field-hint class="text-xs text-description">{description}</p>
    {/if}

    {#if error}
        <p id={errorId} class="text-xs text-error" role="alert">{error}</p>
    {/if}
</div>
