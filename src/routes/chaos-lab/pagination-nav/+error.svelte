<script lang="ts">
    import { page } from "$app/state";
</script>

<p class="px-4 text-sm text-error" role="alert" data-testid="nav-error">
    {page.status}: {page.error?.message}
</p>
