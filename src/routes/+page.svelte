<script lang="ts">
    import CopyButton from "$lib/marketing/CopyButton.svelte";
    import CopyCommand from "$lib/marketing/CopyCommand.svelte";
    import InviteSpecimen from "$lib/marketing/InviteSpecimen.svelte";
    import RebrandDemo from "$lib/marketing/RebrandDemo.svelte";
    import Seo from "$lib/marketing/Seo.svelte";
    import SiteFooter from "$lib/marketing/SiteFooter.svelte";
    import ExternalLink from "@lucide/svelte/icons/external-link";
    import { asset } from "$app/paths";
    import {
        CHANGELOG_URL,
        GITHUB_URL,
        INSTALL_COMMAND,
        NEW_RELEASE,
        STORYBOOK_URL,
        VERSION,
        componentCount,
        guarantees,
        layers,
        newComponents,
        quickStart,
    } from "$lib/marketing/content";

    const primaryLink =
        "focus-ring inline-flex h-12 items-center justify-center rounded-xl bg-action-primary px-6 text-base font-semibold text-action-primary transition-colors hover:bg-action-primary-hover";
    const secondaryLink =
        "focus-ring inline-flex h-12 items-center justify-center rounded-xl border border-border-medium px-6 text-base font-semibold text-headline transition-colors hover:bg-card";
</script>

<Seo
    library
    title="Zabi Components: accessible Svelte 5 components"
    description={`${componentCount} accessible Svelte 5 components with TypeScript, SSR support and Tailwind CSS v4 tokens for light and dark themes.`}
/>

<svelte:head>
    <!-- The headline is the largest paint on this page, so its font is fetched
    with the document instead of after the first layout. -->
    <link
        rel="preload"
        href={asset("/fonts/familjen-grotesk-latin.woff2")}
        as="font"
        type="font/woff2"
        crossorigin="anonymous"
    />
</svelte:head>

