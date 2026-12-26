<script lang="ts">
    import Chip from "../../src/components/atoms/Chip.svelte";
    import ChipGroup from "../../src/components/molecules/ChipGroup.svelte";

    /** One choice that can be cleared, in a form, for tests/chip-group-clearable.test.ts. */
    interface Props {
        start?: string;
        clearable?: boolean;
        layout?: "wrap" | "grid";
        onchange?: (value: string | string[] | undefined) => void;
    }

    let { start, clearable = true, layout = "wrap", onchange }: Props = $props();
    // svelte-ignore state_referenced_locally
    let distance = $state<string | undefined>(start);
</script>

<form data-testid="form">
    <ChipGroup label="Distance" showLabel required type="radio" {clearable} {layout} columns={2} name="distance" bind:value={distance} {onchange}>
        <Chip value="1">1 km</Chip>
        <Chip value="5">5 km</Chip>
        <Chip value="10">10 km</Chip>
        <Chip value="50" disabled>50 km</Chip>
    </ChipGroup>
    <button type="reset">Reset</button>
</form>
<button type="button" onclick={() => (distance = "10")}>Set 10</button>
<output data-testid="value">{distance ?? "none"}</output>
