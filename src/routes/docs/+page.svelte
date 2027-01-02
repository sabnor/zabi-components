<script lang="ts">
    import CodeBlock from "../../components/atoms/CodeBlock.svelte";
    import Seo from "$lib/marketing/Seo.svelte";
    import OnThisPage from "$lib/marketing/OnThisPage.svelte";
    import SiteFooter from "$lib/marketing/SiteFooter.svelte";
    import ExternalLink from "@lucide/svelte/icons/external-link";
    import { asset } from "$app/paths";
    import {
        CHANGELOG_URL,
        GITHUB_URL,
        INSTALL_COMMAND,
        ISSUES_URL,
        MIGRATING_URL,
        STORYBOOK_URL,
        componentCount,
        quickStart,
    } from "$lib/marketing/content";
    import { CODEMOD_COMMAND } from "$lib/marketing/v10-links";

    const [, themeStep, usageStep] = quickStart;

    const sections = [
        { id: "requirements", label: "Requirements" },
        { id: "install", label: "1. Install" },
        { id: "theme", label: "2. Import the theme" },
        { id: "use", label: "3. Use a component" },
        { id: "dark-mode", label: "Dark mode" },
        { id: "theming", label: "Theming" },
        { id: "imports", label: "Import paths" },
        { id: "next", label: "Next steps" },
    ];

    const iconsCode = `npm install @lucide/svelte@">=0.544.0 <1.0.0"`;

    const noTailwindCode = `@import "zabi-components/css";`;

    const viewportCode = `<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover" />`;
    const darkModeCode = `<html lang="en" class="dark">`;

    const darkToggleCode = `document.documentElement.classList.toggle("dark");`;

    const generateCode = `npx zabi-theme --brand "#C17B00" --out src/lib/brand.generated.css`;

    const themingCode = `@import "tailwindcss";
@import "zabi-components/theme-only";
@import "zabi-components/theme-dark-only";

/* Your brand, after the theme imports. One file covers light and dark. */
@import "./lib/brand.generated.css";`;

    const scopedCode = `.checkout {
  --color-action-primary: #b45309;
  --color-action-primary-hover: #92400e;
  --color-action-primary-active: #78350f;
  --color-action-primary-text: #ffffff;
}`;

    const importsCode = `// Everything from the package root. Start here.
import { Button, Modal } from "zabi-components";

// One layer at a time.
import { Button } from "zabi-components/atoms";
import { Modal } from "zabi-components/molecules";
import { TopNavbar } from "zabi-components/organisms";

// Prop types for your own code.
import type { ButtonVariant } from "zabi-components/types";

// The map. It needs maplibre-gl in your app.
import { MapView } from "zabi-components/map";`;

    // A token name is one word, so it moves to the next line whole instead of
    // breaking at a hyphen.
    const inlineCode =
        "whitespace-nowrap max-sm:inline-block max-sm:max-w-full max-sm:whitespace-normal max-sm:wrap-anywhere rounded bg-card px-2 py-0.5 text-[0.9em] text-headline";
    const textLink =
        "focus-ring rounded-sm font-semibold text-link underline underline-offset-4 hover:text-link-hover";
</script>

<Seo
    title="Get started with Zabi Components: install, theme and use"
    description="Install Zabi Components, import the theme and render your first Svelte 5 component. Covers dark mode, brand theming and import paths for every component."
/>

<svelte:head>
    <!-- Headings use this face from the first screen, so it is fetched with
    the document instead of after the first layout. -->
    <link
        rel="preload"
        href={asset("fonts/familjen-grotesk-latin.woff2")}
        as="font"
        type="font/woff2"
        crossorigin="anonymous"
    />
</svelte:head>

