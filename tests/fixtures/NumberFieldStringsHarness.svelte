<script lang="ts">
    import NumberField from "../../src/components/atoms/NumberField.svelte";
    import ZabiStringsProvider from "../../src/components/atoms/ZabiStringsProvider.svelte";
    import type { NumberFieldStrings } from "../../src/components/util/number-field";

    /**
     * A NumberField in a form, under a `ZabiStringsProvider` whose `numberField`
     * entry is `words`: for the test that no message of the field is English
     * that the app cannot replace.
     */
    let { words, ...own }: { words: Partial<NumberFieldStrings>; [key: string]: unknown } = $props();

    // svelte-ignore state_referenced_locally
    let options = $state<Record<string, unknown>>({ ...own });
    let value = $state<number | null>(null);

    export function setOptions(next: Record<string, unknown>) {
        Object.assign(options, next);
    }
</script>

<ZabiStringsProvider strings={{ numberField: words }}>
    <form data-testid="form">
        <NumberField label="Belopp" name="amount" bind:value {...options} />
        <button type="submit">Send</button>
    </form>
</ZabiStringsProvider>
