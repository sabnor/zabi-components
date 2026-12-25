<script lang="ts">
    import Dropdown from "../../src/components/molecules/Dropdown.svelte";
    import DropdownItem from "../../src/components/molecules/DropdownItem.svelte";

    /** A row that works out its own `isOpen`: the derived goes with the row. */
    let { id, openId, onopen }: { id: string; openId: string | null; onopen: (id: string | null) => void } = $props();
    const isOpen = $derived(openId === id);
</script>

<Dropdown bind:open={() => isOpen, (value) => onopen(value ? id : null)}>
    {#snippet trigger(props)}<button {...props}>Menu {id}</button>{/snippet}
    <DropdownItem>Copy {id}</DropdownItem>
</Dropdown>