<div class="guide bg-background text-body">
    <main class="mx-auto max-w-7xl px-4 pb-20 pt-14 sm:px-6 sm:pt-20 lg:px-8 lg:pb-28">
        <header class="max-w-3xl">
            <h1 class="display wrap-break-word text-5xl font-bold leading-none text-headline sm:text-6xl" data-zabi-entrance="rise">
                Get started
            </h1>
            <p class="mt-6 text-lg leading-8 text-description sm:text-xl sm:leading-9" data-zabi-entrance="rise" style="--zabi-reveal-index: 1">
                Three steps from an empty project to a themed component: install the
                package, import the theme, render a button.
            </p>
        </header>

        <div class="mt-14 grid gap-12 lg:grid-cols-12">
            <OnThisPage class="lg:col-span-3" {sections} />

            <div class="space-y-16 lg:col-span-9 xl:col-span-8">
                <!-- Sections fade in as they are scrolled to. Opacity only:
                OnThisPage measures where each section is, and a section
                that also moved would be measured mid-move. -->
                <section data-zabi-reveal="fade" id="requirements" aria-labelledby="requirements-title">
                    <h2 id="requirements-title" class="display text-3xl font-bold text-headline">
                        Requirements
                    </h2>
                    <dl class="mt-6 grid gap-4 sm:grid-cols-3">
                        <div class="rounded-container border border-border bg-card shadow-sm p-5">
                            <dt class="text-sm font-semibold text-headline">Svelte</dt>
                            <dd class="mt-1 text-base leading-7 text-description">
                                5.43.8 or newer. Components use runes.
                            </dd>
                        </div>
                        <div class="rounded-container border border-border bg-card shadow-sm p-5">
                            <dt class="text-sm font-semibold text-headline">Tailwind CSS</dt>
                            <dd class="mt-1 text-base leading-7 text-description">
                                v4 is recommended. There is a
                                <a href="#theme" class={textLink}>stylesheet without it</a>.
                            </dd>
                        </div>
                        <div class="rounded-container border border-border bg-card shadow-sm p-5">
                            <dt class="text-sm font-semibold text-headline">SvelteKit</dt>
                            <dd class="mt-1 text-base leading-7 text-description">
                                Optional. Version 2 or 3 if you use it; components render on the server.
                            </dd>
                        </div>
                    </dl>
                </section>

                <section data-zabi-reveal="fade" id="install" aria-labelledby="install-title">
                    <h2 id="install-title" class="display text-3xl font-bold text-headline">
                        1. Install the package
                    </h2>
                    <p class="mt-4 max-w-3xl text-lg leading-8 text-description">
                        One package. Svelte is the only peer dependency you have to install.
                    </p>
                    <CodeBlock class="mt-6" code={INSTALL_COMMAND} language="bash" />

                    <h3 class="display mt-10 text-xl font-bold text-headline">Icons</h3>
                    <p class="mt-3 max-w-3xl text-base leading-7 text-description">
                        The library depends on
                        <code class={inlineCode}>@lucide/svelte</code> for its own icons. For
                        the icons in your app, install it at a version inside the range the
                        library depends on, so both use one copy. Import each icon from its
                        own file, such as
                        <code class={inlineCode}>@lucide/svelte/icons/house</code>. The
                        package's barrel makes a bundler compile every icon.
                    </p>
                    <CodeBlock class="mt-4" code={iconsCode} language="bash" />
                </section>

                <section data-zabi-reveal="fade" id="theme" aria-labelledby="theme-title">
                    <h2 id="theme-title" class="display text-3xl font-bold text-headline">
                        2. Import the theme
                    </h2>
                    <p class="mt-4 max-w-3xl text-lg leading-8 text-description">
                        Add the theme to your global stylesheet, for example
                        <code class={inlineCode}>src/app.css</code> in SvelteKit. The theme
                        gives token classes like
                        <code class={inlineCode}>bg-action-primary</code> their values.
                    </p>
                    <CodeBlock class="mt-6" code={themeStep.code} language="css" />
                    <p
                        class="mt-6 max-w-3xl rounded-container border border-border bg-card shadow-sm p-5 text-base leading-7 text-body"
                    >
                        <strong class="font-semibold text-headline">Components look unstyled?</strong>
                        The theme import is missing, or the package is 8.0.0 or older.
                        Without the theme, the token classes have no values.
                    </p>

                    <h3 class="display mt-10 text-xl font-bold text-headline">Without Tailwind</h3>
                    <p class="mt-3 max-w-3xl text-base leading-7 text-description">
                        Import the compiled stylesheet instead. It includes the utility classes
                        the components use, in light and dark.
                    </p>
                    <CodeBlock class="mt-4" code={noTailwindCode} language="css" />
                </section>

                <section data-zabi-reveal="fade" id="use" aria-labelledby="use-title">
                    <h2 id="use-title" class="display text-3xl font-bold text-headline">
                        3. Use a component
                    </h2>
                    <p class="mt-4 max-w-3xl text-lg leading-8 text-description">
                        Import from the package root. Event handlers are plain props such as
                        <code class={inlineCode}>onclick</code>, not
                        <code class={inlineCode}>on:click</code>.
                    </p>
                    <CodeBlock class="mt-6" code={usageStep.code} language="svelte" />
                    <p class="mt-6 max-w-3xl text-base leading-7 text-description">
                        That is the whole setup.
                        <a href="/components" class={textLink}>Browse all {componentCount} components</a>
                        for props, variants and examples you can copy.
                    </p>
                    <p class="mt-6 max-w-3xl text-base leading-7 text-description">
                        For phones with a notch or a home indicator, put
                        <code class={inlineCode}>viewport-fit=cover</code> in the viewport meta tag in
                        <code class={inlineCode}>src/app.html</code>. Until then the browser gives the
                        bars and sheets no safe areas to keep clear of.
                    </p>
                    <CodeBlock class="mt-4" code={viewportCode} language="html" />
                </section>

                <section data-zabi-reveal="fade" id="dark-mode" aria-labelledby="dark-mode-title">
                    <h2 id="dark-mode-title" class="display text-3xl font-bold text-headline">
                        Dark mode
                    </h2>
                    <p class="mt-4 max-w-3xl text-lg leading-8 text-description">
                        Every color token has a dark value. Put the
                        <code class={inlineCode}>dark</code> class on the
                        <code class={inlineCode}>html</code> element and every component follows.
                    </p>
                    <CodeBlock class="mt-6" code={darkModeCode} language="html" />
                    <p class="mt-6 max-w-3xl text-base leading-7 text-description">
                        To let people switch, toggle the class. The switch in the top bar of this
                        site does exactly this.
                    </p>
                    <CodeBlock class="mt-4" code={darkToggleCode} language="javascript" />
                    <p class="mt-6 max-w-3xl text-base leading-7 text-description">
                        To follow the system setting without a script, set
                        <code class={inlineCode}>data-theme="auto"</code> on the
                        <code class={inlineCode}>html</code> element instead. See
                        <a href="/theming#modes" class={textLink}>light, dark and auto</a>.
                    </p>
                </section>

                <section data-zabi-reveal="fade" id="theming" aria-labelledby="theming-title">
                    <h2 id="theming-title" class="display text-3xl font-bold text-headline">
                        Theming
                    </h2>
                    <p class="mt-4 max-w-3xl text-lg leading-8 text-description">
                        Components read semantic tokens and never hardcode a color. To rebrand,
                        generate one file from your brand color and import it after the theme.
                        Try it with the brand menu in the top bar.
                    </p>
                    <CodeBlock class="mt-6" code={generateCode} language="bash" />
                    <CodeBlock class="mt-4" code={themingCode} language="css" />
                    <p class="mt-6 max-w-3xl text-base leading-7 text-description">
                        The <a href="/theming" class={textLink}>theming guide</a> lists the tokens
                        an app may set, explains light, dark and auto, and has a brand switcher
                        to try on real components.
                    </p>

                    <h3 class="display mt-10 text-xl font-bold text-headline">
                        Theme one section
                    </h3>
                    <p class="mt-3 max-w-3xl text-base leading-7 text-description">
                        Tokens are CSS custom properties, so they cascade. Set them on any element
                        to theme only what is inside it.
                    </p>
                    <CodeBlock class="mt-4" code={scopedCode} language="css" />
                    <p class="mt-6 max-w-3xl text-base leading-7 text-description">
                        The
                        <a
                            href={`${GITHUB_URL}/blob/main/THEMING.md`}
                            class={textLink}
                            target="_blank"
                            rel="noopener noreferrer"
                            >theming reference on GitHub<ExternalLink
                                size={14}
                                class="ml-1 inline-block shrink-0 align-[-0.1em] opacity-70"
                                aria-hidden="true"
                            /><span class="sr-only">(opens in a new tab)</span></a
                        >
                        has the full reference: every role, surfaces, radius, shadows and type.
                    </p>
                    <p
                        class="mt-6 max-w-3xl rounded-container border border-border bg-card shadow-sm p-5 text-base leading-7 text-body"
                    >
                        <strong class="font-semibold text-headline">Check the colors you change.</strong>
                        The generator checks the contrast of the brand it writes. Tokens you set
                        by hand are not checked, so test the pairs you change, such as the button
                        label against its fill.
                    </p>
                </section>

                <section data-zabi-reveal="fade" id="imports" aria-labelledby="imports-title">
                    <h2 id="imports-title" class="display text-3xl font-bold text-headline">
                        Import paths
                    </h2>
                    <p class="mt-4 max-w-3xl text-lg leading-8 text-description">
                        The package root works for most apps. Layer paths are there if you
                        want imports to mirror the structure of the library.
                    </p>
                    <CodeBlock class="mt-6" code={importsCode} language="typescript" />
                    <p class="mt-6 max-w-3xl text-base leading-7 text-description">
                        <code class={inlineCode}>maplibre-gl</code> is an optional peer
                        dependency, version 5 or newer. Install it only if you use
                        <code class={inlineCode}>MapView</code>, which is in no other entry
                        of the package. MapLibre 6 keeps its worker in a file of its own:
                        <a class={textLink} href="/docs/map-worker.md">Setting up the map worker</a>
                        says how to hand it over with Vite.
                    </p>
                </section>

                <section data-zabi-reveal="fade" id="next" aria-labelledby="next-title">
                    <h2 id="next-title" class="display text-3xl font-bold text-headline">
                        Next steps
                    </h2>
                    <div class="mt-6 grid gap-4 sm:grid-cols-2">
                        <div class="rounded-overlay border border-border bg-card shadow-sm p-6 sm:p-8">
                            <h3 class="display text-xl font-bold text-headline">
                                Pick your first component
                            </h3>
                            <p class="mt-2 text-base leading-7 text-description">
                                Each page has a live example, the props table and code to copy.
                                Every variant and state is in
                                <a
                                    href={STORYBOOK_URL}
                                    class={textLink}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    >Storybook<ExternalLink
                                        size={14}
                                        class="ml-1 inline-block shrink-0 align-[-0.1em] opacity-70"
                                        aria-hidden="true"
                                    /><span class="sr-only">(opens in a new tab)</span></a
                                >.
                            </p>
                            <a
                                href="/components"
                                class="focus-ring mt-6 inline-flex min-h-12 max-w-full items-center justify-center rounded-control py-2 text-center bg-action-primary px-6 text-base font-semibold text-action-primary transition-colors hover:bg-action-primary-hover"
                            >
                                Browse components
                            </a>
                        </div>
                        <div class="rounded-overlay border border-border bg-card shadow-sm p-6 sm:p-8">
                            <h3 class="display text-xl font-bold text-headline">Stuck on something?</h3>
                            <p class="mt-2 text-base leading-7 text-description">
                                Open an issue on GitHub with what you tried and what you expected.
                            </p>
                            <a
                                href={ISSUES_URL}
                                class="focus-ring mt-6 inline-flex h-12 items-center justify-center gap-2 rounded-control border border-border-medium px-6 text-base font-semibold text-headline transition-colors hover:bg-surface-hover"
                                target="_blank"
                                rel="noopener noreferrer"
                            >
                                Open an issue
                                <ExternalLink size={16} class="shrink-0 opacity-70" aria-hidden="true" />
                                <span class="sr-only">(opens in a new tab)</span>
                            </a>
                        </div>
                    </div>
                    <p class="mt-6 max-w-3xl text-base leading-7 text-description">
                        What changed between versions is in the
                        <a
                            href={CHANGELOG_URL}
                            class={textLink}
                            target="_blank"
                            rel="noopener noreferrer"
                            >changelog on GitHub<ExternalLink
                                size={14}
                                class="ml-1 inline-block shrink-0 align-[-0.1em] opacity-70"
                                aria-hidden="true"
                            /><span class="sr-only">(opens in a new tab)</span></a
                        >.
                    </p>
                    <p class="mt-4 max-w-3xl text-base leading-7 text-description">
                        Coming from 9? Version 10 removes the prop names that 9.2.0 deprecated.
                        <!-- Longer than a phone is wide: this one may break, the others stay on a line. -->
                        <code class="rounded bg-card px-2 py-0.5 text-[0.9em] text-headline box-decoration-clone">{CODEMOD_COMMAND}</code> rewrites them,
                        and the
                        <a
                            href={MIGRATING_URL}
                            class={textLink}
                            target="_blank"
                            rel="noopener noreferrer"
                            >migration guide on GitHub<ExternalLink
                                size={14}
                                class="ml-1 inline-block shrink-0 align-[-0.1em] opacity-70"
                                aria-hidden="true"
                            /><span class="sr-only">(opens in a new tab)</span></a
                        >
                        has the steps.
                    </p>
                    <p class="mt-4 max-w-3xl text-base leading-7 text-description">
                        What has been tested for accessibility, and what has not, is on the
                        <a href="/accessibility" class={textLink}>accessibility test results</a>
                        page: what axe found on each component and which ones have a keyboard test.
                    </p>
                    <p class="mt-4 max-w-3xl text-base leading-7 text-description">
                        Working with a coding agent? The package holds Markdown
                        documentation for the version that is installed: one file per
                        component with its props, a list of them all, and short guides.
                        Point the agent at
                        <code class={inlineCode}>dist/docs/AGENTS.md</code> in
                        <code class={inlineCode}>node_modules/zabi-components</code>. The
                        same pages for the latest release are listed in
                        <a href="/llms.txt" class={textLink} data-sveltekit-reload>llms.txt</a>.
                    </p>
                </section>
            </div>
        </div>
    </main>

    <SiteFooter />
</div>

<style>
    .guide :global(.display) {
        /* The site sets this token to its display face in +layout.svelte; a
           brand that sets it (a look does) changes these headings too. */
        font-family: var(--font-family-heading);
        letter-spacing: -0.02em;
        text-wrap: balance;
    }

    .guide h1.display {
        letter-spacing: -0.035em;
    }

    /* Grid children may shrink below their content (long code) instead of widening the page. */
    .guide :global(.grid > *) {
        min-width: 0;
    }

    /* Anchored headings land below the sticky top bar, with room to spare.
       OnThisPage reads this value as the line that decides which section is
       current, so the entry that was followed is the one that is marked. */
    .guide section[id] {
        scroll-margin-top: calc(var(--site-header-height) + 2rem);
    }

    @media (prefers-reduced-motion: reduce) {
        .guide :global(*) {
            transition-duration: 0.01ms !important;
        }
    }
</style>
