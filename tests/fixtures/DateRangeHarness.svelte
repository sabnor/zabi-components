<script lang="ts">
    import DateRangeField from "../../src/components/molecules/DateRangeField.svelte";
    import type { DateRange, DateRangeFieldStrings } from "../../src/components/util/date-range";

    /**
     * DateRangeField bound to `start` and `end`, in a form that can be sent
     * and reset. `formMode` moves the fields relative to their form:
     * `inside` (the usual), `outside` (after form `f1`, belonging to it by
     * the `form` attribute), `other` (inside form `f2`, belonging to `f1`).
     */
    interface Props {
        initialStart?: string;
        initialEnd?: string;
        label?: string;
        hideLabel?: boolean;
        hint?: string;
        describedBy?: string;
        error?: string;
        min?: string;
        max?: string;
        required?: boolean;
        disabled?: boolean;
        readonly?: boolean;
        size?: "sm" | "md" | "lg";
        locale?: string;
        picker?: "library" | "native";
        strings?: Partial<DateRangeFieldStrings>;
        startName?: string;
        endName?: string;
        formMode?: "inside" | "outside" | "other";
        onrangechange?: (range: DateRange) => void;
        onsubmitted?: (data: Record<string, FormDataEntryValue>) => void;
    }

    let {
        initialStart = "",
        initialEnd = "",
        label = "Report period",
        hideLabel,
        hint,
        describedBy,
        error,
        min,
        max,
        required,
        disabled,
        readonly,
        size,
        locale,
        picker,
        strings,
        startName = "from",
        endName = "to",
        formMode = "inside",
        onrangechange,
        onsubmitted,
    }: Props = $props();

    // svelte-ignore state_referenced_locally
    let start = $state<string | undefined>(initialStart);
    // svelte-ignore state_referenced_locally
    let end = $state<string | undefined>(initialEnd);

    function submit(event: SubmitEvent) {
        event.preventDefault();
        onsubmitted?.(Object.fromEntries(new FormData(event.currentTarget as HTMLFormElement)));
    }
</script>

<output data-testid="state">{start ?? "undefined"}|{end ?? "undefined"}</output>
<button type="button" data-testid="outside" onclick={() => ((start = "2026-11-02"), (end = "2026-11-09"))}>Set from outside</button>
<button type="button" data-testid="reverse-outside" onclick={() => ((start = "2026-12-20"), (end = "2026-12-10"))}>Reverse from outside</button>
<button type="button" data-testid="outside-undefined" onclick={() => ((start = undefined), (end = undefined))}>Unset from outside</button>

{#snippet range(formId?: string)}
    <DateRangeField
        {label}
        {hideLabel}
        {hint}
        aria-describedby={describedBy}
        {error}
        {min}
        {max}
        {required}
        {disabled}
        {readonly}
        {size}
        {locale}
        {picker}
        {strings}
        {startName}
        {endName}
        form={formId}
        bind:start
        bind:end
        {onrangechange}
        data-testid="range"
    />
{/snippet}

{#if formMode === "inside"}
    <form onsubmit={submit} data-testid="form">
        {@render range()}
        <button type="submit">Send</button>
        <button type="reset">Reset</button>
    </form>
{:else if formMode === "outside"}
    <form id="f1" onsubmit={submit} data-testid="form">
        <button type="submit">Send</button>
        <button type="reset">Reset f1</button>
    </form>
    {@render range("f1")}
{:else}
    <form id="f1" onsubmit={submit} data-testid="form">
        <button type="submit">Send</button>
        <button type="reset">Reset f1</button>
    </form>
    <form id="f2" onsubmit={submit}>
        {@render range("f1")}
        <button type="reset">Reset f2</button>
    </form>
{/if}
