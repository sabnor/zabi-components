<script lang="ts">
    import { onMount } from "svelte";
    import Breadcrumbs from "../../../components/molecules/Breadcrumbs.svelte";

    /**
     * Breadcrumbs under the conditions a demo card does not have, for playwright/breadcrumbs.spec.ts.
     *
     * The page is the whole width with the usual 16px of padding, as a Breadcrumbs sits in an app. Three
     * trails: one that is collapsed, one with labels far too long for a phone, and one that the app swaps for
     * another by a window event, `breadcrumbs-lab` with `{ trail: "short" | "deep" }`, so a collapsed trail
     * can be seen to collapse again for a different page.
     */
    const deep = [
        { label: "Home", href: "/chaos-lab/breadcrumbs#home" },
        { label: "Shop", href: "/chaos-lab/breadcrumbs#shop" },
        { label: "Clothes", href: "/chaos-lab/breadcrumbs#clothes" },
        { label: "Jackets", href: "/chaos-lab/breadcrumbs#jackets" },
        { label: "Winter", href: "/chaos-lab/breadcrumbs#winter" },
        { label: "Parkas", href: "/chaos-lab/breadcrumbs#parkas" },
        { label: "Down parka with a hood" },
    ];
    const longLabels = [
        { label: "Home", href: "/chaos-lab/breadcrumbs#home" },
        {
            label: "A category with a name so long that it cannot possibly fit on a phone in one single line",
            href: "/chaos-lab/breadcrumbs#category",
        },
        {
            label: "Supercalifragilisticexpialidocious_unbreakable_page_title_without_any_space_to_wrap_at",
        },
    ];
    const short = [
        { label: "Home", href: "/chaos-lab/breadcrumbs#home" },
        { label: "Shop", href: "/chaos-lab/breadcrumbs#shop" },
        { label: "Other page" },
    ];

    let swapped = $state(false);
    onMount(() => {
        const listener = (event: Event) => {
            swapped = (event as CustomEvent<{ trail?: string }>).detail?.trail === "short";
        };
        window.addEventListener("breadcrumbs-lab", listener);
        return () => window.removeEventListener("breadcrumbs-lab", listener);
    });
</script>

<svelte:head>
    <title>Breadcrumbs lab</title>
    <meta name="robots" content="noindex" />
</svelte:head>

<main class="space-y-6 px-4 py-4" data-testid="lab">
    <h1 class="text-lg font-semibold text-headline">Breadcrumbs lab</h1>
    <Breadcrumbs items={swapped ? short : deep} maxItems={4} label="Collapsed trail" data-testid="lab-collapsed" />
    <Breadcrumbs items={longLabels} label="Long labels" data-testid="lab-long" />
    <p class="text-sm text-description">Text after the trails, to see where focus goes.</p>
</main>
