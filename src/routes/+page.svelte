<script lang="ts">
    import CopyCommand from "$lib/marketing/CopyCommand.svelte";
    import ComponentRiver from "$lib/marketing/home/ComponentRiver.svelte";
    import HeroSatellites from "$lib/marketing/home/HeroSatellites.svelte";
    import NewBento from "$lib/marketing/home/NewBento.svelte";
    import PhoneDemo from "$lib/marketing/home/PhoneDemo.svelte";
    import StringsDemo from "$lib/marketing/home/StringsDemo.svelte";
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
    import FeatureCard from "../components/atoms/FeatureCard.svelte";
    import Heading from "../components/atoms/Heading.svelte";
    import Text from "../components/atoms/Text.svelte";
    import {
        CHANGELOG_URL,
        DEPENDENCIES_COMMAND,
        INSTALL_COMMAND,
        NEW_RELEASE,
        TAGLINE,
        THEME_COMMAND,
        THEME_WARNING,
        VERSION,
        guarantees,
        layers,
        limits,
        newAdditions,
        phoneBehaviours,
        quickStart,
        repoFile,
        repoFolder,
        stringsSnippet,
    } from "$lib/marketing/content";
    import { pointerDepth } from "$lib/marketing/motion";
    import {
        A11Y_RESULTS_LIVE,
        A11Y_RESULTS_PATH,
        AGENT_DOCS_COMMAND,
        CODEMOD_COMMAND,
        LLMS_TXT_PATH,
        MIGRATING_URL,
        VERSIONING_POLICY_URL,
    } from "$lib/marketing/v10-links";

    /** One gutter for every band of the page; Container gives the first two steps. */
    const gutter = "lg:px-8";
    const band = "py-16 lg:py-24";
</script>

