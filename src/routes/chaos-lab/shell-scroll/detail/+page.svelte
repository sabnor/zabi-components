<script lang="ts">
    import { page } from "$app/state";
</script>

<svelte:head><title>AppShell and Back: detail</title></svelte:head>

<h1 class="p-4">detail</h1>
{#each { length: 60 }, row (row)}
    <p class="p-4" id="row-{row}"><a class="underline" href="/chaos-lab/shell-scroll/list{page.url.search}">detail row {row}</a></p>
{/each}
