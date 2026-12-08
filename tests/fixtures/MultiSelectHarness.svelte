<script lang="ts">
    import MultiSelect from "../../src/components/molecules/MultiSelect.svelte";
    import ZabiStringsProvider from "../../src/components/atoms/ZabiStringsProvider.svelte";
    import type { MultiSelectStrings } from "../../src/components/util/multi-select.js";
    import type { ZabiStrings } from "../../src/components/util/zabi-strings.js";

    /** A MultiSelect in a form with a bound value shown as text, an outside button, and an outer key listener. */
    interface Props {
        initial?: string[];
        name?: string;
        required?: boolean;
        onchange?: (value: string[]) => void;
        onOuterKey?: (event: KeyboardEvent) => void;
        oninvalid?: (event: Event) => void;
        provider?: ZabiStrings;
        strings?: Partial<MultiSelectStrings>;
    }

    let { initial = ["sto"], name = "", required = false, oninvalid, onchange, onOuterKey, provider, strings }: Props = $props();

    const options = [
        { value: "sto", label: "Stockholm" },
        { value: "got", label: "Göteborg" },
        { value: "mal", label: "Malmö" },
        { value: "ume", label: "Umeå" },
    ];

    // svelte-ignore state_referenced_locally
    let value = $state<string[]>([...initial]);
</script>

{#snippet field()}
    <!-- svelte-ignore a11y_no_noninteractive_element_interactions -->
    <form onkeydown={(event) => onOuterKey?.(event)}>
        <MultiSelect label="Cities" {options} {name} {required} {strings} {onchange} {oninvalid} bind:value />
        <button type="reset">Reset</button>
    </form>
    <button type="button" onclick={() => (value = ["ume", "mal"])}>Set outside</button>
    <output data-testid="bound">{value.join(",")}</output>
{/snippet}

{#if provider}
    <ZabiStringsProvider strings={provider}>
        {@render field()}
    </ZabiStringsProvider>
{:else}
    {@render field()}
{/if}
