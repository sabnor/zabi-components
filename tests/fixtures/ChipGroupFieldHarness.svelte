<script lang="ts">
    import Chip from "../../src/components/atoms/Chip.svelte";
    import ChipGroup from "../../src/components/molecules/ChipGroup.svelte";

    /** A group with chips in it, for tests/group-field-states.test.ts. */
    interface Props {
        type?: "radio" | "checkbox";
        name?: string;
        showLabel?: boolean;
        hint?: string;
        error?: string;
        required?: boolean;
        describedby?: string;
        /** The same props on a group inside the group. */
        nested?: boolean;
    }

    let { type, name, showLabel, hint, error, required, describedby, nested = false }: Props = $props();
</script>

{#if nested}
    <ChipGroup label="Filters" layout="row">
        <ChipGroup label="Plan" {type} {name} {hint} {error} {required}>
            <Chip value="free">Free</Chip>
            <Chip value="pro">Pro</Chip>
        </ChipGroup>
    </ChipGroup>
{:else}
    <ChipGroup label="Plan" {type} {name} {showLabel} {hint} {error} {required} aria-describedby={describedby}>
        <Chip value="free">Free</Chip>
        <Chip value="pro">Pro</Chip>
    </ChipGroup>
{/if}
