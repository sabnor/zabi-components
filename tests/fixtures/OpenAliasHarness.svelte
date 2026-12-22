<script lang="ts">
    import type { Component } from "svelte";

    /**
     * A parent that holds one variable and binds it to a component's `open`,
     * to its `isOpen`, or to `open` with `isOpen` passed one-way beside it.
     */
    interface Props {
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        component: Component<any>;
        mode: "open" | "isOpen" | "both";
        /** What the one-way `isOpen` says in "both". */
        other?: boolean;
        start?: boolean;
        extra?: Record<string, unknown>;
        /** Called from the component's `onclose` with what the parent's variable holds at that moment. */
        report?: (value: boolean) => void;
    }
    let { component: Subject, mode, other = false, start = false, extra = {}, report }: Props = $props();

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

{#if mode === "open"}
    <Subject bind:open={value} children={body} {trigger} {...extra} {...changing} />
{:else if mode === "isOpen"}
    <Subject bind:isOpen={value} children={body} {trigger} {...extra} {...changing} />
{:else}
    <Subject bind:open={value} isOpen={other} children={body} {trigger} {...extra} {...changing} />
{/if}
