<script lang="ts">
    import NumberField from "../../src/components/atoms/NumberField.svelte";
    import ZabiStringsProvider from "../../src/components/atoms/ZabiStringsProvider.svelte";
    import type { NumberFieldStrings, NumberIssue } from "../../src/components/util/number-field";

    /**
     * A NumberField bound to state of the page, with what the page knows
     * about it written out: the bound value, how often `onchange` ran, the
     * last issue, and the form's submitted data.
     *
     * The field's options live in state that a test changes through the
     * exports below (`setOptions`, `setValue`, `clear`), the way an app
     * changes its locale or currency while the field is on the page.
     */
    interface Props {
        initial?: number | null;
        inForm?: boolean;
        name?: string;
        label?: string;
        locale?: string;
        currency?: string;
        unit?: string;
        decimals?: number;
        min?: number;
        max?: number;
        required?: boolean;
        disabled?: boolean;
        readonly?: boolean;
        hint?: string;
        error?: string;
        size?: "sm" | "md" | "lg";
        form?: string;
        strings?: Partial<NumberFieldStrings>;
        provider?: boolean;
        describedBy?: string;
        /** Two forms and one that cancels its reset, beside the field, for `form="…"`. */
        externals?: boolean;
    }

    let {
        initial = null,
        inForm = false,
        name = "amount",
        label = "Amount",
        provider = false,
        describedBy,
        externals = false,
        ...own
    }: Props = $props();

    // svelte-ignore state_referenced_locally
    let value = $state<number | null>(initial);
    // svelte-ignore state_referenced_locally
    let options = $state<Record<string, unknown>>({ ...own });
    let changes = $state(0);
    let issue = $state<NumberIssue | null>(null);
    let sent = $state("");
    let submits = $state(0);
    let field = $state<ReturnType<typeof NumberField> | undefined>();

    export function setOptions(next: Record<string, unknown>) {
        Object.assign(options, next);
    }
    export function setValue(next: number | null) {
        value = next;
    }
    export function clear() {
        (field as unknown as { clear(): void }).clear();
    }

    function send(event: SubmitEvent) {
        event.preventDefault();
        submits += 1;
        sent = JSON.stringify(Object.fromEntries(new FormData(event.currentTarget as HTMLFormElement).entries()));
    }

    const sv = {
        numberField: {
            notANumber: (example: string) => `Skriv ett tal, till exempel ${example}.`,
            required: "Skriv ett tal.",
            outdated: "Fältets inställningar har ändrats sedan detta skrevs. Skriv in det igen.",
            ambiguous: (text: string, decimal: string, example: string) =>
                `"${text}" kan tolkas på två sätt. Skriv decimaltecknet som "${decimal}" och utelämna tusentalsavgränsare, till exempel ${example}.`,
            tooManyDecimals: (max: number) => `Högst ${max} decimaler.`,
            tooManyDigits: (max: number) => `Högst ${max} siffror.`,
            belowMin: (min: string) => `Minst ${min}.`,
            aboveMax: (max: string) => `Högst ${max}.`,
        },
    };
</script>

{#snippet control()}
    <NumberField
        bind:this={field}
        {label}
        {name}
        bind:value
        onchange={() => (changes += 1)}
        onissuechange={(next) => (issue = next)}
        aria-describedby={describedBy}
        {...options}
    />
{/snippet}

{#snippet body()}
    {#if inForm}
        <form onsubmit={send} data-testid="form">
            {@render control()}
            <button type="submit">Send</button>
            <button type="reset">Reset</button>
        </form>
    {:else}
        {@render control()}
    {/if}
{/snippet}

{#if provider}
    <ZabiStringsProvider strings={sv}>
        {@render body()}
    </ZabiStringsProvider>
{:else}
    {@render body()}
{/if}

{#if externals}
    <form id="ext-a" data-testid="ext-a"><button type="reset" data-testid="ext-a-reset">Reset A</button></form>
    <form id="ext-b" data-testid="ext-b"><button type="reset" data-testid="ext-b-reset">Reset B</button></form>
    <form id="ext-cancel" data-testid="ext-cancel" onreset={(event) => event.preventDefault()}>
        <button type="reset" data-testid="ext-cancel-reset">Reset, cancelled</button>
    </form>
{/if}

<button type="button" data-testid="set-5" onclick={() => (value = 5)}>Set 5</button>
<button type="button" data-testid="set-null" onclick={() => (value = null)}>Clear</button>
<button type="button" data-testid="set-negative-zero" onclick={() => (value = -0)}>-0</button>
<button type="button" data-testid="set-nan" onclick={() => (value = Number.NaN)}>NaN</button>
<output data-testid="value">{value === null ? "null" : String(value)}</output>
<output data-testid="negative-zero">{Object.is(value, -0)}</output>
<output data-testid="changes">{changes}</output>
<output data-testid="issue">{issue ?? "none"}</output>
<output data-testid="sent">{sent}</output>
<output data-testid="submits">{submits}</output>
