<script lang="ts">
    import { afterNavigate, pushState } from "$app/navigation";
    import { page } from "$app/state";
    import type { Snippet } from "svelte";

    import Button from "../../../components/atoms/Button.svelte";
    import Drawer from "../../../components/molecules/Drawer.svelte";
    import { createBackToClose } from "../../../components/util/back-to-close.js";

    let { children }: { children: Snippet } = $props();

    /** A menu that outlives a navigation: it is in the layout, and closes once the page has changed. */
    const menu = createBackToClose({ push: () => pushState("", { ...page.state }) });
    afterNavigate(() => {
        menu.open = false;
    });
</script>

<div class="mx-auto max-w-lg p-4">
    <Button data-testid="open-menu" onclick={() => (menu.open = true)}>Menu</Button>
</div>
<Drawer bind:open={menu.open} title="Menu" data-testid="menu">
    <a class="underline" href="/chaos-lab/back-to-close/next?from=menu" data-testid="menu-link">
        Next page
    </a>
</Drawer>
{@render children()}
