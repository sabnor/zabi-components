<script lang="ts">
    import CheckboxGroup from "../../../components/molecules/CheckboxGroup.svelte";

    /**
     * CheckboxGroups bound to state of this page, for
     * playwright/checkbox-group.spec.ts: boxes ticked before the scripts
     * arrive, a group bound to `undefined`, a required group in a form, and
     * the rows on a touch screen. Each group has an output beside it with the
     * bound value, and the number of times `onchange` has run.
     */
    const days = [
        { value: "mon", label: "Monday" },
        { value: "tue", label: "Tuesday", description: "Half day" },
        { value: "wed", label: "Wednesday" },
        { value: "thu", label: "Thursday", disabled: true },
    ];

    let plain = $state<string[]>([]);
    let preset = $state<string[]>(["tue"]);
    let unset = $state<string[] | undefined>();
    let needed = $state<string[]>([]);
    let limited = $state<string[]>([]);
    let submits = $state(0);
    let presses = $state(0);

    const calls = $state<Record<string, number>>({});
    const count = (key: string) => (calls[key] = (calls[key] ?? 0) + 1);
</script>

<svelte:head>
    <title>CheckboxGroup lab</title>
    <meta name="robots" content="noindex" />
</svelte:head>

<main class="space-y-6 p-4">
    <h1 class="text-lg font-semibold text-headline">CheckboxGroup lab</h1>

    <section data-lab="plain">
        <CheckboxGroup legend="Days" name="days" options={days} bind:value={plain} onchange={() => count("plain")} />
        <output data-testid="plain-value">{plain.join(",") || "none"}</output>
        <output data-testid="plain-calls">{calls.plain ?? 0}</output>
    </section>

    <section data-lab="preset">
        <CheckboxGroup legend="Preset days" name="preset-days" options={days} bind:value={preset} onchange={() => count("preset")} />
        <output data-testid="preset-value">{preset.join(",") || "none"}</output>
        <output data-testid="preset-calls">{calls.preset ?? 0}</output>
    </section>

    <section data-lab="unset">
        <CheckboxGroup legend="Unset days" options={days} bind:value={unset} />
        <output data-testid="unset-value">{unset === undefined ? "undefined" : unset.join(",") || "none"}</output>
    </section>

    <form
        data-lab="needed"
        onsubmit={(event) => {
            event.preventDefault();
            submits += 1;
        }}
    >
        <CheckboxGroup
            legend="Needed days"
            name="needed-days"
            options={days}
            bind:value={needed}
            required
            hint="Choose at least one."
        />
        <button type="submit">Save</button>
        <button type="reset">Reset</button>
        <output data-testid="needed-value">{needed.join(",") || "none"}</output>
        <output data-testid="needed-submits">{submits}</output>
    </form>

    <section data-lab="limited">
        <CheckboxGroup legend="Limited days" options={days} bind:value={limited} max={2} />
        <output data-testid="limited-value">{limited.join(",") || "none"}</output>
    </section>

    <section data-lab="invalid">
        <CheckboxGroup legend="Wrong days" options={days} hint="Any of them." error="Choose a day." />
    </section>

    <button type="button" data-testid="alive" onclick={() => (presses += 1)}>Pressed {presses}</button>
</main>
