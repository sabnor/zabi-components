<script lang="ts">
    import Text from "../../../components/atoms/Text.svelte";
    import type { DemoRendererProps } from "./types";

    let { exampleIndex }: DemoRendererProps = $props();
</script>

{#if exampleIndex === 0}
    <Text tone="headline" size="lg">Headline style</Text>
    <Text tone="description">Supporting copy.</Text>
{:else if exampleIndex === 1}
    <div class="w-44 max-w-full rounded-container border border-border p-4">
        <Text size="lg" fit>Alexandra Lindqvist</Text>
    </div>
{:else if exampleIndex === 2}
    <div class="w-44 max-w-full rounded-container border border-border p-4">
        <Text size="lg" fit={{ min: "0.875rem", lines: 2 }}>The history of the archipelago ferries</Text>
    </div>
{/if}
