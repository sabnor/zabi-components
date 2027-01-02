<script lang="ts">
    import Badge from "../../../components/atoms/Badge.svelte";
    import type { DemoRendererProps } from "./types";

    let { exampleIndex }: DemoRendererProps = $props();
</script>

{#if exampleIndex === 0}
    <Badge text="New" />
{:else if exampleIndex === 1}
    <div class="flex flex-wrap items-center gap-2">
        <Badge text="Default" />
        <Badge variant="success" text="Active" />
        <Badge variant="warning" text="Pending" />
        <Badge variant="error" text="Error" />
        <Badge variant="info" text="Info" />
        <Badge variant="accent" text="Accent" />
        <Badge variant="accent" emphasis="solid" text="Accent solid" />
    </div>
{/if}
