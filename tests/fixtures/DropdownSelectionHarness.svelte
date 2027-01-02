<script lang="ts">
    import Dropdown from "../../src/components/molecules/Dropdown.svelte";
    import DropdownItem from "../../src/components/molecules/DropdownItem.svelte";

    /** `open` is a field of an object that is set to null, which takes the Dropdown away. */
    const item = $state({ open: true });
    let selected = $state<{ open: boolean } | null>(item);
</script>

<button onclick={() => (selected = selected ? null : item)}>Select</button>
<output data-testid="open">{item.open}</output>
{#if selected}
    <Dropdown bind:open={selected.open}>
        {#snippet trigger(props)}<button {...props}>Menu</button>{/snippet}
        <DropdownItem>Copy</DropdownItem>
    </Dropdown>
{/if}
