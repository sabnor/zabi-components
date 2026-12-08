<script lang="ts">
    import MultiSelect from "../../../components/molecules/MultiSelect.svelte";

    /**
     * One MultiSelect in a real form, with what a test needs around it: the
     * bound values as text, what the form sent (every entry, in order), every
     * `onchange` call, and a button that changes the values from outside the
     * way an app would. For playwright/multi-select.spec.ts. Several labs
     * share one page, so everything is reached by its `id` prefix.
     */
    interface Props {
        id: string;
        label: string;
        required?: boolean;
        disabled?: boolean;
        readonly?: boolean;
        max?: number;
        hint?: string;
        initial?: string[];
        swedish?: boolean;
    }

    let { id, label, required, disabled, readonly, max, hint, initial = [], swedish = false }: Props = $props();

    const options = [
        { value: "stockholm", label: "Stockholm" },
        { value: "goteborg", label: "Göteborg" },
        { value: "malmo", label: "Malmö" },
        { value: "uppsala", label: "Uppsala" },
        { value: "vasteras", label: "Västerås" },
        { value: "are", label: "Åre", disabled: true },
        { value: "umea", label: "Umeå" },
    ];

    const sv = {
        selected: (count: number) => (count === 0 ? "Inget valt" : count === 1 ? "1 vald" : `${count} valda`),
        chosen: (label: string, summary: string) => `${label} vald, ${summary}`,
        removed: (label: string, summary: string) => `${label} borttagen, ${summary}`,
        results: (count: number) => (count === 1 ? "1 träff" : `${count} träffar`),
        noResults: "Inga träffar",
        remove: (name: string) => `Ta bort ${name}`,
        chosenLabel: "Valda",
        required: "Välj minst ett alternativ.",
        maxReached: (limit: number) => `Maximalt antal nått: du kan välja högst ${limit}.`,
    };

    // svelte-ignore state_referenced_locally
    let value = $state<string[]>([...initial]);
    let sent = $state("not sent");
    let sendCount = $state(0);
    let changes = $state<string[]>([]);

    function send(event: SubmitEvent) {
        event.preventDefault();
        sendCount += 1;
        const data = new FormData(event.currentTarget as HTMLFormElement);
        sent = data
            .getAll(`${id}-city`)
            .map(String)
            .join(",");
    }
</script>

<section class="space-y-3" data-testid={id} aria-label="{label} lab">
    <form onsubmit={send} class="space-y-3" data-testid="{id}-form">
        <MultiSelect
            id="{id}-field"
            {label}
            {options}
            {required}
            {disabled}
            {readonly}
            {max}
            {hint}
            name="{id}-city"
            placeholder="Search cities"
            strings={swedish ? sv : undefined}
            bind:value
            onchange={(next) => changes.push(next.join("+") || "-")}
        />
        <div class="flex flex-wrap gap-2">
            <button type="submit" class="rounded-control border px-3 py-2 text-sm">Send {id}</button>
            <button type="reset" class="rounded-control border px-3 py-2 text-sm">Reset {id}</button>
        </div>
    </form>
    <div class="flex flex-wrap gap-2">
        <button type="button" class="rounded-control border px-3 py-2 text-sm" onclick={() => (value = ["umea", "uppsala"])}>Set {id} from outside</button>
    </div>
    <p class="text-sm text-description">
        Values: <output data-testid="{id}-values">{value.join(",") || "-"}</output>
    </p>
    <p class="text-sm text-description">
        Sent <output data-testid="{id}-count">{sendCount}</output> times: <output data-testid="{id}-sent" class="break-all">{sent}</output>
    </p>
    <p class="text-sm text-description">
        Changes: <output data-testid="{id}-changes" class="break-all">{changes.join(" ") || "none"}</output>
    </p>
</section>
