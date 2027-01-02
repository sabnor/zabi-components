<script lang="ts">
    import MonthField from "../../src/components/atoms/MonthField.svelte";
    import FormField from "../../src/components/molecules/FormField.svelte";
    import type { MonthFieldStrings } from "../../src/components/util/month-field";

    /** A MonthField, bound, in a form; optionally inside a FormField. */
    interface Props {
        initialValue?: string;
        inFormField?: boolean;
        fieldError?: string;
        label?: string;
        hideLabel?: boolean;
        hint?: string;
        error?: string;
        min?: string;
        max?: string;
        required?: boolean;
        disabled?: boolean;
        readonly?: boolean;
        size?: "sm" | "md" | "lg";
        locale?: string | string[];
        format?: Intl.DateTimeFormatOptions;
        placeholder?: string;
        strings?: Partial<MonthFieldStrings>;
        openAt?: string;
        dir?: "ltr" | "rtl";
        onpick?: (value: string) => void;
        onfieldchange?: (event: Event) => void;
        onfieldinput?: (event: Event) => void;
        oninvalid?: (event: Event) => void;
        onsubmitted?: (data: Record<string, FormDataEntryValue>) => void;
    }

    let {
        initialValue = "",
        inFormField = false,
        fieldError,
        label = "Expires",
        hideLabel,
        hint,
        error,
        min,
        max,
        required,
        disabled,
        readonly,
        size,
        locale,
        format,
        placeholder,
        strings,
        openAt,
        dir,
        onpick,
        onfieldchange,
        onfieldinput,
        oninvalid,
        onsubmitted,
    }: Props = $props();

    // svelte-ignore state_referenced_locally
    let value = $state(initialValue);

    function submit(event: SubmitEvent) {
        event.preventDefault();
        onsubmitted?.(Object.fromEntries(new FormData(event.currentTarget as HTMLFormElement)));
    }
</script>

<output data-testid="state">{value}</output>

<form onsubmit={submit} {dir}>
    {#if inFormField}
        <FormField {label} description={hint} error={fieldError} {required} {disabled}>
            {#snippet control(props)}
                <MonthField hideLabel name="expires" bind:value {min} {max} {locale} {format} {placeholder} {strings} {...props} />
            {/snippet}
        </FormField>
    {:else}
        <MonthField
            {label}
            {hideLabel}
            name="expires"
            bind:value
            {hint}
            {error}
            {min}
            {max}
            {required}
            {disabled}
            {readonly}
            {size}
            {locale}
            {format}
            {placeholder}
            {strings}
            {openAt}
            {onpick}
            onchange={onfieldchange}
            oninput={onfieldinput}
            {oninvalid}
            data-testid="field"
        />
    {/if}
    <button type="submit">Send</button>
</form>
<button type="button" data-testid="set-outside" onclick={() => (value = "2031-02")}>Set from outside</button>
