<script lang="ts">
    import MonthField from "../../../components/atoms/MonthField.svelte";
    import FormField from "../../../components/molecules/FormField.svelte";
    import { formatMonth } from "../../../components/util/date.js";
    import type { DemoRendererProps } from "./types";

    let { exampleIndex }: DemoRendererProps = $props();

    let expires = $state("2026-10");
    let swedish = $state("");
    let report = $state("2026-03");
    let started = $state("");
    let card = $state("");
    let inField = $state("2026-10");
    let sized = $state("2026-10");
    let short = $state("2026-10");
    let worded = $state("2026-10");
    let picked = $state("nothing yet");

    const cardError = $derived(card === "" ? "Choose the month the card expires." : "");
</script>

{#if exampleIndex === 0}
    <div class="w-full max-w-xs space-y-3">
        <MonthField label="Expires" name="expires" locale="en-GB" bind:value={expires} required data-testid="month-demo-basic" />
        <p class="text-sm text-description">
            value: <span data-testid="month-demo-basic-value">{expires || "empty"}</span>, as text:
            <span data-testid="month-demo-basic-text">{formatMonth(expires, "en-GB") || "nothing"}</span>
        </p>
    </div>
{:else if exampleIndex === 1}
    <div class="w-full max-w-xs space-y-4">
        <MonthField label="Månad" name="month" locale="sv" bind:value={swedish} placeholder="Välj månad" data-testid="month-demo-swedish" />
        <MonthField label="Report for" locale="en-GB" min="2024-01" max="2026-12" bind:value={report} data-testid="month-demo-limits" />
        <MonthField label="Started" locale="en-GB" openAt="2019-06" max="2026-12" bind:value={started} data-testid="month-demo-open-at" />
        <p class="text-sm text-description">
            <code>locale</code> translates the month names; the library's own words (Clear, Next year) stay English until you pass
            <code>strings</code> or set them once with a <code class="wrap-anywhere">ZabiStringsProvider</code>.
        </p>
    </div>
{:else if exampleIndex === 2}
    <div class="w-full max-w-xs space-y-4">
        <MonthField
            label="Expires"
            locale="en-GB"
            hint="Printed on the front of the card."
            error={cardError}
            min="2026-12"
            bind:value={card}
            data-testid="month-demo-error"
        />
        <FormField label="Start month" required>
            {#snippet control(props)}
                <MonthField hideLabel locale="en-GB" bind:value={inField} {...props} />
            {/snippet}
        </FormField>
    </div>
{:else if exampleIndex === 3}
    <div class="w-full max-w-xs space-y-4">
        <MonthField label="Small" size="sm" locale="en-GB" bind:value={sized} data-testid="month-demo-sm" />
        <MonthField label="Medium" size="md" locale="en-GB" bind:value={sized} data-testid="month-demo-md" />
        <MonthField label="Large" size="lg" locale="en-GB" bind:value={sized} data-testid="month-demo-lg" />
        <MonthField label="Read only" readonly locale="en-GB" bind:value={sized} data-testid="month-demo-readonly" />
        <MonthField label="Disabled" disabled locale="en-GB" bind:value={sized} data-testid="month-demo-disabled" />
    </div>
{:else}
    <div class="w-full max-w-xs space-y-4">
        <MonthField
            label="Period"
            locale="en-GB"
            format={{ month: "short", year: "2-digit" }}
            bind:value={short}
            data-testid="month-demo-format"
        />
        <MonthField
            label="Månad"
            locale="sv"
            strings={{
                clear: "Rensa",
                chooseMonth: "Välj månad",
                previousYear: "Föregående år",
                nextYear: "Nästa år",
                thisMonth: "denna månad",
                selected: "vald",
                unavailable: "kan inte väljas",
            }}
            onpick={(month) => (picked = month || "nothing")}
            bind:value={worded}
            data-testid="month-demo-strings"
        />
        <p class="text-sm text-description">picked: <span data-testid="month-demo-picked">{picked}</span></p>
    </div>
{/if}
