<script lang="ts">
    import Pencil from "@lucide/svelte/icons/pencil";
    import Trash2 from "@lucide/svelte/icons/trash-2";
    import Button from "../../../components/atoms/Button.svelte";
    import Dropdown from "../../../components/molecules/Dropdown.svelte";
    import DropdownItem from "../../../components/molecules/DropdownItem.svelte";
    import type { DemoRendererProps } from "./types";

    // One example, so the index is not read.
    const _props: DemoRendererProps = $props();

    let open = $state(false);
    let last = $state("none yet");

    function run(action: string) {
        last = action;
        open = false;
    }
</script>

<div class="flex w-full flex-col items-start gap-3">
    <Dropdown bind:open aria-label="Project actions">
        {#snippet trigger(aria)}
            <Button text="Project actions" onclick={() => (open = !open)} {...aria} />
        {/snippet}
        {#snippet children()}
            <DropdownItem label="Edit" icon={Pencil} onclick={() => run("Edit")} />
            <DropdownItem label="Delete" icon={Trash2} tone="danger" onclick={() => run("Delete")} />
        {/snippet}
    </Dropdown>
    <p class="text-sm text-description">Last action: {last}</p>
</div>
