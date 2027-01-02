<script lang="ts">
    import Button from "../../../components/atoms/Button.svelte";
    import Heading from "../../../components/atoms/Heading.svelte";
    import type { DemoRendererProps } from "./types";

    let { exampleIndex }: DemoRendererProps = $props();

    /** Fades the heading in when it is added to the page; still for someone who asks for less motion. */
    function reveal(node: HTMLElement) {
        if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
        const animation = node.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 600, easing: "ease-out" });
        return () => animation.cancel();
    }
    let plays = $state(0);
</script>

{#if exampleIndex === 0}
    <div class="space-y-4">
        <Heading level={1} text="Main title" />
        <Heading level={2} text="Section heading" />
        <Heading level={3} text="Subtitle heading" />
        <Heading level={4} text="Subsection" />
    </div>
{:else if exampleIndex === 1}
    <div class="space-y-4">
        <Heading level={1} variant="display">Display heading</Heading>
        <Heading level={2} variant="display">Display level 2</Heading>
    </div>
{:else if exampleIndex === 2}
    <Heading level={1} variant="display" fluid>Built for the web</Heading>
{:else if exampleIndex === 3}
    <!-- The same size in both, stepped down in the narrow one. -->
    <div class="space-y-4">
        <div class="w-64 max-w-full rounded-container border border-border p-4">
            <Heading level={3} size={1} text="Alexandra Lindqvist" fit />
        </div>
        <div class="w-44 max-w-full rounded-container border border-border p-4">
            <Heading level={3} size={1} text="Alexandra Lindqvist" fit />
        </div>
    </div>
{:else if exampleIndex === 4}
    <!-- As tall a row as a name that fits at full size would have. -->
    <div class="w-44 max-w-full rounded-container border border-border p-4">
        <Heading level={3} size={1} text="Alexandra Lindqvist" fit={{ keepLineHeight: true }} />
    </div>
{:else if exampleIndex === 5}
    <div class="w-64 max-w-full rounded-container border border-border p-4">
        <Heading level={3} size={1} text="The history of the archipelago ferries" fit={{ min: "1rem", lines: 2 }} />
    </div>
{:else if exampleIndex === 6}
    <div class="space-y-4">
        {#key plays}
            <Heading level={2} {@attach reveal}>Hello</Heading>
        {/key}
        <Button variant="outline" text="Play again" onclick={() => plays++} />
    </div>
{/if}
