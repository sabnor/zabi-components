<script lang="ts">
    import Button from "../../src/components/atoms/Button.svelte";
    import TableBulkBar from "../../src/components/molecules/TableBulkBar.svelte";

    /** A bar with no table beside it: what is left to take focus is the app's choice, or the bar. */
    let { chosen = true }: { chosen?: boolean } = $props();

    let count = $state(0);
    /** The button that raised the bar is taken away, so it is not a place to return to. */
    let used = $state(false);
    let chosenEl = $state<HTMLButtonElement>();
</script>

{#if !used}
    <button type="button" data-testid="hold" onclick={() => ((count = 1), (used = true))}>Hold</button>
{/if}
<TableBulkBar {count} data-testid="bar" returnFocus={() => (chosen ? chosenEl : null)}>
    {#snippet actions()}
        <Button size="sm" data-testid="drop" onclick={() => (count = 0)}>Drop</Button>
    {/snippet}
</TableBulkBar>
<button type="button" data-testid="chosen" bind:this={chosenEl}>Chosen</button>
