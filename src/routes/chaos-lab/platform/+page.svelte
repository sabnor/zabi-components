<script lang="ts">
    import { beforeNavigate } from "$app/navigation";
    import { page } from "$app/state";
    import ZabiPlatformProvider from "../../../components/atoms/ZabiPlatformProvider.svelte";
    import PlatformLab from "./PlatformLab.svelte";

    /** ZabiPlatformProvider for playwright/platform.spec.ts. With `?plain` in the address there is no provider. */
    const plain = $derived(page.url.searchParams.has("plain"));

    let calls = $state<string[]>([]);
    /** How often SvelteKit asked. On `<html>`, to be read when this page is gone. */
    let asked = 0;
    beforeNavigate(() => {
        document.documentElement.dataset.labAsked = String(++asked);
    });
</script>

<svelte:head>
    <title>Platform lab</title>
    <meta name="robots" content="noindex" />
</svelte:head>

<main class="space-y-4 p-4">
    <h1 class="text-headline text-lg font-semibold">Platform lab</h1>
    {#if plain}
        <PlatformLab />
    {:else}
        <ZabiPlatformProvider
            haptic={({ moment }) => void calls.push(`haptic ${moment}`)}
            copy={({ text }) => void calls.push(`copy ${text}`)}
            openLink={({ url }) => void calls.push(`open ${url}`)}
        >
            <PlatformLab />
        </ZabiPlatformProvider>
    {/if}
    <ol class="text-sm text-description" data-testid="calls">
        {#each calls as call, index (index)}<li>{call}</li>{/each}
    </ol>
</main>
