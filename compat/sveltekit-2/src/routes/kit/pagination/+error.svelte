<script lang="ts">
    // $app/stores, not $app/state: the lowest SvelteKit 2 this app is built on has no $app/state.
    import { page } from "$app/stores";
</script>

<p class="px-4 text-sm text-error" role="alert" data-testid="nav-error">
    {$page.status}: {$page.error?.message}
</p>
