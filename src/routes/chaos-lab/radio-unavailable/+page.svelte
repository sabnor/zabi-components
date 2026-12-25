<script lang="ts">
    import RadioGroup from "../../../components/molecules/RadioGroup.svelte";
    import Chip from "../../../components/atoms/Chip.svelte";
    import Radio from "../../../components/atoms/Radio.svelte";
    import ChipGroup from "../../../components/molecules/ChipGroup.svelte";
    import SegmentedControl from "../../../components/molecules/SegmentedControl.svelte";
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
    /** Set by the test, with a `lab` event: any options and choice, while focus is anywhere. */
    let any = $state<{ options: RadioGroupOption[]; value: string | undefined }>({ options: [], value: undefined });
    /** The chosen one is disabled. */
    const plans = [
        { value: "old", label: "Old plan", disabled: true },
        { value: "small", label: "Small" },
        { value: "large", label: "Large" },
    ];
    let radioPlan = $state<string | undefined>("old");
    let chipPlan = $state<string | undefined>("old");
    /** Radios on their own, each with a state of its own. */
    const loosePlans = $state({ old: true, small: false, large: false });
    /** One more required option, added by the test with a `lab-more` event. */
    let more = $state(false);
    $effect(() => {
        const add = () => (more = true);
        window.addEventListener("lab-more", add);
        return () => window.removeEventListener("lab-more", add);
    });
    let segmentPlan = $state<string | undefined>("old");
    /** The first segment is disabled by the test, with a `lab-segments` event. */
    let closed = $state(false);
    $effect(() => {
        const set = (event: Event) => (closed = (event as CustomEvent<boolean>).detail);
        window.addEventListener("lab-segments", set);
        return () => window.removeEventListener("lab-segments", set);
    });
    /** One choice in four components. The test changes it in place, with a `lab-place` event. */
    const spots = $state([
        { value: "one", label: "One", disabled: false },
        { value: "two", label: "Two", disabled: false },
        { value: "three", label: "Three", disabled: false },
    ]);
    let spot = $state<string | undefined>("two");
    $effect(() => {
        const set = (event: Event) => {
            const { disabled, value } = (event as CustomEvent<{ disabled: boolean[]; value: string | undefined }>).detail;
            for (const [index, option] of spots.entries()) option.disabled = disabled[index];
            spot = value;
        };
        window.addEventListener("lab-place", set);
        return () => window.removeEventListener("lab-place", set);
    });
    $effect(() => {
        const set = (event: Event) => (any = (event as CustomEvent<typeof any>).detail);
        window.addEventListener("lab", set);
        return () => window.removeEventListener("lab", set);
    });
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
    <button type="button" id="in">In</button>
    <div data-testid="any"><RadioGroup legend="Any" name="any" bind:value={any.value} options={any.options} /></div>
    <button type="button" id="out">Out</button>
    <form data-testid="stuck">
        <button type="button" id="stuck-in">In</button>
        <RadioGroup legend="Plan" name="radio-plan" required bind:value={radioPlan} options={plans} />
        <button type="button" id="stuck-between">Between</button>
        <SegmentedControl label="Plan" name="segment-plan" required bind:value={segmentPlan} options={plans} />
        <button type="button" id="stuck-chips">Chips</button>
        <ChipGroup label="Plan" type="radio" name="chip-plan" required bind:value={chipPlan}>
            {#each plans as plan (plan.value)}<Chip value={plan.value} disabled={plan.disabled}>{plan.label}</Chip>{/each}
            {#if more}<Chip value="more">More</Chip>{/if}
        </ChipGroup>
        <button type="button" id="stuck-loose">Radios</button>
        <Radio name="loose-plan" value="old" label="Old plan" disabled required bind:checked={loosePlans.old} />
        <Radio name="loose-plan" value="small" label="Small" required bind:checked={loosePlans.small} />
        <Radio name="loose-plan" value="large" label="Large" required bind:checked={loosePlans.large} />
        {#if more}<Radio name="loose-plan" value="more" label="More" required />{/if}
    </form>
    <button type="button" id="segments-in">In</button>
    <div data-testid="segments">
        <SegmentedControl label="Number" value="one" options={[{ value: "one", label: "One", disabled: closed }, { value: "two", label: "Two" }, { value: "three", label: "Three" }]} />
    </div>
    <button type="button" id="segments-out">Out</button>
    <button type="button" id="place-group">Group</button>
    <RadioGroup legend="Place" name="place-group" value={spot} options={spots} />
    <button type="button" id="place-segments">Segments</button>
    <SegmentedControl label="Place" name="place-segments" value={spot} options={spots} />
    <button type="button" id="place-chips">Chips</button>
    <ChipGroup label="Place" type="radio" name="place-chips" value={spot}>
        {#each spots as option (option.value)}<Chip value={option.value} disabled={option.disabled}>{option.label}</Chip>{/each}
    </ChipGroup>
    <button type="button" id="place-loose">Radios</button>
    {#each spots as option (option.value)}
        <Radio name="place-loose" value={option.value} label={option.label} disabled={option.disabled} checked={spot === option.value} />
    {/each}
    <button type="button" id="place-end">End</button>
</main>
