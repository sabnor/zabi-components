<script lang="ts">
    import Button from "../../../components/atoms/Button.svelte";
    import DateRangeField from "../../../components/molecules/DateRangeField.svelte";
    import { rangeLength } from "../../../components/util/date-range.js";
    import type { DemoRendererProps } from "./types";

    let { exampleIndex }: DemoRendererProps = $props();

    let start = $state("2026-10-01");
    let end = $state("2026-10-31");
    let submitted = $state("Nothing sent yet.");

    let swedishStart = $state("2026-10-12");
    let swedishEnd = $state("2026-10-09");

    let bookingStart = $state("");
    let bookingEnd = $state("");
    let lastChange = $state("No change yet.");

    let sizeStart = $state("2026-10-06");
    let sizeEnd = $state("2026-10-20");

    const days = $derived(rangeLength(start, end));

    function send(event: SubmitEvent) {
        event.preventDefault();
        const data = new FormData(event.currentTarget as HTMLFormElement);
        submitted = JSON.stringify(Object.fromEntries(data.entries()));
    }
</script>

{#if exampleIndex === 0}
    <form class="w-full space-y-4" onsubmit={send} data-testid="date-range-demo-form">
        <DateRangeField label="Report period" startName="from" endName="to" bind:start bind:end />
        <p class="text-sm text-description" data-testid="date-range-demo-days">
            {#if days}
                {days === 1 ? "One day" : `${days} days`}, both ends counted.
            {:else}
                Not a complete range.
            {/if}
        </p>
        <Button type="submit" size="lg">Show report</Button>
        <p class="text-sm text-description" data-testid="date-range-demo-sent">{submitted}</p>
    </form>
{:else if exampleIndex === 1}
    <div class="w-full" data-testid="date-range-demo-locale">
        <!-- Starts reversed, to show the message in Swedish. -->
        <DateRangeField
            label="Rapportperiod"
            locale="sv"
            bind:start={swedishStart}
            bind:end={swedishEnd}
            strings={{
                start: "Startdatum",
                end: "Slutdatum",
                endBeforeStart:
                    "Slutdatumet ligger före startdatumet. Välj ett slutdatum samma dag eller senare, eller ett tidigare startdatum.",
                bothRequired: "Båda datumen krävs. Välj ett startdatum och ett slutdatum.",
                startRequired: "Startdatum krävs. Välj ett startdatum.",
                endRequired: "Slutdatum krävs. Välj ett slutdatum.",
            }}
        />
    </div>
{:else if exampleIndex === 2}
    <form class="w-full space-y-4" onsubmit={(event) => event.preventDefault()} data-testid="date-range-demo-limits">
        <DateRangeField
            label="Booking"
            hint="Bookings run from the first day to the last, both included."
            min="2026-01-01"
            max="2026-12-31"
            required
            bind:start={bookingStart}
            bind:end={bookingEnd}
            onrangechange={(range) => (lastChange = `${range.start || "–"} to ${range.end || "–"}`)}
        />
        <Button type="submit" size="lg">Book</Button>
        <p class="text-sm text-description" data-testid="date-range-demo-change">Last change: {lastChange}</p>
    </form>
{:else}
    <div class="w-full space-y-6">
        <DateRangeField label="Small" size="sm" bind:start={sizeStart} bind:end={sizeEnd} />
        <DateRangeField label="Large" size="lg" bind:start={sizeStart} bind:end={sizeEnd} />
        <DateRangeField label="Read only" readonly bind:start={sizeStart} bind:end={sizeEnd} />
        <DateRangeField label="Disabled" disabled bind:start={sizeStart} bind:end={sizeEnd} />
    </div>
{/if}
