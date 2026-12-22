<script lang="ts">
    import type { Component } from "svelte";

    /**
     * A parent that holds one variable and gives it to a component's `open`:
     * bound, or one-way with `onclose` writing the close back.
     */
    interface Props {
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        component: Component<any>;
        mode: "bound" | "one-way";
        /** The callback the component reports its own close through, for "one-way". */
        closeProp?: string;
        start?: boolean;
        extra?: Record<string, unknown>;
        /** Called from the component's `onclose` with what the parent's variable holds at that moment. */
        report?: (value: boolean) => void;
    }
    let { component: Subject, mode, closeProp = "onclose", start = false, extra = {}, report }: Props = $props();

    // svelte-ignore state_referenced_locally
    let value = $state(start);
    /** Something else the parent passes, in a spread, that changes while the component is open. */
    let count = $state(0);
    const changing = $derived({
        "data-count": String(count),
        ...(report ? { onclose: () => report(value) } : {}),
    });
</script>

<button type="button" data-parent="open" onclick={() => (value = true)}>parent opens</button>
<button type="button" data-parent="close" onclick={() => (value = false)}>parent closes</button>
<button type="button" data-parent="other" onclick={() => (count += 1)}>parent changes something else</button>
<output data-parent-value>{String(value)}</output>

{#snippet body()}
    <button type="button">inside</button>
{/snippet}
{#snippet trigger()}
    <span>trigger</span>
{/snippet}

{#if mode === "bound"}
    <Subject bind:open={value} children={body} {trigger} {...extra} {...changing} />
{:else}
    <Subject open={value} children={body} {trigger} {...extra} {...changing} {...{ [closeProp]: () => (value = false) }} />
{/if}
