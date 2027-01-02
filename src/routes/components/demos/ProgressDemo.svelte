<script lang="ts">
    import Progress from "../../../components/atoms/Progress.svelte";
    import type { DemoRendererProps } from "./types";

    let { exampleIndex }: DemoRendererProps = $props();
</script>

{#if exampleIndex === 0}
    <div class="w-full">
        <Progress value={40} max={100} label="Upload" />
    </div>
{:else if exampleIndex === 1}
    <div class="w-full">
        <Progress value={4} max={19} segmented label="Round" />
    </div>
{:else if exampleIndex === 2}
    <div class="w-full">
        <Progress value={20} max={100} size="sm" aria-label="Upload" />
    </div>
{/if}
