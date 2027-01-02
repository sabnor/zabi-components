<script lang="ts">
    import OptimizedImage from "../../../components/atoms/OptimizedImage.svelte";
    import type { DemoRendererProps } from "./types";

    let { exampleIndex }: DemoRendererProps = $props();
</script>

{#if exampleIndex === 0}
    <div class="w-44 max-w-full">
        <OptimizedImage src="/vite.svg" alt="Vite logo" />
    </div>
{:else if exampleIndex === 1}
    <OptimizedImage src="/og.png" alt="The preview card of this site" width={300} height={158} />
{/if}
