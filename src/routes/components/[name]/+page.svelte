<script lang="ts">
    import ComponentShowcaseExampleDemos from "../ComponentShowcaseExampleDemos.svelte";
    import CodeBlock from "../../../components/atoms/CodeBlock.svelte";
    import Heading from "../../../components/atoms/Heading.svelte";
    import Header from "../../../components/molecules/Header.svelte";
    import Page from "../../../components/molecules/Page.svelte";
    import PropsTable from "../../../components/molecules/PropsTable.svelte";
    import Section from "../../../components/molecules/Section.svelte";
    import type { PageData } from "./$types";

    import { layerPath, layers } from "$lib/marketing/content";
    import Seo from "$lib/marketing/Seo.svelte";
    let { data }: { data: PageData } = $props();

    const component = $derived(data.component);

    /**
     * Catalog descriptions are written for the page header and some are under
     * 50 characters. A search snippet has room for about 160, so the rest says
     * what the page holds, in the longest form that still fits.
     */
    const metaDescription = $derived.by(() => {
        const candidates = [
            `${component.description} Live example, props and defaults for the ${component.name} component in Svelte 5.`,
            `${component.description} Svelte 5 component with a live example and props.`,
        ];
        return (
            candidates.find((candidate) => candidate.length <= 160) ??
            component.description
        );
    });

    const breadcrumbs = $derived([
        { name: "Components", path: "/components" },
        {
            name:
                layers.find((layer) => layer.id === component.category)
                    ?.title ?? component.category,
            path: layerPath(component.category),
        },
        { name: component.name },
    ]);

    let modalOpen = $state(false);
    let slideUpOpen = $state(false);
    let activeTab = $state("tab1");
    let selectValue = $state<string | number | undefined>(undefined);
    let sidebarPath = $state("/revenue");
    let sidebarSearchValue = $state("");
    let sidebarSearchPanelOpen = $state(false);
    let sidebarProjectSearch = $state("");
    let selectedProjectId = $state("proj-zabi-web");
</script>

<Seo
    title={`${component.name}: Svelte 5 component | Zabi Components`}
    description={metaDescription}
    {breadcrumbs}
/>

<svelte:head>
    <!-- The same page as Markdown, for a reader that is a program: /llms.txt lists them all. -->
    <link rel="alternate" type="text/markdown" href={`/components/${component.name}.md`} />
</svelte:head>

<Page class="max-w-4xl">
    <!-- A name is one word, and the longest are wider than a phone at the size
    of a heading: the size follows the screen until it fits at full size. -->
    <Header
        class="[&_h1]:max-sm:text-[clamp(1.5rem,8.2vw,2.25rem)]"
        title={component.name}
        description={component.description}
        category={component.category}
        variantsStates={component.variants}
    />

    <Section
        title="Live example"
        description="Default usage you can copy and adapt."
        padding="flush"
        background="transparent"
        maxWidth="none"
        class="pt-2 sm:px-6 lg:px-8"
    >
        <ComponentShowcaseExampleDemos
            {component}
            bind:modalOpen
            bind:slideUpOpen
            bind:activeTab
            bind:selectValue
            bind:sidebarPath
            bind:sidebarSearchValue
            bind:sidebarSearchPanelOpen
            bind:sidebarProjectSearch
            bind:selectedProjectId
        />
    </Section>

    <!-- After the examples, not before them: the first example stays where it
    was on the first screen, which a demo that opens a popover depends on. An
    h2 at the size of a label. The sections are `flush` and the side padding is
    set here, the same on all three: none on a phone, where the page has one already. -->
    <section class="space-y-2 sm:px-6 lg:px-8" aria-labelledby="import-title">
        <Heading level={2} size={6} id="import-title" text="Import" />
        <CodeBlock
            code={`import { ${component.name} } from "zabi-components";`}
            language="typescript"
        />
    </section>

    <div id="props" class="scroll-mt-20 lg:scroll-mt-4">
        <Section
            title="Props"
            description="The props you are most likely to need, with types and defaults."
            padding="flush"
            background="transparent"
            maxWidth="none"
            class="sm:px-6 lg:px-8"
        >
            <PropsTable props={component.props} />
        </Section>
    </div>
</Page>
