<script lang="ts">
    import Button from "../../../components/atoms/Button.svelte";
    import NumberField from "../../../components/atoms/NumberField.svelte";
    import ZabiStringsProvider from "../../../components/atoms/ZabiStringsProvider.svelte";
    import type { ZabiStrings } from "../../../components/util/zabi-strings.js";
    import type { DemoRendererProps } from "./types";

    let { exampleIndex }: DemoRendererProps = $props();

    let amount = $state<number | null>(1234.5);
    let dollars = $state<number | null>(null);
    let weight = $state<number | null>(2.5);
    let price = $state<number | null>(null);
    let submitted = $state("Nothing sent yet.");

    /** The words an app in Swedish gives once, at its root: what the field says about text that is not a number. */
    const sv: ZabiStrings = {
        numberField: {
            notANumber: (example) => `Skriv ett tal, till exempel ${example}.`,
            ambiguous: (text, decimal, example) =>
                `"${text}" kan tolkas på två sätt. Skriv decimaltecknet som "${decimal}" och utelämna tusentalsavgränsare, till exempel ${example}.`,
            required: "Skriv ett tal.",
            outdated: "Fältets inställningar har ändrats sedan detta skrevs. Skriv in det igen.",
            tooManyDecimals: (max) => (max === 0 ? "Skriv ett heltal, utan decimaler." : `Använd högst ${max} decimaler.`),
            tooManyDigits: (max) => `Använd högst ${max} siffror totalt, decimaler inräknade. Skriv beloppet igen.`,
            belowMin: (min) => `Skriv ${min} eller mer.`,
            aboveMax: (max) => `Skriv ${max} eller mindre.`,
        },
    };

    function send(event: SubmitEvent) {
        event.preventDefault();
        const data = new FormData(event.currentTarget as HTMLFormElement);
        submitted = JSON.stringify(Object.fromEntries(data.entries()));
    }
</script>

<div class="w-full max-w-xs">
    {#if exampleIndex === 0}
        <ZabiStringsProvider strings={sv}>
            <NumberField
                label="Belopp"
                locale="sv"
                currency="SEK"
                bind:value={amount}
                hint="Skriv 1 234,50 eller klistra in 1 234,50 kr"
            />
        </ZabiStringsProvider>
        <p class="mt-2 text-sm text-description" data-testid="number-field-demo-value">
            Värdet är {amount === null ? "tomt" : amount}.
        </p>
    {:else if exampleIndex === 1}
        <NumberField label="Amount" locale="en-US" currency="USD" min={0} bind:value={dollars} hint="Between 0 and 1,000,000" max={1000000} />
        <p class="mt-2 text-sm text-description" data-testid="number-field-demo-value">
            The value is {dollars === null ? "empty" : dollars}.
        </p>
    {:else if exampleIndex === 2}
        <ZabiStringsProvider strings={sv}>
            <NumberField label="Vikt" locale="sv" unit="kg" decimals={3} min={0} bind:value={weight} />
        </ZabiStringsProvider>
    {:else}
        <form class="space-y-4" onsubmit={send} data-testid="number-field-demo-form">
            <NumberField label="Price excl. VAT" name="price" locale="en-GB" currency="GBP" required bind:value={price} />
            <div class="flex flex-wrap gap-2">
                <Button type="submit">Send</Button>
                <Button type="reset" variant="secondary">Reset</Button>
            </div>
            <p class="text-sm text-description" data-testid="number-field-demo-sent">{submitted}</p>
        </form>
    {/if}
</div>
