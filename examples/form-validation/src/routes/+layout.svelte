<script lang="ts">
    import "../app.css";

    let { children } = $props();
</script>

<svelte:head>
    <title>Sign up for the workshop</title>
</svelte:head>

<main class="mx-auto max-w-[34rem] p-6">
    <h1 class="mb-4 text-xl font-semibold">Sign up for the workshop</h1>
    {@render children()}
</main>
