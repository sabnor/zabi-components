<script lang="ts">
    import SlideUp from "../../src/components/molecules/SlideUp.svelte";

    /** A SlideUp inside a host element, to see where its overlay is rendered. */
    interface Props {
        portal?: boolean;
        initialOpen?: boolean;
        nested?: boolean;
        onclose?: (detail: { reason: string }) => void;
    }
    let { portal = undefined, initialOpen = false, nested = false, onclose }: Props = $props();

    let isOpen = $state(initialOpen);
    let innerOpen = $state(false);
</script>

<div data-testid="host" style="transform: translateZ(0); overflow: hidden">
    <button type="button" data-testid="opener" onclick={() => (isOpen = true)}>Open</button>
    <SlideUp bind:open={isOpen} title="Filters" {portal} {onclose} data-kind="filters">
        <button type="button" data-testid="first">First</button>
        {#if nested}
            <button type="button" data-testid="open-inner" onclick={() => (innerOpen = true)}>Open inner</button>
            <SlideUp bind:open={innerOpen} title="Inner sheet" {portal}>
                <button type="button" data-testid="inner-button">Inner</button>
            </SlideUp>
        {/if}
        <button type="button" data-testid="last">Last</button>
    </SlideUp>
</div>
