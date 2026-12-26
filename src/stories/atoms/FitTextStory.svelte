<script lang="ts">
    import Heading from "../../components/atoms/Heading.svelte";
    import Text from "../../components/atoms/Text.svelte";

    /** The same name with `fit` in boxes that get narrower. */
    let {
        of = "heading",
        keepLineHeight = false,
        min,
        lines,
        name = "Alexandra Lindqvist-Bergström",
    }: { of?: "heading" | "text"; keepLineHeight?: boolean; min?: string; lines?: number; name?: string } = $props();

    const widths = [560, 360, 220, 120];
</script>

<div class="flex flex-col items-start gap-4">
    {#each widths as width (width)}
        <div class="rounded-container border border-border p-3" style="inline-size: {width}px">
            {#if of === "heading"}
                <Heading level={2} size={1} text={name} fit={{ keepLineHeight, min, lines }} />
            {:else}
                <Text size="lg" fit={{ keepLineHeight, min, lines }}>{name}</Text>
            {/if}
        </div>
    {/each}
</div>
