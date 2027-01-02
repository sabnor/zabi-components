<script lang="ts">
    import type { Snippet } from "svelte";
    import ArrowLeft from "@lucide/svelte/icons/arrow-left";
    import { page } from "$app/state";
    import SidebarNavigation from "../../components/organisms/SidebarNavigation.svelte";
    import type { SidebarNavigationItem } from "../../components/organisms/SidebarNavigation.svelte";
    import type { ComponentMetadata } from "../../types/page.types";
    import { componentsCatalog as components } from "$lib/showcase/components-catalog";
    import SiteFooter from "$lib/marketing/SiteFooter.svelte";
    import { newComponents } from "$lib/marketing/content";
    import { categories } from "$lib/showcase/components-showcase-constants";

    type ShowcaseCatalog = ComponentMetadata["category"] | "all";

    interface Props {
        children: Snippet;
    }

    let { children }: Props = $props();

    /** `/components` itself lists every component; the pages under it link back to it. */
    const onOverview = $derived(page.url.pathname.replace(/\/$/, "") === "/components");

    const backLink =
        "focus-ring relative inline-flex items-center gap-1 rounded-sm text-sm font-semibold text-link underline underline-offset-4 before:absolute before:-inset-x-2 before:-inset-y-3 hover:text-link-hover";

    /** Components added in the current release line: their rows are marked "New". */
    const newNames = new Set(newComponents.map((entry) => entry.name));

    let sidebarOpen = $state(false);
    let componentsNavSearch = $state("");

    /**
     * Every component is listed unless the address names one category
     * (`?catalog=molecules`). So a component opened from anywhere shows the
     * whole catalog, with All marked.
     */
    const selectedCategory = $derived.by((): ShowcaseCatalog => {
        const named = page.url.searchParams.get("catalog");
        return named === "atoms" || named === "molecules" || named === "organisms"
            ? named
            : "all";
    });

    const catalogQuerySuffix = $derived(
        selectedCategory === "all" ? "" : `?catalog=${selectedCategory}`,
    );

    const currentComponents = $derived.by(() => {
        if (selectedCategory === "all") {
            return [
                ...components.atoms,
                ...components.molecules,
                ...components.organisms,
            ];
        }
        return components[selectedCategory] || [];
    });

    const docsSidebarCurrentPath = $derived(
        `${page.url.pathname}${page.url.search}`,
    );

    /**
     * Where a category row leads: the first component of the category, with
     * `?catalog=` naming it; the row that lists every one has none. A real address, so
     * the row works as a link does: in a new tab, copied, and before the
     * page has hydrated. (It was `category:molecules`, a scheme that does
     * not exist, caught by a click handler.)
     *
     * The fragment names the category. It keeps the row's address apart from
     * that of the component it leads to, which is a row of its own further
     * down: the page is marked `aria-current="page"` and the category
     * `aria-current="location"`, one of each.
     */
    function categoryHref(categoryId: string): string {
        const first = firstInCategory(categoryId);
        const suffix = categoryId === "all" ? "" : `?catalog=${categoryId}`;
        return `/components/${first?.name ?? ""}${suffix}#catalog-${categoryId}`;
    }

    const docsSidebarItems = $derived.by((): SidebarNavigationItem[] => {
        const categoryItems: SidebarNavigationItem[] = categories.map(
            (category) => ({
                id: `category-${category.id}`,
                label: category.label,
                href: categoryHref(category.id),
                badgeText:
                    category.id === "all"
                        ? components.atoms.length +
                          components.molecules.length +
                          components.organisms.length
                        : components[category.id]?.length,
                group: "primary",
            }),
        );

        const componentItems: SidebarNavigationItem[] = currentComponents.map(
            (component: ComponentMetadata) => ({
                id: `component-${component.name.toLowerCase()}`,
                label: component.name,
                href: `/components/${component.name}${catalogQuerySuffix}`,
                badge: newNames.has(component.name) ? "New" : undefined,
                group: "secondary",
            }),
        );

        return [...categoryItems, ...componentItems];
    });

    function firstInCategory(categoryId: string): ComponentMetadata | undefined {
        if (categoryId === "all") {
            return [
                ...components.atoms,
                ...components.molecules,
                ...components.organisms,
            ][0];
        }
        return components[categoryId]?.[0];
    }

    /** Every row is a link with an address of its own; all that is left to do is close the drawer. */
    function handleDocsSidebarNavigate(): void {
        sidebarOpen = false;
    }
