<script lang="ts">
    import Text from "../../../components/atoms/Text.svelte";
    import ThemeToggle from "../../../components/atoms/ThemeToggle.svelte";
    import type { DemoRendererProps } from "./types";

    let { exampleIndex }: DemoRendererProps = $props();
</script>

{#if exampleIndex === 0}
    <div class="flex items-center gap-3">
        <ThemeToggle />
        <Text tone="description" size="sm">Syncs with the site theme.</Text>
    </div>
{:else if exampleIndex === 1}
    <!-- A key of its own: this demo must not overwrite the choice the site's own toggle stores under "theme". -->
    <div class="flex items-center gap-3" data-testid="theme-toggle-three">
        <ThemeToggle modes="three" storageKey="zabi-docs-theme-demo" />
        <Text tone="description" size="sm">System, light, dark: writes data-theme.</Text>
    </div>
{/if}
