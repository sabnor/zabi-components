<script lang="ts">
    import Chip from "../../src/components/atoms/Chip.svelte";
    import ChipGroup from "../../src/components/molecules/ChipGroup.svelte";

    /** A ChipGroup with chips in it, for the tables in tests/fixtures/form-fields.ts. */
    let props: Record<string, unknown> = $props();
</script>

<ChipGroup label="Plan" showLabel {...props}>
    <Chip value="free">Free</Chip>
    <Chip value="pro">Pro</Chip>
</ChipGroup>
