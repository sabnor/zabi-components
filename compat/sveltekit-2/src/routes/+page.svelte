<script lang="ts">
    import manifest from "$lib/compat-manifest.json";
</script>

<svelte:head>
    <title>zabi-components compatibility app</title>
</svelte:head>

<main class="mx-auto max-w-3xl space-y-6 p-6">
    <h1 class="text-2xl font-semibold text-headline">
        {manifest.package.name}
        {manifest.package.version}
    </h1>
    <p class="text-description">
        The packed tarball in a SvelteKit 2 app. One page for each exported component, with the examples of the
        docs site, and the pages under /kit for what depends on SvelteKit.
    </p>
    <ul class="grid grid-cols-2 gap-x-4 gap-y-1 sm:grid-cols-3" data-testid="component-pages">
        {#each manifest.pages as page (page.name)}
            <li><a class="underline" href={page.route}>{page.name}</a></li>
        {/each}
    </ul>
    <ul class="space-y-1" data-testid="other-pages">
        {#each manifest.handWritten as route (route)}
            <li><a class="underline" href={route}>{route}</a></li>
        {/each}
    </ul>
</main>
