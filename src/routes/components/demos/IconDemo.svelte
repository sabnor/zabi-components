<script lang="ts">
    import Heart from "@lucide/svelte/icons/heart";
    import TriangleAlert from "@lucide/svelte/icons/triangle-alert";
    import Icon from "../../../components/atoms/Icon.svelte";
    import type { DemoRendererProps } from "./types";

    let { exampleIndex }: DemoRendererProps = $props();
</script>

{#if exampleIndex === 0}
    <p class="flex items-center gap-2 text-body"><Icon icon={Heart} size="sm" /> Saved to your list</p>
{:else}
    <Icon icon={TriangleAlert} label="Warning" class="text-error" />
{/if}
