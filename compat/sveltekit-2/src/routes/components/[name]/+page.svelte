<script lang="ts">
    import type { PageData } from "./$types";
    // Both files beside this one are written by compat/generate-pages.js from the docs site: the load that
    // says which examples a component has (+page.ts), and the file that draws them.
    import ComponentShowcaseExampleDemos from "../ComponentShowcaseExampleDemos.svelte";

    let { data }: { data: PageData } = $props();
    const component = $derived(data.component);
</script>

<svelte:head>
    <title>{component.name}</title>
</svelte:head>

<main class="mx-auto max-w-5xl space-y-6 p-4" data-testid="component-page" data-component={component.name}>
    <h1 class="text-2xl font-semibold text-headline">{component.name}</h1>
    <p data-testid="example-count">{component.examples.length}</p>
    <ComponentShowcaseExampleDemos {component} />
</main>
