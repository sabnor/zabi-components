<script lang="ts">
    import Dropdown from "../../src/components/molecules/Dropdown.svelte";
    import DropdownItem from "../../src/components/molecules/DropdownItem.svelte";
    import DropdownDerivedRow from "./DropdownDerivedRow.svelte";

    /** Rows that share one `openId`; `next` is what it becomes as the first row goes. */
    let { next, derived = false }: { next: string | null; derived?: boolean } = $props();
    let rows = $state(["a", "b"]);
    let openId = $state<string | null>("a");

    function removeFirst() {
        rows = rows.slice(1);
        openId = next;
    }
</script>

<button onclick={removeFirst}>Remove</button>
<output data-testid="open-id">{openId ?? "none"}</output>
{#each rows as id (id)}
    {#if derived}
        <DropdownDerivedRow {id} {openId} onopen={(value) => (openId = value)} />
    {:else}
        <Dropdown bind:open={() => openId === id, (value) => (openId = value ? id : null)}>
            {#snippet trigger(props)}<button {...props}>Menu {id}</button>{/snippet}
            <DropdownItem>Copy {id}</DropdownItem>
        </Dropdown>
    {/if}
{/each}
