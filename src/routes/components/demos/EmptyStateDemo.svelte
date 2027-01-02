<script lang="ts">
    import Button from "../../../components/atoms/Button.svelte";
    import EmptyState from "../../../components/molecules/EmptyState.svelte";
    import type { DemoRendererProps } from "./types";

    let { exampleIndex }: DemoRendererProps = $props();
</script>

{#if exampleIndex === 0}
    <EmptyState title="No projects" description="Create one to get started.">
        {#snippet action()}
            <Button variant="primary" text="Create project" />
        {/snippet}
    </EmptyState>
{:else if exampleIndex === 1}
    <div class="rounded-container border border-border">
        <EmptyState size="compact" headingLevel={3} title="No comments" description="Comments will show up here." />
    </div>
{/if}
