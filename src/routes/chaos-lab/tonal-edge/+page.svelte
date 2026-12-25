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
    <!-- A shadow the app gives the control itself, with the properties above unset. -->
    {#each ["inset-ring-2 inset-ring-focus-ring", "[box-shadow:0_0_0_3px_rgb(1,2,3)]", "tonal-edge-own"] as own (own)}
        <div class="flex flex-wrap items-center gap-4" data-testid="own">
            <Button variant="tonal" class={own} data-own="button">Save</Button>
            <IconButton variant="tonal" label="Star" class={own} data-own="icon"><Star size={16} /></IconButton>
            <Chip selected class={own} data-own="chip">Open</Chip>
            <Chip selected href="#x" class={own} data-own="chip">Open</Chip>
        </div>
    {/each}
    {#snippet paint()}<span class="block size-full bg-accent"></span>{/snippet}
    <div class="flex gap-4" style={scopes[1].style}>
        <Button variant="tonal" background={paint} data-testid="covered">Save</Button>
        <fieldset disabled class="contents" data-testid="fieldset">
            <Button variant="tonal" background={paint}>Save</Button>
            <Button variant="tonal">Save</Button>
            <IconButton variant="tonal" label="Star"><Star size={16} /></IconButton>
            <Button variant="tonal" href="#x" data-testid="fieldset-link">Not disabled by it</Button>
        </fieldset>
    </div>
</main>

<style>
    :global(.tonal-edge-own) {
        box-shadow: 0 0 0 3px rgb(1, 2, 3);
    }
</style>