<div class="landing bg-background text-body">
    <main>
        <!-- Hero -->
        <section class="hero overflow-hidden" aria-labelledby="hero-title">
            <div
                class="mx-auto grid max-w-7xl gap-14 px-4 pb-20 pt-14 sm:px-6 sm:pt-20 lg:grid-cols-12 lg:gap-10 lg:px-8 lg:pb-28 lg:pt-24"
            >
                <div class="lg:col-span-6 lg:pt-6 xl:col-span-6">
                    <h1
                        id="hero-title"
                        class="display max-w-4xl text-[2.75rem] font-bold leading-[0.98] text-headline sm:text-7xl lg:text-[4.25rem] xl:text-[4.75rem]"
                    >
                        Accessible Svelte&nbsp;5 components, themed by tokens.
                    </h1>
                    <p class="mt-8 max-w-lg text-lg leading-8 text-description sm:text-xl sm:leading-9">
                        {componentCount} components for Svelte and SvelteKit, from buttons and form fields
                        to tables, charts and app navigation. Keyboard support, typed props and light
                        and dark themes come built in.
                    </p>

                    <div class="mt-10 flex flex-col gap-3 sm:flex-row sm:flex-wrap">
                        <a href="/components" class={primaryLink}>Browse components</a>
                        <a href="/docs" class={secondaryLink}>Get started</a>
                    </div>

                    <div class="mt-10">
                        <CopyCommand command={INSTALL_COMMAND} />
                        <ul class="proof mt-3 flex flex-wrap items-center gap-y-1 text-sm text-description">
                            <li>{componentCount} components</li>
                            <li>v{VERSION}</li>
                            <li>MIT licensed</li>
                            <li>SSR-safe</li>
                            <li>Contrast checked on every release</li>
                        </ul>
                        <p class="mt-3 text-sm text-description">
                            Needs Svelte 5.43.8 or newer. Tailwind CSS v4 is optional.
                        </p>
                    </div>
                </div>

                <div class="stage relative lg:col-span-6 xl:col-span-5 xl:col-start-8">
                    <div class="stage-grid" aria-hidden="true"></div>
                    <div class="relative px-3 py-8 sm:px-10 sm:py-12 xl:px-0">
                        <InviteSpecimen />
                    </div>
                </div>
            </div>
        </section>

        <!-- New in this release line. Left out when the catalog holds none of them. -->
        {#if newComponents.length > 0}
            <section class="border-t border-border" aria-labelledby="new-title">
                <div class="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8 lg:py-20">
                    <div class="flex flex-wrap items-baseline justify-between gap-x-8 gap-y-3">
                        <h2
                            id="new-title"
                            class="display text-3xl font-bold leading-tight text-headline sm:text-4xl"
                        >
                            New in {NEW_RELEASE}
                        </h2>
                        <a
                            href={CHANGELOG_URL}
                            target="_blank"
                            rel="noopener noreferrer"
                            class="focus-ring relative rounded-sm text-base font-semibold text-link underline underline-offset-4 before:absolute before:inset-x-0 before:-inset-y-3 hover:text-link-hover"
                            >Changelog<ExternalLink
                                size={14}
                                class="ml-1 inline-block shrink-0 align-[-0.1em] opacity-70"
                                aria-hidden="true"
                            /><span class="sr-only">(opens in a new tab)</span></a
                        >
                    </div>
                    <p class="mt-4 max-w-lg text-lg leading-8 text-description">
                        Added in the {NEW_RELEASE} releases. Each one has a page with a live example,
                        the import line and its props.
                    </p>
                    <ul class="mt-8 grid gap-3 sm:mt-10 sm:grid-cols-2 sm:gap-4 lg:grid-cols-4">
                        {#each newComponents as component (component.name)}
                            <li class="flex">
                                <a
                                    href={`/components/${component.name}`}
                                    class="focus-ring flex w-full flex-col justify-center rounded-2xl border border-border bg-card px-5 py-3 transition-colors hover:border-border-strong sm:justify-start sm:py-5"
                                >
                                    <span class="display text-lg font-bold text-headline">{component.name}</span>
                                    <!-- On a phone a description per card is screens of text
                                    before the rest of the page; the names alone are a list. -->
                                    <span class="mt-2 hidden text-sm leading-6 text-description sm:block">{component.description}</span>
                                </a>
                            </li>
                        {/each}
                    </ul>
                </div>
            </section>
        {/if}

        <!-- Library structure -->
        <section class="border-t border-border bg-card" aria-labelledby="layers-title">
            <div class="mx-auto grid max-w-7xl gap-12 px-4 py-20 sm:px-6 lg:grid-cols-12 lg:px-8 lg:py-28">
                <div class="lg:col-span-4">
                    <div class="lg:sticky lg:top-28">
                        <h2
                            id="layers-title"
                            class="display text-4xl font-bold leading-tight text-headline sm:text-5xl"
                        >
                            Small parts that add up to whole screens.
                        </h2>
                        <p class="mt-6 max-w-lg text-lg leading-8 text-description">
                            Three layers, so you can start as small as you like. Take a single
                            button, or drop in a complete sidebar already built from those same
                            buttons.
                        </p>
                        <a
                            href="/components"
                            class="focus-ring relative mt-8 inline-flex rounded-sm text-base font-semibold text-link underline underline-offset-4 before:absolute before:inset-x-0 before:-inset-y-3 hover:text-link-hover"
                        >
                            See every component with props and examples
                        </a>
                        <p class="mt-4 max-w-lg text-base leading-7 text-description">
                            Or try every variant and state in
                            <a
                                href={STORYBOOK_URL}
                                target="_blank"
                                rel="noopener noreferrer"
                                class="focus-ring relative rounded-sm font-semibold text-link underline underline-offset-4 before:absolute before:inset-x-0 before:-inset-y-3 hover:text-link-hover"
                                >Storybook<ExternalLink
                                    size={14}
                                    class="ml-1 inline-block shrink-0 align-[-0.1em] opacity-70"
                                    aria-hidden="true"
                                /><span class="sr-only">(opens in a new tab)</span></a
                            >.
                        </p>
                    </div>
                </div>

                <ol class="space-y-4 lg:col-span-8">
                    {#each layers as layer, index (layer.id)}
                        <li class="layer rounded-3xl border border-border bg-background p-6 sm:p-8" style="--depth: {index}">
                            <div class="flex flex-wrap items-baseline justify-between gap-x-6 gap-y-2">
                                <h3 class="display text-3xl font-bold text-headline">
                                    {layer.title}
                                </h3>
                                <p class="text-sm font-semibold text-description">
                                    {layer.names.length} components
                                </p>
                            </div>
                            <p class="mt-3 max-w-lg text-base leading-7 text-description">
                                {layer.summary}
                            </p>
                            <ul class="mt-6 flex flex-wrap gap-2">
                                {#each layer.names as name (name)}
                                    <li>
                                        <!-- The pseudo-element widens the tap area into the
                                        gap around each chip (4px past the 1px border on
                                        every side); the chip itself stays 28px. -->
                                        <a
                                            href={`/components/${name}`}
                                            class="focus-ring relative inline-flex h-7 items-center rounded-lg border border-border bg-card px-3 text-sm font-medium text-body transition-colors before:absolute before:-inset-[5px] hover:border-border-strong hover:text-headline"
                                        >
                                            {name}
                                        </a>
                                    </li>
                                {/each}
                            </ul>
                        </li>
                    {/each}
                </ol>
            </div>
        </section>

        <!-- Theming -->
        <section class="border-t border-border" aria-labelledby="theming-title">
            <div class="mx-auto grid max-w-7xl items-center gap-12 px-4 py-20 sm:px-6 lg:grid-cols-12 lg:px-8 lg:py-28">
                <div class="lg:col-span-5">
                    <h2
                        id="theming-title"
                        class="display text-4xl font-bold leading-tight text-headline sm:text-5xl"
                    >
                        Change a few tokens. Every component follows.
                    </h2>
                    <p class="mt-6 max-w-lg text-lg leading-8 text-description">
                        Components never hardcode a color. They read semantic tokens like
                        <code class="whitespace-nowrap rounded bg-card px-2 py-0.5 text-[0.9em] text-headline">action-primary</code>
                        and <code class="whitespace-nowrap rounded bg-card px-2 py-0.5 text-[0.9em] text-headline">focus-ring</code>,
                        so your brand goes in one place: globally, or scoped to a single section.
                    </p>
                    <p class="mt-4 max-w-lg text-lg leading-8 text-description">
                        Each token has a dark value too, so the switch in the top bar re-themes this
                        whole page.
                    </p>
                </div>
                <div class="lg:col-span-7">
                    <RebrandDemo />
                </div>
            </div>
        </section>

        <!-- Guarantees -->
        <section class="border-t border-border bg-card" aria-labelledby="guarantees-title">
            <div class="mx-auto max-w-7xl px-4 py-20 sm:px-6 lg:px-8 lg:py-28">
                <h2
                    id="guarantees-title"
                    class="display max-w-4xl text-4xl font-bold leading-tight text-headline sm:text-5xl"
                >
                    The details you would otherwise write yourself.
                </h2>
                <dl class="mt-14 grid gap-x-12 gap-y-10 sm:grid-cols-2 lg:grid-cols-3">
                    {#each guarantees as item (item.title)}
                        <div class="border-t-2 border-headline pt-5">
                            <dt class="display text-xl font-bold text-headline">{item.title}</dt>
                            <dd class="mt-2 text-base leading-7 text-description">{item.body}</dd>
                        </div>
                    {/each}
                </dl>
            </div>
        </section>

        <!-- Quick start -->
        <section class="border-t border-border" aria-labelledby="start-title">
            <div class="mx-auto grid max-w-7xl gap-12 px-4 py-20 sm:px-6 lg:grid-cols-12 lg:px-8 lg:py-28">
                <div class="lg:col-span-4">
                    <h2
                        id="start-title"
                        class="display text-4xl font-bold leading-tight text-headline sm:text-5xl"
                    >
                        Running in three steps.
                    </h2>
                    <p class="mt-6 max-w-lg text-lg leading-8 text-description">
                        Import the theme CSS once in your global stylesheet. That is what gives
                        the token classes their values.
                    </p>
                    <a
                        href="/docs"
                        class="focus-ring relative mt-8 inline-flex rounded-sm text-base font-semibold text-link underline underline-offset-4 before:absolute before:inset-x-0 before:-inset-y-3 hover:text-link-hover"
                    >
                        Full setup guide, with theming and dark mode
                    </a>
                </div>
                <ol class="space-y-8 lg:col-span-8">
                    {#each quickStart as step, index (step.title)}
                        <li class="grid gap-4 sm:grid-cols-[3rem_1fr]">
                            <span
                                class="display flex size-12 items-center justify-center rounded-full bg-action-primary text-lg font-bold text-action-primary"
                                aria-hidden="true"
                            >
                                {index + 1}
                            </span>
                            <div class="min-w-0">
                                <div class="flex items-end justify-between gap-4">
                                    <h3 class="display pt-2 text-xl font-bold text-headline">{step.title}</h3>
                                    <CopyButton text={step.code} subject={`${step.language} code`} />
                                </div>
                                <!-- svelte-ignore a11y_no_noninteractive_tabindex -->
                                <!-- A scrollable region has to be focusable so it can be
                                scrolled by keyboard (WCAG 2.1.1); the rule cannot tell
                                that this box scrolls. -->
                                <pre
                                    class="focus-ring mt-3 overflow-x-auto rounded-2xl border border-border bg-card p-5 text-sm leading-6 text-headline shadow-sm"
                                    tabindex="0"
                                    role="region"
                                    aria-label={`${step.language} code`}><code>{step.code}</code></pre>
                            </div>
                        </li>
                    {/each}
                </ol>
            </div>
        </section>

        <!-- Final call to action -->
        <section class="px-4 pb-20 sm:px-6 lg:px-8 lg:pb-28" aria-labelledby="cta-title">
            <div class="cta mx-auto max-w-7xl overflow-hidden rounded-[2rem] bg-action-primary px-6 py-16 sm:px-12 lg:py-20">
                <div class="grid items-end gap-10 lg:grid-cols-12">
                    <div class="lg:col-span-8">
                        <h2
                            id="cta-title"
                            class="display text-4xl font-bold leading-tight text-action-primary sm:text-6xl"
                        >
                            Start with one component.
                        </h2>
                        <p class="mt-5 max-w-lg text-lg leading-8 text-action-primary">
                            Every component page lists its props and variants, with examples
                            you can copy into your app.
                        </p>
                    </div>
                    <div class="flex flex-col gap-3 whitespace-nowrap sm:flex-row lg:col-span-4 lg:justify-end">
                        <a
                            href="/components"
                            class="focus-ring inline-flex h-12 items-center justify-center rounded-xl bg-background px-6 text-base font-semibold text-headline transition-opacity hover:opacity-90"
                        >
                            Browse components
                        </a>
                        <a
                            href={GITHUB_URL}
                            class="cta-outline focus-ring inline-flex h-12 items-center justify-center gap-2 rounded-xl border px-6 text-base font-semibold text-action-primary"
                            target="_blank"
                            rel="noopener noreferrer"
                        >
                            View on GitHub
                            <ExternalLink size={16} class="shrink-0 opacity-70" aria-hidden="true" />
                            <span class="sr-only">(opens in a new tab)</span>
                        </a>
                    </div>
                </div>
            </div>
        </section>
    </main>

    <SiteFooter />
</div>

<style>
    .landing :global(.display) {
        /* The site sets this token to its display face in +layout.svelte; a
           brand that sets it (Amber does) changes these headings too. */
        font-family: var(--font-family-heading);
        letter-spacing: -0.02em;
        text-wrap: balance;
    }

    .landing h1.display {
        letter-spacing: -0.035em;
    }

    /* Grid children may shrink below their content (long code, flex rows) instead of widening the page. */
    .landing :global(.grid > *) {
        min-width: 0;
    }

    /* Dot separators as generated content, with empty alt text so they are not announced.
       Every item carries one and the list is pulled left by its width, so the dot that
       would open a wrapped line falls outside the clip instead of dangling there. */
    .proof {
        margin-left: -1.75rem;
        clip-path: inset(0 0 0 1.75rem);
    }

    .proof li::before {
        content: "·" / "";
        display: inline-block;
        width: 1.75rem;
        text-align: center;
        color: var(--color-border-strong);
    }

    .landing pre {
        font-family: ui-monospace, "SF Mono", Menlo, Consolas, monospace;
    }

    /* Hero stage: a dotted drafting surface behind the live specimen.
    Light takes the primary tint as it is. Mixed with the page, as dark does,
    it came out at 1.01:1 against the page and the stage disappeared. */
    .stage-grid {
        position: absolute;
        inset: 0;
        border-radius: 2rem;
        background-color: var(--color-action-primary-subtle);
        background-image: radial-gradient(
            color-mix(in srgb, var(--color-brand-700) 55%, transparent) 1px,
            transparent 1px
        );
        background-size: 1.25rem 1.25rem;
    }

    :global(.dark) .stage-grid {
        background-color: color-mix(in srgb, var(--color-brand-100) 70%, var(--color-background));
        background-image: radial-gradient(
            color-mix(in srgb, var(--color-brand-700) 35%, transparent) 1px,
            transparent 1px
        );
    }

    @media (min-width: 1280px) {
        .stage-grid {
            inset: 0 -40vw 0 -2rem;
            border-radius: 2rem 0 0 2rem;
        }
    }

    .layer {
        margin-left: calc(var(--depth) * 1.5rem);
    }

    @media (max-width: 639px) {
        .layer {
            margin-left: 0;
        }
    }

    .cta-outline {
        border-color: color-mix(in srgb, var(--color-action-primary-text) 70%, transparent);
    }

    .cta-outline:hover {
        background: color-mix(in srgb, var(--color-action-primary-text) 10%, transparent);
    }

    .cta :global(.focus-ring:focus-visible) {
        outline-color: var(--color-action-primary-text);
    }

    @media (prefers-reduced-motion: reduce) {
        .landing :global(*) {
            transition-duration: 0.01ms !important;
            animation-duration: 0.01ms !important;
        }
    }
</style>