<Seo
    library
    title="Zabi Components: Svelte components built for phone screens"
    description="Svelte components for SvelteKit apps used on phones: 44px touch targets, replaceable built-in words and a theme generator that checks contrast."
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
                        Svelte components built for phone screens,
                        <span class="text-link">with checks you can run.</span>
                    </Heading>
                    <Text
                        tone="description"
                        class="mt-4 max-w-lg sm:mt-8 sm:text-lg sm:leading-8"
                        data-zabi-entrance="rise"
                        style="--zabi-reveal-index: 1"
                    >
                        One npm package. Touch targets are at least 44px on
                        touch screens, with the few exceptions listed in a test, the built-in words can
                        be replaced from one place, and the theme generator can fail your build when a
                        text and background pair is below WCAG AA.
                    </Text>

                    <div
                        class="mt-6 flex flex-col items-start gap-4 sm:mt-10"
                        data-zabi-entrance="rise"
                        style="--zabi-reveal-index: 2"
                    >
                        <Button href="/components" size="lg" class="max-sm:w-full">Browse components</Button>
                        <CopyCommand command={INSTALL_COMMAND} />
                    </div>

                    <ul
                        class="mt-8 flex list-none flex-wrap gap-2 p-0"
                        aria-label="Package facts"
                        data-zabi-entrance="rise"
                        style="--zabi-reveal-index: 3"
                    >
                        <li><Badge variant="neutral">v{VERSION}</Badge></li>
                        <li><Badge variant="neutral">MIT license</Badge></li>
                        <li><Badge variant="neutral">3 runtime dependencies</Badge></li>
                        <li><Badge variant="neutral">Svelte 5.43.8 or newer</Badge></li>
                        <li><Badge variant="neutral">SvelteKit 2 and 3</Badge></li>
                        <li><Badge variant="neutral">Tailwind CSS 4 or the built CSS file</Badge></li>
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

        <!-- On a phone -->
        <section aria-labelledby="phone-title">
            <Container class="{band} {gutter}">
                {@render intro(
                    "phone-title",
                    "Phone details are handled in the components.",
                    "Each behavior listed below is measured by a browser test in the repository's playwright folder. Try the demo: the button opens a sheet, and on a phone the list does too.",
                )}
                <div class="mt-10 grid items-start gap-10 lg:mt-14 lg:grid-cols-12">
                    <div class="lg:col-span-5" data-zabi-reveal="scale">
                        <PhoneDemo />
                    </div>
                    <div class="lg:col-span-7">
                        <ul class="m-0 grid list-none gap-4 p-0 sm:grid-cols-2">
                            {#each phoneBehaviours as item, index (item.title)}
                                <li data-zabi-reveal="rise" style="--zabi-reveal-index: {index % 2}">
                                    <FeatureCard title={item.title} description={item.body} class="h-full" />
                                </li>
                            {/each}
                        </ul>
                        <Text tone="description" class="mt-6 max-w-lg">
                            Safe areas apply once your page asks for them with
                            <code>viewport-fit=cover</code>. The few controls whose touch target stays
                            under 44px are listed in the test, each with its reason:
                            {@render outInline(repoFile("playwright/touch-targets.spec.ts"), "the touch target test")}.
                            The other tests are in
                            {@render outInline(repoFolder("playwright"), "the playwright folder")}.
                        </Text>
                        <ul class="m-0 mt-2 flex list-none flex-wrap gap-x-6 p-0" aria-label="Components in the demo">
                            <li>{@render go("/components/AppShell", "AppShell")}</li>
                            <li>{@render go("/components/BottomSheet", "BottomSheet")}</li>
                            <li>{@render go("/components/Select", "Select")}</li>
                        </ul>
                    </div>
                </div>
            </Container>
        </section>

        <!-- Your brand, checked -->
        <section class="border-t border-border" aria-labelledby="theming-title">
            <Container class="grid items-center gap-12 {band} lg:grid-cols-12 {gutter}">
                <div class="lg:col-span-6">
                    {@render intro(
                        "theming-title",
                        "A brand color that fails contrast can stop the build.",
                        "The theme generator makes a light and a dark theme from your brand color and checks each text and background pair the components use against WCAG AA in both. With --strict it exits with an error when a pair is below AA.",
                    )}
                    <div class="mt-8 space-y-4" data-zabi-reveal="rise">
                        <CodeBlock compact language="bash" code={THEME_COMMAND} copyLabel="Copy theme command" />
                        <Text size="sm" tone="description">What it prints for a pair below AA:</Text>
                        <CodeBlock compact language="text" code={THEME_WARNING} showCopyButton={false} />
                        <Text tone="description">
                            The library's own colors go through the same check every time it is built.
                        </Text>
                        {@render go("/theming#generator", "How the generator works")}
                    </div>
                </div>
                <div class="lg:col-span-6" data-zabi-reveal="scale" style="--zabi-reveal-index: 1">
                    <RebrandDemo />
                </div>
            </Container>
        </section>

        <!-- Your language -->
        <section class="border-t border-border" aria-labelledby="strings-title">
            <Container class="{band} {gutter}">
                {@render intro(
                    "strings-title",
                    "Replace the built-in words from one place.",
                    "Nearly all the words a component says by itself, shown or only read out, come from one typed provider around your app. The names of regions, such as a sidebar's, are set on the component. The provider is rendered on the server, so the first response is already in your language.",
                )}
                <div class="mt-10 grid items-start gap-8 lg:mt-14 lg:grid-cols-2">
                    <div data-zabi-reveal="scale">
                        <StringsDemo />
                    </div>
                    <div class="space-y-4" data-zabi-reveal="rise" style="--zabi-reveal-index: 1">
                        <CodeBlock language="svelte" code={stringsSnippet} copyLabel="Copy provider code" />
                        <Text tone="description">
                            The defaults are English and no translations ship with the library. The Swedish
                            here was written for this demo. A test renders each component that reads the
                            provider with every word replaced, and fails if an English default is still said:
                            {@render outInline(repoFile("tests/strings-guard.test.ts"), "the strings test")}.
                        </Text>
                    </div>
                </div>
            </Container>
        </section>

        <!-- Updating -->
        <section class="border-t border-border" aria-labelledby="updating-title">
            <Container class="{band} {gutter}">
                {@render intro(
                    "updating-title",
                    "Update one package, not copied files.",
                    "The components come from npm. Taking a new version is a version bump, and what changed is listed name by name.",
                )}
                <div class="mt-10 grid gap-4 lg:mt-14 lg:grid-cols-3">
                    <Card size="lg" reveal="rise" revealIndex={0} class="min-w-0 space-y-4">
                        <Heading level={3} size={4}>Version 10 has a codemod</Heading>
                        <Text tone="description">
                            It renames the removed props wherever it can follow a component to its import,
                            and lists the lines it leaves to you, such as Modal's onclick.
                        </Text>
                        <CodeBlock compact language="bash" code={CODEMOD_COMMAND} copyLabel="Copy codemod command" />
                        {@render out(MIGRATING_URL, "Migration guide for version 10")}
                    </Card>
                    <Card size="lg" reveal="rise" revealIndex={1} class="min-w-0 space-y-4">
                        <Heading level={3} size={4}>Three runtime dependencies</Heading>
                        <Text tone="description">
                            Icons, color math and class merging. Ask the registry yourself:
                        </Text>
                        <CodeBlock compact language="bash" code={DEPENDENCIES_COMMAND} copyLabel="Copy dependencies command" />
                        <Text tone="description">
                            The package declares SvelteKit 2 and 3 as peers. The browser tests run on
                            SvelteKit 3; on SvelteKit 2 the packed package is built, rendered and hydrated
                            in a test app before a release.
                        </Text>
                    </Card>
                    <Card size="lg" reveal="rise" revealIndex={2} class="min-w-0 space-y-4">
                        <Heading level={3} size={4}>Release rules are written down</Heading>
                        <Text tone="description">
                            Published token names are only added: a test keeps the list and fails when one
                            goes missing.
                        </Text>
                        <ul class="m-0 list-none p-0">
                            <li>{@render out(VERSIONING_POLICY_URL, "Versioning policy")}</li>
                            <li>{@render out(CHANGELOG_URL, "Changelog")}</li>
                            <li>{@render go("/theming#stability", "The rule for token names")}</li>
                        </ul>
                    </Card>
                </div>
            </Container>
        </section>

        <!-- What each component does for you -->
        <section class="border-t border-border" aria-labelledby="guarantees-title">
            <Container class="{band} {gutter}">
                <Heading level={2} variant="display" fluid id="guarantees-title" class="max-w-4xl" data-zabi-reveal="rise">
                    The details you would otherwise write yourself.
                </Heading>
                <ul class="m-0 mt-10 grid list-none gap-4 p-0 sm:grid-cols-2 lg:mt-14 lg:grid-cols-3">
                    {#each guarantees as item, index (item.title)}
                        <li data-zabi-reveal="rise" style="--zabi-reveal-index: {index % 3}">
                            <FeatureCard title={item.title} description={item.body} class="h-full" />
                        </li>
                    {/each}
                </ul>
                <Text tone="description" class="mt-8 max-w-lg" data-zabi-reveal="rise">
                    {#if A11Y_RESULTS_LIVE}
                        The automated and keyboard results are one page with a row for each component:
                        what axe found on its examples in light and dark, and whether a test presses keys
                        on it. A rule that fails or is left out is listed, and a component with no keyboard
                        test says "No test". Nobody has gone through the components with a screen reader
                        or on a physical phone, and every row says so.
                    {:else}
                        The checks behind these are automated. Nobody has gone through the components
                        with a screen reader or on a physical phone.
                    {/if}
                </Text>
                {#if A11Y_RESULTS_LIVE}
                    <div class="mt-2" data-zabi-reveal="rise">
                        {@render go(A11Y_RESULTS_PATH, "Results for each component")}
                    </div>
                {/if}
            </Container>
        </section>

        <!-- For coding agents -->
        <section class="border-t border-border" aria-labelledby="agents-title">
            <Container class="grid items-center gap-10 {band} lg:grid-cols-12 {gutter}">
                <div class="lg:col-span-6">
                    {@render intro(
                        "agents-title",
                        "Docs for coding agents ship in the package.",
                        "An agent working in your project reads the docs for the version you have installed, from your own node_modules, not a page about a newer release.",
                    )}
                </div>
                <div class="space-y-4 lg:col-span-6" data-zabi-reveal="rise" style="--zabi-reveal-index: 1">
                    <CodeBlock compact language="bash" code={AGENT_DOCS_COMMAND} copyLabel="Copy docs command" />
                    <Text tone="description">
                        The site has an index for agents too:
                        <Button href={LLMS_TXT_PATH} variant="link" size="lg">llms.txt</Button>.
                    </Text>
                </div>
            </Container>
        </section>

        <!-- What is in it -->
        <section class="border-t border-border" aria-labelledby="layers-title">
            <Container class="grid gap-12 {band} lg:grid-cols-12 {gutter}">
                <div class="lg:col-span-4">
                    <div class="lg:sticky lg:top-28">
                        {@render intro(
                            "layers-title",
                            "Small parts that add up to whole screens.",
                            "Three layers, so you can start as small as you like. Take a single button, or drop in a complete sidebar already built from those same buttons.",
                        )}
                        <div class="mt-4">
                            {@render go("/components", "Browse components")}
                        </div>
                    </div>
                </div>

                <ol class="m-0 list-none space-y-4 p-0 lg:col-span-8">
                    {#each layers as layer, index (layer.id)}
                        <li class="layer" style="--depth: {index}">
                            <Card size="lg" reveal="rise">
                                <Heading level={3} variant="display" size={3}>{layer.title}</Heading>
                                <Text tone="description" class="mt-3 max-w-lg">{layer.summary}</Text>
                                <!-- The best-known of the layer; the catalog index lists every one. -->
                                <ul class="m-0 mt-6 flex list-none flex-wrap gap-2 p-0">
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
                                            <ArrowRight size={14} class="arrow shrink-0" aria-hidden="true" />
                                        </Button>
                                    </div>
                                {/if}
                            </Card>
                        </li>
                    {/each}
                </ol>
            </Container>
        </section>

        <!-- What the current release line added. Left out when the catalog holds none of it. -->
        {#if newAdditions.length > 0}
            <section class="border-t border-border" aria-labelledby="new-title">
                <Container class="{band} {gutter}">
                    <div data-zabi-reveal="rise">
                        <div class="flex flex-wrap items-baseline justify-between gap-x-8 gap-y-3">
                            <Heading level={2} variant="display" fluid id="new-title">Added in {NEW_RELEASE}</Heading>
                            {@render out(CHANGELOG_URL, "Changelog")}
                        </div>
                        <Text size="lg" tone="description" class="mt-4 max-w-lg">
                            MonthField, CheckboxGroup, CommandPalette, ConnectionStatus, CopyButton and QrCode are new
                            components. Stepper, Modal, the charts and the form fields took new props. Try some of them here; each one
                            has a page with examples, the import line and its props.
                        </Text>
                    </div>
                    <div class="mt-8 sm:mt-10">
                        <NewBento additions={newAdditions} />
                    </div>
                </Container>
            </section>
        {/if}

        <!-- What it does not do -->
        <section class="border-t border-border" aria-labelledby="limits-title">
            <Container class="{band} {gutter}">
                {@render intro(
                    "limits-title",
                    "What it does not do.",
                    "Better to read it here than to find out after installing.",
                )}
                <ul class="m-0 mt-10 grid list-none gap-4 p-0 sm:grid-cols-2 lg:mt-14 lg:grid-cols-4">
                    {#each limits as item, index (item.title)}
                        <li data-zabi-reveal="rise" style="--zabi-reveal-index: {index % 4}">
                            <FeatureCard title={item.title} description={item.body} class="h-full" />
                        </li>
                    {/each}
                </ul>
                <div class="mt-6" data-zabi-reveal="rise">
                    {@render out(repoFile("docs/GAPS.md"), "Gaps that apps have reported")}
                </div>
            </Container>
        </section>

        <!-- Start -->
        <section class="border-t border-border" aria-labelledby="start-title">
            <Container class="grid gap-12 {band} lg:grid-cols-12 {gutter}">
                <div class="lg:col-span-4">
                    {@render intro(
                        "start-title",
                        "Running in three steps.",
                        "Import the theme CSS once in your global stylesheet. That is what gives the token classes their values. The setup guide goes on to theming and dark mode.",
                    )}
                    <div class="mt-4">
                        {@render go("/docs", "Read the setup guide")}
                    </div>
                </div>
                <div class="relative lg:col-span-8">
                    <!-- A rail through the step numbers, drawn downwards as the
                    steps scroll past. From `sm`, where the numbers form a column. -->
                    <span class="rail m-draw-y" aria-hidden="true"></span>
                    <ol class="relative m-0 list-none space-y-8 p-0">
                        {#each quickStart as step, index (step.title)}
                            <li class="relative grid gap-4 sm:grid-cols-[3rem_1fr]" data-zabi-reveal="rise">
                                <Badge variant="brand" emphasis="solid" class="step size-12 justify-center rounded-full text-lg" aria-hidden="true">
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
                <Card tone="brand" size="lg" reveal="scale" class="cta relative overflow-clip rounded-[2rem] sm:p-12 lg:py-16">
                    <div class="cta-pattern m-drift m-decor" style="--depth: 40" aria-hidden="true"></div>
                    <div class="relative grid items-end gap-10 lg:grid-cols-12">
                        <div class="lg:col-span-7">
                            <Heading level={2} variant="display" fluid id="cta-title">Start with one component.</Heading>
                            <Text size="lg" class="mt-5 max-w-lg">
                                Every component page lists its props and variants, with examples you can
                                copy into your app. MIT licensed.
                            </Text>
                        </div>
                        <div class="flex flex-col items-start gap-4 lg:col-span-5 lg:items-end">
                            <Button href="/components" size="lg" class="max-sm:w-full">Browse components</Button>
                            <CopyCommand command={INSTALL_COMMAND} />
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
           brand that sets it (Amber does) changes these headings too. */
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
            color-mix(in srgb, var(--color-action-primary) 22%, transparent),
            transparent
        );
    }

    /* A dotted drafting surface behind the live specimen.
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

    /* Dots on the right half of the panel, clear of the text, drifting as
       the panel crosses the screen. Taller than the panel so the drift never
       shows an edge. */
    .cta-pattern {
        display: none;
        position: absolute;
        inset: -3rem 0 -3rem 45%;
        background-image: radial-gradient(
            color-mix(in srgb, var(--color-action-primary-text) 28%, transparent) 1.5px,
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
