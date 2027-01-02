<script lang="ts">
    import { page } from "$app/state";
</script>

<svelte:head><title>AppShell and Back: list</title></svelte:head>

<h1 class="p-4">list</h1>
{#each { length: 60 }, row (row)}
    <p class="p-4" id="row-{row}"><a class="underline" href="/chaos-lab/shell-scroll/detail{page.url.search}">list row {row}</a></p>
{/each}
