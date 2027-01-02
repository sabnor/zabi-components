<script lang="ts">
    import { onMount } from 'svelte';
    import MonthField from '../../components/atoms/MonthField.svelte';
    import FormField from '../../components/molecules/FormField.svelte';
    import { formatMonth } from '../../components/util/date.js';

    interface Props {
        /** The value the field starts with; empty for none. */
        startValue?: string;
        label?: string;
        hint?: string;
        error?: string;
        min?: string;
        max?: string;
        required?: boolean;
        disabled?: boolean;
        readonly?: boolean;
        size?: 'sm' | 'md' | 'lg';
        /** Put the field inside a FormField, which then supplies the label. */
        inFormField?: boolean;
        /** Language of the month names; empty for the page's own. */
        locale?: string;
        format?: Intl.DateTimeFormatOptions;
        placeholder?: string;
        /** Where an empty field's sheet opens, as YYYY-MM. */
        openAt?: string;
        /** Presses the field once the story has mounted, so its sheet is open. */
        openOnMount?: boolean;
        /** Lays the story out right to left. */
        rtl?: boolean;
    }

    let {
        startValue = '2026-10',
        label = 'Expires',
        hint,
        error,
        min,
        max,
        required = false,
        disabled = false,
        readonly = false,
        size = 'md',
        inFormField = false,
        locale = 'en-GB',
        format,
        placeholder,
        openAt,
        openOnMount = false,
        rtl = false,
    }: Props = $props();

    // svelte-ignore state_referenced_locally
    let value = $state(startValue);
    let host: HTMLDivElement | undefined = $state();

    onMount(() => {
        if (!openOnMount) return;
        // After the field has swapped its native input for the control that opens the sheet.
        const timer = setTimeout(() => host?.querySelector<HTMLElement>('[aria-expanded]')?.click(), 50);
        return () => clearTimeout(timer);
    });
</script>

<div bind:this={host} class="max-w-xs space-y-3" dir={rtl ? 'rtl' : undefined}>
    {#if inFormField}
        <FormField {label} description={hint} {error} {required} {disabled}>
            {#snippet control(props)}
                <MonthField hideLabel bind:value {min} {max} {size} locale={locale || undefined} {format} {placeholder} {openAt} {...props} />
            {/snippet}
        </FormField>
    {:else}
        <MonthField
            {label}
            name="month"
            bind:value
            {hint}
            {error}
            {min}
            {max}
            {required}
            {disabled}
            {readonly}
            {size}
            locale={locale || undefined}
            {format}
            {placeholder}
            {openAt}
        />
    {/if}
    <p class="text-sm text-description">
        value: {value || 'empty'}{value ? `, as text: ${formatMonth(value, locale || undefined)}` : ''}
    </p>
</div>