</script>

<div class="bg-background">
    <!-- From `lg` up the page fills the screen and the catalog and the content
    scroll beside each other. Below it there is no catalog beside the page, so
    the document scrolls: a phone's browser then folds its own bars away. -->
    <div
        class="flex w-full max-w-screen lg:h-[calc(100dvh-var(--site-header-height))] lg:min-h-0"
    >
        <!-- From `lg` up the catalog is a rail beside the page. Below that
        SidebarShell's drawer mode shows the same sidebar in a Drawer, opened
        by the button above the page content. -->
        <div class="flex shrink-0 flex-col lg:h-full lg:min-h-0">
            <SidebarNavigation
                class="min-h-0 flex-1"
                mode="expanded"
                aria-label="Component catalog"
                items={docsSidebarItems}
                currentPath={docsSidebarCurrentPath}
                activePrimaryHref={categoryHref(selectedCategory)}
                bind:searchValue={componentsNavSearch}
                searchMode="input"
                showProfile={false}
                emptyStateTitle="Nothing matches"
                emptyStateDescription="Try another term to find categories or components."
                onnavigate={handleDocsSidebarNavigate}
                mobile="drawer"
                bind:open={sidebarOpen}
                drawerTitle="Components"
            />
        </div>

        <div class="flex min-w-0 flex-1 flex-col lg:min-h-0">
            <!-- `relative` makes this the containing block for absolutely
            positioned descendants. Without it an `sr-only` span far down the
            content is not clipped by this scroller, and it stretches the
            document itself: blank space to scroll through under the page. -->
            <div
                class="relative flex flex-1 flex-col lg:min-h-0 lg:overflow-y-auto lg:overscroll-y-contain"
                data-testid="catalog-content"
            >
                <!-- The site's skip link lands here, past the top bar and the catalog. -->
                <main id="content" tabindex="-1" class="flex-1 p-4 sm:p-8">
                <div class="mb-6 flex flex-wrap items-center gap-x-3 lg:hidden">
                    <button
                        type="button"
                        onclick={() => (sidebarOpen = !sidebarOpen)}
                        class="focus-ring -ml-2 flex min-h-11 cursor-pointer items-center gap-3 rounded-control px-2 text-sm font-semibold text-headline transition-colors hover:bg-surface-hover"
                        aria-haspopup="dialog"
                        aria-expanded={sidebarOpen}
                        data-testid="catalog-menu-button"
                    >
                        <span class="text-2xl font-normal text-description" aria-hidden="true">☰</span>
                        Browse components
                    </button>
                    <!-- The way back to the index takes no room of its own, so a
                    component page starts where it did before the index existed:
                    here it shares the row, and from `lg` it sits in the padding
                    above the page (below). -->
                    {#if !onOverview}
                        <a href="/components" class="{backLink} ml-auto">
                            <ArrowLeft size={14} class="shrink-0" aria-hidden="true" />
                            Overview
                        </a>
                    {/if}
                </div>

                {#if !onOverview}
                    <div class="hidden h-0 lg:block">
                        <a href="/components" class="{backLink} -top-7">
                            <ArrowLeft size={14} class="shrink-0" aria-hidden="true" />
                            All components
                        </a>
                    </div>
                {/if}

                {@render children()}
                </main>
                <!-- The end of the scroll area, so it shows once a page is read to the
                bottom. It sits outside <main>, which keeps it the page's contentinfo. -->
                <SiteFooter />
            </div>
        </div>
    </div>
</div>
