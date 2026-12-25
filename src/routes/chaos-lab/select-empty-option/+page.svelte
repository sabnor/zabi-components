<script lang="ts">
    import Select from "../../../components/atoms/Select.svelte";

    /** Selects whose options include one with the value "", for playwright/select-empty-option.spec.ts. */
    const options = [
        { value: "", label: "None" },
        { value: "a", label: "Alpha" },
        { value: "b", label: "Beta" },
    ];
    const last = [...options.slice(1), options[0]];
    const kinds = ["popover", "sheet", "native"] as const;

    let values = $state<Record<string, string | number | undefined>>({ popover: "", sheet: "a", native: "a", late: undefined, last: undefined });
    let late = $state<typeof options>([]);
    let log = $state<string[]>([]);
    const note = (name: string) => () => (log = [...log, `${name}=${JSON.stringify(values[name])}`]);
</script>

<svelte:head>
    <title>Select with an empty option</title>
    <meta name="robots" content="noindex" />
</svelte:head>

<main class="p-4">
    <form class="w-[328px] max-w-full space-y-4" data-testid="form">
        {#each kinds as kind (kind)}
            <div data-testid={kind}>
                <Select label={kind} name={kind} presentation={kind} {options} bind:value={values[kind]} onchange={note(kind)} />
            </div>
        {/each}
        <div data-testid="late">
            <Select label="late" name="late" options={late} bind:value={values.late} onchange={note("late")} />
        </div>
        <div data-testid="last">
            <Select label="last" name="last" options={last} bind:value={values.last} onchange={note("last")} />
        </div>
        <div data-testid="without">
            <Select label="without" name="without" options={options.slice(1)} />
        </div>
        <button type="reset">Reset</button>
        <button type="button" onclick={() => (late = last)}>Load options</button>
    </form>
    <p data-testid="log">{log.join(" ")}</p>
</main>
