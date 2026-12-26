<script lang="ts">
    import Dropdown from "../../src/components/molecules/Dropdown.svelte";
    import DropdownItem from "../../src/components/molecules/DropdownItem.svelte";

    let { onclose }: { onclose: (detail: { reason: string }) => void } = $props();
    let shown = $state(true);
    let open = $state(false);
</script>

<button onclick={() => (shown = !shown)}>Toggle</button>
<output data-testid="open">{open}</output>
{#if shown}
    <Dropdown bind:open {onclose}>
        {#snippet trigger(props)}<button {...props} onclick={() => (open = !open)}>Menu</button>{/snippet}
        <DropdownItem>Copy</DropdownItem>
    </Dropdown>
{/if}
