<script lang="ts">
    import DateRangeField from "../../../components/molecules/DateRangeField.svelte";
    import type { DateRange } from "../../../components/util/date-range.js";

    /**
     * One DateRangeField in a real form, with what a test needs around it: the
     * bound values as text, what the form sent, every `onrangechange` call,
     * and buttons that change the values from outside the way an app would.
     * For playwright/date-range-field.spec.ts. Several labs share one page, so
     * everything is reached by its `id` prefix and nothing is on `window`.
     */
    interface Props {
        id: string;
        label: string;
        locale?: string;
        required?: boolean;
        disabled?: boolean;
        readonly?: boolean;
        min?: string;
        max?: string;
        hint?: string;
        initialStart?: string;
        initialEnd?: string;
        swedish?: boolean;
        /** A required text field before the range in the form, to see where the browser puts focus when the form is held. */
        precededBy?: boolean;
        /** The fields outside their form, belonging to it by `form`, inside another form of their own. */
        external?: boolean;
    }

    let { id, label, locale, required, disabled, readonly, min, max, hint, initialStart = "", initialEnd = "", swedish = false, precededBy = false, external = false }: Props = $props();

    // svelte-ignore state_referenced_locally
    let start = $state(initialStart);
    // svelte-ignore state_referenced_locally
    let end = $state(initialEnd);
    let sent = $state("not sent");
    let sendCount = $state(0);
    let changes = $state<string[]>([]);

    const sv = {
        start: "Startdatum",
        end: "Slutdatum",
        endBeforeStart: "Slutdatumet ligger före startdatumet. Välj ett slutdatum samma dag eller senare, eller ett tidigare startdatum.",
        bothRequired: "Båda datumen krävs. Välj ett startdatum och ett slutdatum.",
        startRequired: "Startdatum krävs. Välj ett startdatum.",
        endRequired: "Slutdatum krävs. Välj ett slutdatum.",
    };

    function send(event: SubmitEvent) {
        event.preventDefault();
        sendCount += 1;
        sent = JSON.stringify(Object.fromEntries(new FormData(event.currentTarget as HTMLFormElement).entries()));
    }

    function changed(range: DateRange) {
        changes.push(`${range.start || "-"}..${range.end || "-"}`);
    }
</script>

{#snippet range()}
    <DateRangeField
        id="{id}-range"
        {label}
        {locale}
        {required}
        {disabled}
        {readonly}
        {min}
        {max}
        {hint}
        form={external ? `${id}-form` : undefined}
        strings={swedish ? sv : undefined}
        startName="{id}-from"
        endName="{id}-to"
        bind:start
        bind:end
        onrangechange={changed}
    />
{/snippet}

<section class="space-y-3" data-testid={id} aria-label="{label} lab">
    {#if external}
        <form id="{id}-form" onsubmit={send} class="flex flex-wrap gap-2" data-testid="{id}-form">
            <button type="submit" class="rounded-control border px-3 py-2 text-sm">Send {id}</button>
            <button type="reset" class="rounded-control border px-3 py-2 text-sm">Reset {id}</button>
        </form>
        <form id="{id}-around" onsubmit={(event) => event.preventDefault()} class="space-y-3">
            {@render range()}
            <button type="reset" class="rounded-control border px-3 py-2 text-sm">Reset {id} around</button>
        </form>
    {:else}
        <form onsubmit={send} class="space-y-3" data-testid="{id}-form">
            {#if precededBy}
                <input required name="{id}-first" aria-label="First field of {id}" class="box-border block w-full min-w-0 rounded-control border px-3 py-2 text-sm" />
            {/if}
            {@render range()}
            <div class="flex flex-wrap gap-2">
                <button type="submit" class="rounded-control border px-3 py-2 text-sm">Send {id}</button>
                <button type="reset" class="rounded-control border px-3 py-2 text-sm">Reset {id}</button>
            </div>
        </form>
    {/if}
    <div class="flex flex-wrap gap-2">
        <button type="button" class="rounded-control border px-3 py-2 text-sm" onclick={() => ((start = "2026-11-02"), (end = "2026-11-09"))}>Set {id} from outside</button>
        <button type="button" class="rounded-control border px-3 py-2 text-sm" onclick={() => ((start = "2026-12-20"), (end = "2026-12-10"))}>Reverse {id} from outside</button>
    </div>
    <p class="text-sm text-description">
        Values: <output data-testid="{id}-values">{start || "-"}|{end || "-"}</output>
    </p>
    <p class="text-sm text-description">
        Sent <output data-testid="{id}-count">{sendCount}</output> times: <output data-testid="{id}-sent" class="break-all">{sent}</output>
    </p>
    <p class="text-sm text-description">
        Changes: <output data-testid="{id}-changes" class="break-all">{changes.join(" ") || "none"}</output>
    </p>
</section>
