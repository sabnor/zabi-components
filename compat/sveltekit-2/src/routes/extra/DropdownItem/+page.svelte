<script lang="ts">
    import Pencil from "@lucide/svelte/icons/pencil";
    import Trash2 from "@lucide/svelte/icons/trash-2";
    import { Button, Dropdown, DropdownItem } from "zabi-components";

    // Open from the start, so the items are rendered on the server and hydrated, not only after a press.
    let isOpen = $state(true);
    let chosen = $state("");
</script>

<svelte:head><title>DropdownItem</title></svelte:head>

<div class="min-h-64">
    <Dropdown bind:open={isOpen} aria-label="Project actions">
        {#snippet trigger(aria)}
            <Button text="Project actions" onclick={() => (isOpen = !isOpen)} {...aria} />
        {/snippet}
        {#snippet children()}
            <DropdownItem label="Edit" icon={Pencil} onclick={() => (chosen = "edit")} />
            <DropdownItem label="Archive" disabled description="Only an owner can archive a project." />
            <DropdownItem label="Delete" icon={Trash2} tone="danger" onclick={() => (chosen = "delete")} />
        {/snippet}
    </Dropdown>
</div>
<p>chosen <output data-testid="dropdown-item-chosen">{chosen}</output></p>
