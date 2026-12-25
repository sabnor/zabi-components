<script lang="ts">
    import RadioGroup from "../../../components/molecules/RadioGroup.svelte";
    import type { RadioGroupOption } from "../../../components/util/radio-group.js";

    /** `unavailable` on an option, for playwright/radio-group-unavailable.spec.ts. */
    const options: RadioGroupOption[] = [
        { value: "post", label: "By post" },
        { value: "courier", label: "Courier", unavailable: true, description: "Not on a Sunday" },
        { value: "drone", label: "Drone", disabled: true },
        { value: "collect", label: "Collect it yourself" },
    ];
    let list = $state<string | undefined>("post");
    let tile = $state<string | undefined>("post");
</script>

<svelte:head><title>Unavailable options</title></svelte:head>

<main class="flex flex-col gap-6 p-4">
    <h1>Unavailable options</h1>
    <button type="button">Before</button>
    <div data-testid="list">
        <RadioGroup legend="Delivery" name="list" bind:value={list} {options} />
        <output>{list ?? "none"}</output>
    </div>
    <div data-testid="tile">
        <RadioGroup legend="Delivery" name="tile" appearance="tile" bind:value={tile} {options} />
        <output>{tile ?? "none"}</output>
    </div>
    <button type="button">After</button>
</main>
