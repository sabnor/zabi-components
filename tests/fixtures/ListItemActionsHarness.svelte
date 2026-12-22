<script lang="ts">
    import ListItem from "../../src/components/atoms/ListItem.svelte";
    import Toggle from "../../src/components/atoms/Toggle.svelte";

    /** A row that opens and also has controls of its own, for tests/list-item-actions.test.ts. */
    interface Props {
        kind: "button" | "link" | "plain";
        selected?: boolean;
        disabled?: boolean;
        onopen?: () => void;
        onremove?: () => void;
    }

    let { kind, selected = false, disabled = false, onopen, onremove }: Props = $props();
    let paid = $state(false);

    const item = $derived({
        id: "rent",
        label: "Rent",
        description: "Due on the 1st",
        href: kind === "link" ? "/budget/rent" : undefined,
        disabled,
    });
</script>

<ListItem {item} {selected} onclick={kind === "button" ? () => onopen?.() : undefined} data-testid="row">
    {#snippet trailing()}
        <span data-testid="amount">9 500 kr</span>
    {/snippet}
    {#snippet actions()}
        <Toggle bind:checked={paid} aria-label="Rent paid" />
        <button type="button" onclick={() => onremove?.()}>Remove Rent</button>
    {/snippet}
</ListItem>
