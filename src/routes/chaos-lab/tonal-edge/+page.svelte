<script lang="ts">
    import Star from "@lucide/svelte/icons/star";
    import { Button, Chip, IconButton } from "../../../components/index.js";

    /** The edge of a tonal button with its two properties set and without them, for playwright/tonal-edge.spec.ts. */
    const scopes = [
        { id: "default", style: "" },
        {
            id: "set",
            style: "--color-action-tonal-border: rgb(200, 30, 90); --action-tonal-border-width: 2px; --color-chip-selected-border: rgb(200, 30, 90); --chip-selected-border-width: 2px;",
        },
    ];
</script>

<svelte:head>
    <title>Tonal edge lab</title>
    <meta name="robots" content="noindex" />
</svelte:head>

<main class="flex flex-col gap-4 p-4">
    {#each scopes as { id, style } (id)}
        <div class="flex flex-wrap items-center gap-4" {style} data-testid={id}>
            <Button variant="tonal" data-edge="button">Save</Button>
            <Button variant="tonal" href="#x" data-edge="link">Save</Button>
            <IconButton variant="tonal" label="Star" data-edge="icon"><Star size={16} /></IconButton>
            <IconButton variant="tonal" pressed label="Starred" data-edge="pressed"><Star size={16} /></IconButton>
            <Chip selected data-edge="chip">Open</Chip>
            <Button variant="tonal" disabled data-flat>Save</Button>
            <Button variant="tonal" unavailable data-flat>Save</Button>
            <IconButton variant="tonal" disabled label="Star" data-flat><Star size={16} /></IconButton>
        </div>
    {/each}
</main>
