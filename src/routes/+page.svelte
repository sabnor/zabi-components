<script lang="ts">
    import CopyCommand from "$lib/marketing/CopyCommand.svelte";
    import ComponentRiver from "$lib/marketing/home/ComponentRiver.svelte";
    import HeroSatellites from "$lib/marketing/home/HeroSatellites.svelte";
    import PhoneDemo from "$lib/marketing/home/PhoneDemo.svelte";
    import StringsDemo from "$lib/marketing/home/StringsDemo.svelte";
    import LookPicker from "$lib/marketing/LookPicker.svelte";
    import InviteSpecimen from "$lib/marketing/InviteSpecimen.svelte";
    import RebrandDemo from "$lib/marketing/RebrandDemo.svelte";
    import Seo from "$lib/marketing/Seo.svelte";
    import SiteFooter from "$lib/marketing/SiteFooter.svelte";
    import ArrowRight from "@lucide/svelte/icons/arrow-right";
    import ExternalLink from "@lucide/svelte/icons/external-link";
    import { asset } from "$app/paths";
    import Badge from "../components/atoms/Badge.svelte";
    import Button from "../components/atoms/Button.svelte";
    import Card from "../components/atoms/Card.svelte";
    import CodeBlock from "../components/atoms/CodeBlock.svelte";
    import Container from "../components/atoms/Container.svelte";
    import Heading from "../components/atoms/Heading.svelte";
    import Text from "../components/atoms/Text.svelte";
    import {
        CHANGELOG_URL,
        INSTALL_COMMAND,
        NEW_RELEASE,
        THEME_COMMAND,
        VERSION,
        layers,
        limits,
        newComponents,
        phoneDetails,
        quickStart,
        repoFile,
        repoFolder,
    } from "$lib/marketing/content";
    import { pointerDepth } from "$lib/marketing/motion";
    import {
        A11Y_RESULTS_PATH,
        CODEMOD_COMMAND,
        LLMS_TXT_PATH,
        MIGRATING_URL,
    } from "$lib/marketing/v10-links";

    /** One gutter for every band of the page; Container gives the first two steps. */
    const gutter = "lg:px-8";
    const band = "py-12 sm:py-16 lg:py-24";
</script>

<Seo
    library
    title="Svelte component library you can theme | Zabi Components"
    description="Svelte 5 components that take your look: one theme sets the font, corners, shadows and colors. Forms, charts, navigation and sheets for SvelteKit, on phones and desktops."
/>

<svelte:head>
    <!-- The headline is the largest paint on this page, so its font is fetched
    with the document instead of after the first layout. -->
    <link
        rel="preload"
        href={asset("fonts/familjen-grotesk-latin.woff2")}
        as="font"
        type="font/woff2"
        crossorigin="anonymous"
    />
</svelte:head>

