<script lang="ts">
    import { page } from "$app/state";
    import Button from "../../../components/atoms/Button.svelte";
    import Drawer from "../../../components/molecules/Drawer.svelte";
    import type { ComponentProps } from "svelte";

    /** A Drawer with a status bar and a notch around it, for playwright/drawer-safe-area.spec.ts. */
    const asked = (name: string) => page.url.searchParams.get(name) ?? undefined;
    const side = $derived(asked("side") as ComponentProps<typeof Drawer>["side"]);
    const size = $derived(asked("size") as ComponentProps<typeof Drawer>["size"]);
    /** Classes an app may give the panel. Written out, so Tailwind makes them. */
    const CLASSES = [
        "pt-[env(safe-area-inset-top)]", "ps-4", "pe-6", "px-4", "pl-4", "pr-4", "p-4", "pt-4", "py-4", "sm:px-4", "w-[20rem]", "max-w-xs",
    ];
    const own = $derived(CLASSES.find((name) => name === asked("class")));

    let open = $state(false);
    $effect(() => {
        const dir = asked("dir");
        if (!dir) return;
        document.documentElement.dir = dir;
        return () => document.documentElement.removeAttribute("dir");
    });
</script>

<svelte:head>
    <title>Drawer safe area lab</title>
    <meta name="robots" content="noindex" />
</svelte:head>

<main class="space-y-4 p-4">
    <h1 class="text-lg font-semibold text-headline">Drawer safe area lab</h1>
    <Button onclick={() => (open = true)}>Open</Button>
    <Drawer bind:open title="A title that is long enough to reach the close button of the panel" {side} {size} class={own}>
        <p class="text-body" data-lab-text>
            A text that is long enough to fill the width of the panel, whichever side it opens from and however wide it is.
        </p>
        {#snippet footer()}<Button data-lab-save onclick={() => (open = false)}>Save</Button>{/snippet}
    </Drawer>
</main>
