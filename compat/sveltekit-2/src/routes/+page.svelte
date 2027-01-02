<script lang="ts">
    import manifest from "$lib/compat-manifest.json";
</script>

<svelte:head>
    <title>zabi-components compatibility app</title>
</svelte:head>

<!-- compat/run.js reads `data-compat-app` from each server it starts: the package and the profile this app was built with. -->
<main class="mx-auto max-w-3xl space-y-6 p-6" data-compat-app={manifest.identity}>
    <h1 class="text-2xl font-semibold text-headline">
        {manifest.package.name}
        {manifest.package.version}
    </h1>
    <p class="text-sm text-description" data-testid="compat-profile">Profile: {manifest.profile ?? "none"}</p>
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