<!-- A link on a line of its own: a box of its own to press, 44px on a touch
screen. Pulled left by its padding so the text lines up with what is above it. -->
{#snippet go(href: string, label: string)}
    <Button {href} variant="text" class="-mx-2">{label}</Button>
{/snippet}

<!-- The same, to a file on GitHub: says that it opens a new tab. -->
{#snippet out(href: string, label: string)}
    <Button {href} variant="text" class="-mx-2" target="_blank" rel="noopener noreferrer">
        {label}
        <ExternalLink size={14} class="shrink-0 opacity-70" aria-hidden="true" />
        <span class="sr-only">(opens in a new tab)</span>
    </Button>
{/snippet}

<!-- A link to GitHub inside a sentence. `lg` is the size of the text around it. -->
{#snippet outInline(href: string, label: string)}
    <Button {href} variant="link" size="lg" target="_blank" rel="noopener noreferrer"
        >{label}<ExternalLink
            size={14}
            class="ml-1 inline-block shrink-0 align-[-0.1em] opacity-70"
            aria-hidden="true"
        /><span class="sr-only">(opens in a new tab)</span></Button
    >
{/snippet}

<!-- The heading and opening lines of a section. `id` names the section. -->
{#snippet intro(id: string, title: string, body: string)}
    <div data-zabi-reveal="rise">
        <Heading level={2} variant="display" fluid {id}>{title}</Heading>
        <Text size="lg" tone="description" class="mt-6 max-w-lg">{body}</Text>
    </div>
{/snippet}

<div class="landing bg-background text-body">
    <main>
        <!-- Opening. The text arrives first (the library's `data-zabi-entrance`, in
        order of `--zabi-reveal-index`); the stage on the right is three planes that part as the page scrolls. -->
        <section class="hero overflow-x-clip" aria-labelledby="hero-title">
            <Container class="grid gap-10 pb-16 pt-8 sm:pt-20 lg:grid-cols-12 lg:pb-24 lg:pt-24 {gutter}">
                <div class="lg:col-span-6 lg:pt-6">
                    <!-- No delay on the headline: it is the largest paint. It is set
                    smaller than the display step below `sm`, so the action under
                    it is on the first screen of a 320px phone. -->
                    <Heading
                        level={1}
                        variant="display"
                        id="hero-title"
                        class="text-3xl leading-9 sm:text-6xl sm:leading-none"
                        data-zabi-entrance="rise"
                    >
                        A Svelte component library <span class="text-link">you can make your own.</span>
                    </Heading>
                    <Text
                        tone="description"
                        class="mt-4 max-w-lg sm:mt-8 sm:text-lg sm:leading-8"
                        data-zabi-entrance="rise"
                        style="--zabi-reveal-index: 1"
                    >
                        Forms, charts, navigation and sheets for SvelteKit apps. One theme sets the font, corners,
                        shadows and colors.
                    </Text>

                    <div
                        class="mt-6 flex flex-col items-start gap-4 sm:mt-10"
                        data-zabi-entrance="rise"
                        style="--zabi-reveal-index: 2"
                    >
                        <Button href="/components" size="lg" class="max-sm:w-full">Browse components</Button>
                        <CopyCommand command={INSTALL_COMMAND} />
                    </div>

                    <div data-zabi-entrance="rise" style="--zabi-reveal-index: 3">
                        <LookPicker legend="Change the look of this page" class="mt-8 max-w-lg" />
                    </div>

                    <ul
                        class="mt-8 flex list-none flex-wrap gap-2 p-0"
                        aria-label="Package facts"
                        data-zabi-entrance="rise"
                        style="--zabi-reveal-index: 3"
                    >
                        <li><Badge variant="neutral">v{VERSION}</Badge></li>
                        <li><Badge variant="neutral">MIT license</Badge></li>
                        <li><Badge variant="neutral">Svelte 5</Badge></li>
                        <li><Badge variant="neutral">SvelteKit 2 and 3</Badge></li>
                        <li><Badge variant="neutral">Tailwind CSS 4 or plain CSS</Badge></li>
                    </ul>
                </div>

                <!-- The stage. Back to front: a glow, the dotted surface, the
                invite form, and small live components around it. Each plane
                scrolls at its own speed (`m-depth`); the front one also leans
                away from the pointer. -->
                <div
                    class="stage m-stage relative lg:col-span-6 xl:col-span-5 xl:col-start-8"
                    use:pointerDepth
                    data-testid="hero-stage"
                >
                    <div class="stage-plane m-depth m-decor" style="--depth: -70" aria-hidden="true">
                        <div class="stage-glow" data-zabi-entrance="fade" style="--zabi-reveal-index: 1"></div>
                    </div>
                    <div class="stage-plane m-depth" style="--depth: -36" aria-hidden="true" data-testid="hero-surface">
                        <div class="stage-grid" data-zabi-entrance="fade" style="--zabi-reveal-index: 1"></div>
                    </div>
                    <div class="relative px-3 py-20 sm:px-10 xl:px-0" data-zabi-entrance="rise" style="--zabi-reveal-index: 2">
                        <InviteSpecimen />
                    </div>
                    <HeroSatellites />
                </div>
            </Container>
        </section>

        <!-- A band of the components themselves, moved by the scroll. -->
        <ComponentRiver />

        <!-- Your look -->
        <section aria-labelledby="theming-title">
            <Container class="grid items-center gap-10 {band} lg:grid-cols-12 {gutter}">
                <div class="lg:col-span-6">
                    {@render intro(
                        "theming-title",
                        "One theme file, a different look.",
                        "Pick a look. The settings shown and a font file are all it took. With --strict, the generator fails when a text pair in the theme is below WCAG AA.",
                    )}
                    <div class="mt-8 space-y-4" data-zabi-reveal="rise">
                        <CodeBlock compact language="bash" code={THEME_COMMAND} copyLabel="Copy theme command" />
                        {@render go("/theming#generator", "How the generator works")}
                    </div>
                </div>
                <div class="lg:col-span-6" data-zabi-reveal="scale" style="--zabi-reveal-index: 1">
                    <RebrandDemo />
                </div>
            </Container>
        </section>

        <!-- On a phone -->
        <section class="border-t border-border" aria-labelledby="phone-title">
            <Container class="grid items-center gap-10 {band} lg:grid-cols-12 {gutter}">
                <div class="lg:col-span-7">
                    {@render intro(
                        "phone-title",
                        "Ready for phones, too.",
                        "The button in the demo opens a sheet you can drag.",
                    )}
                    <dl class="m-0 mt-8 grid gap-x-8 gap-y-5 sm:grid-cols-2" data-zabi-reveal="rise">
                        {#each phoneDetails as item (item.title)}
                            <div>
                                <dt class="font-semibold text-headline">{item.title}</dt>
                                <dd class="m-0 mt-1 text-description">{item.body}</dd>
                            </div>
                        {/each}
                    </dl>
                    <Text tone="description" class="mt-6 max-w-lg">
                        All four are covered by {@render outInline(repoFolder("playwright"), "browser tests")}. The few
                        smaller targets are
                        {@render outInline(repoFile("playwright/touch-targets.spec.ts"), "listed with a reason")}.
                    </Text>
                </div>
                <div class="lg:col-span-5" data-zabi-reveal="scale">
                    <PhoneDemo />
                </div>
            </Container>
        </section>

        <!-- Your language -->
        <section class="border-t border-border" aria-labelledby="strings-title">
            <Container class="grid items-center gap-10 {band} lg:grid-cols-12 {gutter}">
                <div class="lg:col-span-6">
                    {@render intro(
                        "strings-title",
                        "Your language, set in one place.",
                        "One provider replaces nearly all the built-in words, on the server too. English is included, and you write the rest.",
                    )}
                    <div class="mt-4">
                        {@render go("/components/ZabiStringsProvider", "How to replace the words")}
                    </div>
                </div>
                <div class="lg:col-span-6" data-zabi-reveal="scale">
                    <StringsDemo />
                </div>
            </Container>
        </section>

        <!-- What is in it -->
        <section class="border-t border-border" aria-labelledby="layers-title">
            <Container class="{band} {gutter}">
                {@render intro(
                    "layers-title",
                    "Svelte UI components, from a button to an app shell.",
                    "Typed with TypeScript, rendered on the server, in light and dark.",
                )}
                <ul class="m-0 mt-10 grid list-none gap-4 p-0 lg:mt-14 lg:grid-cols-3">
                    {#each layers as layer, index (layer.id)}
                        <li data-zabi-reveal="rise" style="--zabi-reveal-index: {index}">
                            <Card size="lg" class="h-full">
                                <Heading level={3} size={4}>{layer.title}</Heading>
                                <!-- The best-known of the layer; the catalog index lists every one. -->
                                <ul class="m-0 mt-4 flex list-none flex-wrap gap-2 p-0">
                                    {#each layer.featured as name (name)}
                                        <li class="max-w-full">
                                            <Button href={`/components/${name}`} variant="outline" size="sm">{name}</Button>
                                        </li>
                                    {/each}
                                </ul>
                                {#if layer.featured.length < layer.names.length}
                                    <div class="more mt-4">
                                        <Button href={`/components#group-${layer.id}`} variant="text" class="-mx-2">
                                            {layer.allLabel}
                                            <ArrowRight size={14} class="arrow shrink-0 rtl:-scale-x-100" aria-hidden="true" />
                                        </Button>
                                    </div>
                                {/if}
                            </Card>
                        </li>
                    {/each}
                </ul>
            </Container>
        </section>

        <!-- What the current release line added, and how to get there -->
        <section class="border-t border-border" aria-labelledby="new-title">
            <Container class="grid items-center gap-10 {band} lg:grid-cols-12 {gutter}">
                <div class="lg:col-span-6">
                    {@render intro(
                        "new-title",
                        `New in ${NEW_RELEASE}: command palette, QR code and more.`,
                        "Coming from version 9? The codemod renames most removed props and lists lines to check.",
                    )}
                </div>
                <div class="flex flex-col gap-4 lg:col-span-6" data-zabi-reveal="rise" style="--zabi-reveal-index: 1">
                    <ul class="m-0 flex list-none flex-wrap gap-2 p-0" aria-label="New components">
                        {#each newComponents as entry (entry.name)}
                            <li class="max-w-full">
                                <Button href={`/components/${entry.name}`} variant="outline" size="sm">{entry.name}</Button>
                            </li>
                        {/each}
                    </ul>
                    <CodeBlock compact language="bash" code={CODEMOD_COMMAND} copyLabel="Copy codemod command" />
                    <div class="flex flex-wrap gap-x-6">
                        {@render out(MIGRATING_URL, "Migration guide")}
                        {@render out(CHANGELOG_URL, "Changelog")}
                    </div>
                </div>
            </Container>
        </section>

        <!-- What it does not do -->
        <section class="border-t border-border" aria-labelledby="limits-title">
            <Container class="{band} {gutter}">
                <Heading level={2} variant="display" fluid id="limits-title" data-zabi-reveal="rise">
                    What it does not do.
                </Heading>
                <dl class="m-0 mt-8 grid gap-x-8 gap-y-5 sm:grid-cols-2 lg:mt-10 lg:grid-cols-4" data-zabi-reveal="rise">
                    {#each limits as item (item.title)}
                        <div>
                            <dt class="font-semibold text-headline">{item.title}</dt>
                            <dd class="m-0 mt-1 text-description">{item.body}</dd>
                        </div>
                    {/each}
                </dl>
                <div class="mt-6 flex flex-wrap gap-x-6" data-zabi-reveal="rise">
                    {@render go(A11Y_RESULTS_PATH, "Accessibility test results")}
                    {@render out(repoFile("docs/GAPS.md"), "Reported gaps")}
                </div>
            </Container>
        </section>

        <!-- Start -->
        <section class="border-t border-border" aria-labelledby="start-title">
            <Container class="grid gap-12 {band} lg:grid-cols-12 {gutter}">
                <div class="lg:col-span-4">
                    {@render intro(
                        "start-title",
                        "Start in three steps.",
                        "With Tailwind CSS 4. The setup guide also covers plain CSS.",
                    )}
                    <div class="mt-4">
                        {@render go("/docs", "Read the setup guide")}
                    </div>
                    <Text tone="description" class="mt-4 max-w-lg">
                        Using a coding agent? The docs for your version are in the package, under dist/docs, and the
                        site has
                        <Button href={LLMS_TXT_PATH} variant="link" size="lg">llms.txt</Button>.
                    </Text>
                </div>
                <div class="relative lg:col-span-8">
                    <!-- A rail through the step numbers, drawn downwards as the
                    steps scroll past. From `sm`, where the numbers form a column. -->
                    <span class="rail m-draw-y" aria-hidden="true"></span>
                    <ol class="relative m-0 list-none space-y-8 p-0">
                        {#each quickStart as step, index (step.title)}
                            <li class="relative grid gap-4 sm:grid-cols-[3rem_1fr]" data-zabi-reveal="rise">
                                <Badge variant="brand" emphasis="solid" class="step size-12 justify-center rounded-pill text-lg" aria-hidden="true">
                                    {index + 1}
                                </Badge>
                                <div class="min-w-0">
                                    <Heading level={3} size={4} class="pt-2">{step.title}</Heading>
                                    <CodeBlock
                                        class="mt-3"
                                        compact={!step.code.includes("\n")}
                                        language={step.language}
                                        code={step.code}
                                        copyLabel={step.copyLabel}
                                    />
                                </div>
                            </li>
                        {/each}
                    </ol>
                </div>
            </Container>
        </section>

        <!-- Closing: the action again, and what follows it. -->
        <section class="border-t border-border" aria-labelledby="cta-title">
            <Container class="py-16 lg:py-24 {gutter}">
                <Card tone="brand" size="lg" reveal="scale" class="cta relative overflow-clip rounded-[calc(var(--radius-container)*2.5)] sm:p-12 lg:py-16">
                    <div class="cta-pattern m-drift m-decor" style="--depth: 40" aria-hidden="true"></div>
                    <div class="relative grid items-end gap-10 lg:grid-cols-12">
                        <div class="lg:col-span-7">
                            <Heading level={2} variant="display" fluid id="cta-title">Find the component you need.</Heading>
                            <Text size="lg" class="mt-5 max-w-lg">
                                Each has live examples to copy.
                            </Text>
                        </div>
                        <div class="flex flex-col items-start gap-4 lg:col-span-5 lg:items-end">
                            <Button href="/components" size="lg" class="max-sm:w-full">Browse components</Button>
                        </div>
                    </div>
                </Card>
            </Container>
        </section>
    </main>

    <SiteFooter />
</div>

<style>
    .landing :global(.display) {
        /* The site sets this token to its display face in +layout.svelte; a
           brand that sets it (a look does) changes these headings too. */
        font-family: var(--font-family-heading);
        letter-spacing: -0.02em;
        text-wrap: balance;
    }

    /* Grid children may shrink below their content (long code, flex rows) instead of widening the page. */
    .landing :global(.grid > *) {
        min-width: 0;
    }

    /* "All molecules": the arrow leans towards where the link goes. */
    @media (prefers-reduced-motion: no-preference) {
        .more :global(.arrow) {
            transition: translate 180ms ease-out;
        }

        .more:hover :global(.arrow) {
            translate: 3px 0;
        }

        :global([dir="rtl"]) .more:hover :global(.arrow) {
            translate: -3px 0;
        }
    }

    /* Hero stage. Each plane fills the stage and carries one layer; the
       plane scrolls at its own speed, the layer inside it has the entrance. */
    .stage-plane {
        position: absolute;
        inset: 0;
    }

    /* The furthest plane: the primary colour as light behind the stage. */
    .stage-glow {
        position: absolute;
        inset: -18% -12%;
        background: radial-gradient(
            closest-side,
            color-mix(in srgb, var(--color-brand-solid) 22%, transparent),
            transparent
        );
    }

    /* A dotted drafting surface behind the live specimen.
    Light takes the primary tint as it is. Mixed with the page, as dark does,
    it came out at 1.01:1 against the page and the stage disappeared. */
    .stage-grid {
        position: absolute;
        inset: 0;
        border-radius: calc(var(--radius-container) * 2.5);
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
            border-start-end-radius: 0;
            border-end-end-radius: 0;
        }
    }

    /* Dots on the right half of the panel, clear of the text, drifting as
       the panel crosses the screen. Taller than the panel so the drift never
       shows an edge. */
    .cta-pattern {
        display: none;
        position: absolute;
        inset: -3rem 0 -3rem 45%;
        background-image: radial-gradient(
            color-mix(in srgb, var(--color-brand-solid-text) 28%, transparent) 1.5px,
            transparent 1.5px
        );
        background-size: 1.5rem 1.5rem;
        mask-image: linear-gradient(to right, transparent, black 60%);
    }

    /* From `sm` only: on a phone the text runs the full width of the panel. */
    @media (min-width: 640px) {
        .cta-pattern {
            display: block;
        }
    }

    /* The rail runs through the middle of the 3rem step numbers. */
    .rail {
        display: none;
    }

    @media (min-width: 640px) {
        .rail {
            display: block;
            position: absolute;
            top: 1.5rem;
            bottom: 1.5rem;
            left: calc(1.5rem - 1px);
            border-left: 2px solid var(--color-border-medium);
        }
    }

    @media (prefers-reduced-motion: reduce) {
        .landing :global(*) {
            transition-duration: 0.01ms !important;
            animation-duration: 0.01ms !important;
        }
    }
</style>
