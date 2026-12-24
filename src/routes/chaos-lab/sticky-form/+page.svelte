<script lang="ts">
    import { page } from "$app/state";
    import Button from "../../../components/atoms/Button.svelte";
    import Input from "../../../components/atoms/Input.svelte";
    import StickyActionBar from "../../../components/molecules/StickyActionBar.svelte";

    /**
     * A form that scrolls with the page, and its StickyActionBar, for
     * playwright/sticky-form.spec.ts. `?box` puts the form in a scrolling box
     * of its own, on a page that scrolls too.
     */
    const inBox = $derived(page.url.searchParams.has("box"));
    const fields = Array.from({ length: 14 }, (_, index) => index + 1);
</script>

<svelte:head>
    <title>Sticky form lab</title>
    <meta name="robots" content="noindex" />
</svelte:head>

{#snippet form()}
    <form class="flex flex-col" data-testid="form">
        <div class="space-y-4 p-4">
            {#each fields as field (field)}
                <Input id="field-{field}" label="Field {field}" />
            {/each}
        </div>
        <StickyActionBar label="Form">
            <Button size="lg" fullWidth>Save</Button>
        </StickyActionBar>
    </form>
{/snippet}

{#if inBox}
    <div class="h-[500px] overflow-y-auto border border-border" data-testid="box">
        {@render form()}
    </div>
    <div class="h-[1200px]"></div>
{:else}
    {@render form()}
{/if}
