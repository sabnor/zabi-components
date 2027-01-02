<script lang="ts">
    import Bold from "@lucide/svelte/icons/bold";
    import Heart from "@lucide/svelte/icons/heart";
    import Italic from "@lucide/svelte/icons/italic";
    import Trash2 from "@lucide/svelte/icons/trash-2";
    import IconButton from "../../../components/atoms/IconButton.svelte";
    import type { DemoRendererProps } from "./types";

    let { exampleIndex }: DemoRendererProps = $props();

    let bold = $state(true);
    let italic = $state(false);
</script>

{#if exampleIndex === 0}
    <IconButton label="Favorite">
        <Heart />
    </IconButton>
{:else if exampleIndex === 1}
    <div class="flex flex-wrap items-center gap-4">
        <div class="flex flex-col items-center gap-1">
            <span class="text-xs font-medium text-headline">primary</span>
            <IconButton variant="primary" label="Favorite"><Heart /></IconButton>
        </div>
        <div class="flex flex-col items-center gap-1">
            <span class="text-xs font-medium text-headline">secondary</span>
            <IconButton variant="secondary" label="Favorite"><Heart /></IconButton>
        </div>
        <div class="flex flex-col items-center gap-1">
            <span class="text-xs font-medium text-headline">ghost</span>
            <IconButton variant="ghost" label="Favorite"><Heart /></IconButton>
        </div>
        <div class="flex flex-col items-center gap-1">
            <span class="text-xs font-medium text-headline">outline</span>
            <IconButton variant="outline" label="Favorite"><Heart /></IconButton>
        </div>
        <div class="flex flex-col items-center gap-1">
            <span class="text-xs font-medium text-headline">danger</span>
            <IconButton variant="danger" label="Remove"><Heart /></IconButton>
        </div>
    </div>
{:else if exampleIndex === 2}
    <div class="flex items-center gap-1" role="toolbar" aria-label="Text formatting">
        <IconButton variant="ghost" size="sm" label="Bold" bind:pressed={bold}>
            <Bold size={16} />
        </IconButton>
        <IconButton variant="ghost" size="sm" label="Italic" bind:pressed={italic}>
            <Italic size={16} />
        </IconButton>
    </div>
{:else if exampleIndex === 3}
    <IconButton variant="ghost" tone="danger" size="xs" label="Delete">
        <Trash2 size={14} />
    </IconButton>
{:else if exampleIndex === 4}
    <div class="flex flex-wrap items-end gap-4">
        <div class="flex flex-col items-center gap-1">
            <span class="text-xs font-medium text-headline">xs</span>
            <IconButton variant="outline" size="xs" label="Favorite"><Heart size={14} /></IconButton>
        </div>
        <div class="flex flex-col items-center gap-1">
            <span class="text-xs font-medium text-headline">sm</span>
            <IconButton variant="outline" size="sm" label="Favorite"><Heart size={16} /></IconButton>
        </div>
        <div class="flex flex-col items-center gap-1">
            <span class="text-xs font-medium text-headline">md</span>
            <IconButton variant="outline" size="md" label="Favorite"><Heart size={20} /></IconButton>
        </div>
        <div class="flex flex-col items-center gap-1">
            <span class="text-xs font-medium text-headline">lg</span>
            <IconButton variant="outline" size="lg" label="Favorite"><Heart size={24} /></IconButton>
        </div>
    </div>
{:else if exampleIndex === 5}
    <div class="flex flex-wrap items-center gap-4">
        <IconButton variant="primary" disabled label="Favorite"><Heart /></IconButton>
        <IconButton variant="outline" unavailable label="Favorite, not right now"><Heart /></IconButton>
    </div>
{/if}
