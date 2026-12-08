<script lang="ts">
    import Breadcrumbs from "../../../components/molecules/Breadcrumbs.svelte";
    import type { DemoRendererProps } from "./types";

    let { exampleIndex }: DemoRendererProps = $props();

    const shop = [
        { label: "Home", href: "/components/Breadcrumbs#home" },
        { label: "Shop", href: "/components/Breadcrumbs#shop" },
        { label: "Clothes", href: "/components/Breadcrumbs#clothes" },
        { label: "Jackets" },
    ];

    const deep = [
        { label: "Home", href: "/components/Breadcrumbs#home" },
        { label: "Shop", href: "/components/Breadcrumbs#shop" },
        { label: "Clothes", href: "/components/Breadcrumbs#clothes" },
        { label: "Jackets", href: "/components/Breadcrumbs#jackets" },
        { label: "Winter", href: "/components/Breadcrumbs#winter" },
        { label: "Parkas", href: "/components/Breadcrumbs#parkas" },
        { label: "Down parka with a hood" },
    ];

    const longLabels = [
        { label: "Home", href: "/components/Breadcrumbs#home" },
        {
            label: "A category with a name so long that it cannot fit on a phone in one line",
            href: "/components/Breadcrumbs#category",
        },
        { label: "An even longer page title that is the current page and keeps going and going and going" },
    ];

    const swedish = [
        { label: "Hem", href: "/components/Breadcrumbs#hem" },
        { label: "Butik", href: "/components/Breadcrumbs#butik" },
        { label: "Kläder", href: "/components/Breadcrumbs#klader" },
        { label: "Jackor", href: "/components/Breadcrumbs#jackor" },
        { label: "Vinter", href: "/components/Breadcrumbs#vinter" },
        { label: "Parkas" },
    ];
</script>

{#if exampleIndex === 0}
    <div class="w-full">
        <Breadcrumbs items={shop} label="Product path" data-testid="breadcrumbs-demo-basic" />
    </div>
{:else if exampleIndex === 1}
    <div class="w-full">
        <Breadcrumbs items={deep} maxItems={4} label="Collapsed path" data-testid="breadcrumbs-demo-collapsed" />
    </div>
{:else if exampleIndex === 2}
    <div class="w-full">
        <Breadcrumbs items={longLabels} label="Long labels" data-testid="breadcrumbs-demo-long" />
    </div>
{:else if exampleIndex === 3}
    <div class="w-full">
        <Breadcrumbs
            items={swedish}
            maxItems={4}
            strings={{
                label: "Sökväg",
                showAll: (hidden) => `Visa alla nivåer, ${hidden} dolda`,
            }}
            data-testid="breadcrumbs-demo-translated"
        />
    </div>
{/if}
