<script lang="ts">
    import Table from "../../components/atoms/Table.svelte";
    import Seo from "$lib/marketing/Seo.svelte";
    import OnThisPage from "$lib/marketing/OnThisPage.svelte";
    import SiteFooter from "$lib/marketing/SiteFooter.svelte";
    import ExternalLink from "@lucide/svelte/icons/external-link";
    import { asset } from "$app/paths";
    import { GITHUB_URL, ISSUES_URL } from "$lib/marketing/content";
    import {
        NOT_TESTED,
        axeCell,
        componentRows,
        knownFailures,
        pageRows,
        results,
        totals,
    } from "$lib/accessibility/results";

    /**
     * What has been tested for accessibility, and what has not.
     *
     * Every number and every row comes from $lib/accessibility/results,
     * which reads the file the axe spec writes and the list of keyboard
     * tests that exist. Nothing on this page is typed in by hand except the
     * explanations, and tests/accessibility-results.test.ts fails when the
     * page and the files disagree.
     */
    const sections = [
        { id: "summary", label: "Summary" },
        { id: "method", label: "How it is tested" },
        { id: "not-tested", label: "What is not tested" },
        { id: "failures", label: "Known failures" },
        { id: "exclusions", label: "Rules left out" },
        { id: "components", label: "Results by component" },
        { id: "pages", label: "This site" },
        { id: "report", label: "Report a problem" },
    ];

    const fileUrl = (path: string) => `${GITHUB_URL}/blob/main/${path}`;
    const fileName = (path: string) => path.slice(path.lastIndexOf("/") + 1);
    const elements = (count: number) => (count === 1 ? "1 element" : `${count} elements`);

    const scannedOn = new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" }).format(
        new Date(`${results.scanned}T00:00:00Z`),
    );

    const inlineCode = "whitespace-nowrap max-sm:inline-block max-sm:max-w-full max-sm:whitespace-normal max-sm:wrap-anywhere rounded bg-card px-2 py-0.5 text-[0.9em] text-headline";
    const textLink =
        "focus-ring rounded-sm font-semibold text-link underline underline-offset-4 hover:text-link-hover";
    const cell = "px-4 py-3 align-top text-body";
    const head = "px-4 py-3 font-medium text-headline";
</script>

<Seo
    title="Accessibility test results for Zabi Components"
    description="What is tested for accessibility in Zabi Components and what is not: axe results for every component that has a page on this site, in light and dark, which components have keyboard tests, and the known failures."
/>

<svelte:head>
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
                Accessibility test results
            </h1>
            <p class="mt-6 text-lg leading-8 text-description sm:text-xl sm:leading-9" data-zabi-entrance="rise" style="--zabi-reveal-index: 1">
                What is tested, what the tests found and what nobody has tested.
                The tables are generated from the test results in the repository.
            </p>
        </header>

        <div class="mt-14 grid gap-12 lg:grid-cols-12">
            <OnThisPage class="lg:col-span-3" {sections} />

            <div class="space-y-16 lg:col-span-9">
                <section id="summary" aria-labelledby="summary-title">
                    <h2 id="summary-title" class="display text-3xl font-bold text-headline">Summary</h2>
                    <dl class="mt-6 grid gap-4 sm:grid-cols-2 xl:grid-cols-4" data-accessibility-totals>
                        <div class="rounded-container border border-border bg-card shadow-sm p-5">
                            <dt class="text-sm font-semibold text-headline">Scanned with axe</dt>
                            <dd class="mt-1 text-base leading-7 text-description">
                                <span data-total="scanned">{totals.scanned}</span> of
                                <span data-total="components">{totals.components}</span> components, in
                                <span data-total="scans">{totals.scans}</span> scans
                            </dd>
                        </div>
                        <div class="rounded-container border border-border bg-card shadow-sm p-5">
                            <dt class="text-sm font-semibold text-headline">Components where a rule fails</dt>
                            <dd class="mt-1 text-base leading-7 text-description">
                                <span data-total="failing">{totals.failing}</span>;
                                <span data-total="withExclusions">{totals.withExclusions}</span> more have a rule left out
                            </dd>
                        </div>
                        <div class="rounded-container border border-border bg-card shadow-sm p-5">
                            <dt class="text-sm font-semibold text-headline">Have a keyboard test</dt>
                            <dd class="mt-1 text-base leading-7 text-description">
                                <span data-total="withKeyboardTest">{totals.withKeyboardTest}</span> of {totals.components} components
                            </dd>
                        </div>
                        <div class="rounded-container border border-border bg-card shadow-sm p-5">
                            <dt class="text-sm font-semibold text-headline">Screen reader, real phone</dt>
                            <dd class="mt-1 text-base leading-7 text-description">{NOT_TESTED}, for every component</dd>
                        </div>
                    </dl>
                    <p class="mt-6 max-w-3xl text-base leading-7 text-description">
                        Last scan: <time datetime={results.scanned}>{scannedOn}</time>, with axe-core
                        {results.axe} in {results.browser}.
                    </p>
                    <p class="mt-4 max-w-3xl text-base leading-7 text-description" data-not-scanned>
                        The scan covers the {totals.components} components that have a page on this site, not every
                        component in the package. Two have no page and are not scanned by themselves:
                        <code class={inlineCode}>MapView</code>, which needs a map library and map tiles the site does
                        not load, and <code class={inlineCode}>ListItem</code>, which is scanned only inside the
                        examples on the page of <a href="/components/List" class={textLink}>List</a>.
                    </p>
                </section>

                <section id="method" aria-labelledby="method-title">
                    <h2 id="method-title" class="display text-3xl font-bold text-headline">How it is tested</h2>
                    <div class="mt-4 max-w-3xl space-y-4 text-base leading-7 text-description">
                        <p>
                            <a href={fileUrl("playwright/axe.spec.ts")} class={textLink}>One browser test</a>
                            opens every component page on this site and runs
                            <a href="https://github.com/dequelabs/axe-core" class={textLink}>axe-core</a> on it
                            with the rules for WCAG 2.0, 2.1 and 2.2, levels A and AA (tags
                            {#each results.tags as tag, index (tag)}<code class={inlineCode}>{tag}</code>{index < results.tags.length - 1 ? ", " : ""}{/each}).
                            Each page is scanned twice, in the light and in the dark color scheme, at
                            {results.viewport.width} by {results.viewport.height} pixels.
                        </p>
                        <p>
                            {totals.openStates} components that open something (a dialog, a list, a calendar, a toast) are
                            scanned again with it open, in both color schemes. The table says which.
                        </p>
                        <p>
                            The results are a file in the repository. The same test compares a fresh scan with
                            that file and fails when a scanned example differs from it, in either direction: a
                            new failure, or a fix that has not been recorded. It is run by hand before a
                            release. It is not part of the command that publishes the package.
                        </p>
                        <p>
                            A scan covers the examples on a component's page: the variants and states shown there.
                            A state that no example shows is not scanned.
                        </p>
                    </div>
                </section>

                <section id="not-tested" aria-labelledby="not-tested-title">
                    <h2 id="not-tested-title" class="display text-3xl font-bold text-headline">What is not tested</h2>
                    <ul class="mt-4 max-w-3xl list-disc space-y-3 ps-6 text-base leading-7 text-description">
                        <li>
                            <strong class="font-semibold text-headline">Screen readers.</strong>
                            No component has been tested with VoiceOver, TalkBack, NVDA or JAWS. Roles, names
                            and states are checked in code; how they are read out is not.
                        </li>
                        <li>
                            <strong class="font-semibold text-headline">Real phones.</strong>
                            Touch behavior is tested in a desktop browser that imitates a phone, not on a device.
                        </li>
                        <li>
                            <strong class="font-semibold text-headline">Safari and Firefox.</strong>
                            The scan ran in Chromium only. The browser tests were also run in Playwright's builds of WebKit,
                            the engine of Safari, and of Firefox, on Linux. No component has been tested in Safari itself.
                        </li>
                        <li>
                            <strong class="font-semibold text-headline">What an automated scan cannot see.</strong>
                            axe finds a part of the problems a person would: it does not judge whether a name
                            makes sense, whether focus order is logical or whether an error message helps.
                        </li>
                        <li>
                            <strong class="font-semibold text-headline">Your app.</strong>
                            A component that passes here can still be used in a way that fails: without a
                            label, on a background with too little contrast, inside markup that changes its role.
                        </li>
                    </ul>
                </section>

                <section id="failures" aria-labelledby="failures-title">
                    <h2 id="failures-title" class="display text-3xl font-bold text-headline">Known failures</h2>
                    {#if knownFailures.length === 0}
                        <p class="mt-4 max-w-3xl text-base leading-7 text-description" data-known-failures="0">
                            The last scan reported no failing rule on any component page or site page, apart
                            from the rules left out below. That is a statement about the scan, not about
                            everything on this page's list of what is not tested.
                        </p>
                    {:else}
                        <ul class="mt-4 max-w-3xl list-disc space-y-3 ps-6 text-base leading-7 text-description" data-known-failures={knownFailures.length}>
                            {#each knownFailures as failure (failure.where)}
                                <li data-failure={failure.where}>
                                    <strong class="font-semibold text-headline">{failure.where}</strong>:
                                    {#each failure.violations as found, index (found.rule)}
                                        <a href={found.helpUrl} class={textLink}>{found.rule}</a>
                                        ({elements(found.nodes)}){index < failure.violations.length - 1 ? ", " : ""}
                                    {/each}
                                </li>
                            {/each}
                        </ul>
                    {/if}
                </section>

                <section id="exclusions" aria-labelledby="exclusions-title">
                    <h2 id="exclusions-title" class="display text-3xl font-bold text-headline">Rules left out</h2>
                    <p class="mt-4 max-w-3xl text-base leading-7 text-description">
                        No rule is switched off for the whole scan. These are left out for the elements named,
                        each with the reason. Read them as open points: axe reports them, and the reason is
                        ours, not axe's.
                    </p>
                    <dl class="mt-6 space-y-4" data-exclusions={results.exclusions.length}>
                        {#each results.exclusions as exclusion (exclusion.where + exclusion.rule)}
                            <div class="rounded-container border border-border bg-card shadow-sm p-5" data-exclusion={exclusion.where}>
                                <dt class="text-base font-semibold text-headline">
                                    {exclusion.where}: <code class={inlineCode}>{exclusion.rule}</code>
                                </dt>
                                <dd class="mt-2 text-base leading-7 text-description">{exclusion.reason}</dd>
                            </div>
                        {/each}
                    </dl>
                </section>

                <section id="components" aria-labelledby="components-title">
                    <h2 id="components-title" class="display text-3xl font-bold text-headline">Results by component</h2>
                    <p class="mt-4 max-w-3xl text-base leading-7 text-description">
                        "Has a test" in the keyboard column means the linked test files press keys on the
                        component. It does not mean every key is covered. "No test" means there is none.
                    </p>
                    <Table class="mt-6 rounded-container border border-border bg-card" caption="Accessibility test results by component" captionHidden stacked="md" data-results-table>
                        <thead class="border-b border-border bg-surface-elevated">
                            <tr>
                                <th scope="col" class={head}>Component</th>
                                <th scope="col" class={head}>axe</th>
                                <th scope="col" class={head}>Keyboard</th>
                                <th scope="col" class={head}>Screen reader</th>
                                <th scope="col" class={head}>Real phone</th>
                            </tr>
                        </thead>
                        <tbody class="divide-y divide-border">
                            {#each componentRows as row (row.name)}
                                <tr data-component={row.name}>
                                    <th scope="row" class="{cell} text-start font-semibold max-md:justify-start!">
                                        <!-- A link by itself in a cell: 44px tall, so it can be pressed on a phone. -->
                                        <a href="/components/{row.name}" class="{textLink} inline-flex min-h-11 items-center">{row.name}</a>
                                    </th>
                                    <!-- One box in each cell: a stacked row (narrow screens) lays the
                                    label and the cell's children out side by side, and a cell whose
                                    text and links were children of their own got a column for each. -->
                                    <td class={cell} data-cell="axe" data-label="axe">
                                        <div class="min-w-0">
                                            {axeCell(row)}
                                            {#if row.openStates.length > 0}
                                                <span class="block text-sm text-description">Also scanned: {row.openStates.join(", ")}</span>
                                            {/if}
                                        </div>
                                    </td>
                                    <td class={cell} data-cell="keyboard" data-label="Keyboard">
                                        <div class="min-w-0">
                                            {#if row.keyboard.length === 0}
                                                No test
                                            {:else}
                                                Has a test:
                                                {#each row.keyboard as file, index (file)}
                                                    <a href={fileUrl(file)} class="{textLink} wrap-break-word">{fileName(file)}</a>{index < row.keyboard.length - 1 ? ", " : ""}
                                                {/each}
                                            {/if}
                                        </div>
                                    </td>
                                    <td class={cell} data-cell="screen-reader" data-label="Screen reader">{row.screenReader}</td>
                                    <td class={cell} data-cell="real-phone" data-label="Real phone">{row.realPhone}</td>
                                </tr>
                            {/each}
                        </tbody>
                    </Table>
                </section>

                <section id="pages" aria-labelledby="pages-title">
                    <h2 id="pages-title" class="display text-3xl font-bold text-headline">This site</h2>
                    <p class="mt-4 max-w-3xl text-base leading-7 text-description">
                        The site's own pages are scanned whole, header and footer included, in both color schemes.
                    </p>
                    <Table class="mt-6 rounded-container border border-border bg-card" caption="axe results for the pages of this site" captionHidden stacked="sm" data-pages-table>
                        <thead class="border-b border-border bg-surface-elevated">
                            <tr>
                                <th scope="col" class={head}>Page</th>
                                <th scope="col" class={head}>axe</th>
                            </tr>
                        </thead>
                        <tbody class="divide-y divide-border">
                            {#each pageRows as row (row.name)}
                                <tr data-page={row.name}>
                                    <th scope="row" class="{cell} text-start font-semibold max-sm:justify-start!"><code class={inlineCode}>{row.name}</code></th>
                                    <td class={cell} data-cell="axe" data-label="axe">{axeCell(row)}</td>
                                </tr>
                            {/each}
                        </tbody>
                    </Table>
                </section>

                <section id="report" aria-labelledby="report-title">
                    <h2 id="report-title" class="display text-3xl font-bold text-headline">Report a problem</h2>
                    <p class="mt-4 max-w-3xl text-base leading-7 text-description">
                        If a component does not work with your screen reader, your keyboard or your phone,
                        <a href={ISSUES_URL} class={textLink} target="_blank" rel="noopener noreferrer"
                            >open an issue on GitHub<ExternalLink
                                size={14}
                                class="ml-1 inline-block shrink-0 align-[-0.1em] opacity-70"
                                aria-hidden="true"
                            /><span class="sr-only">(opens in a new tab)</span></a
                        >
                        and say which assistive technology and browser you used. Reports from real use are
                        the part of this page that tests cannot fill in.
                    </p>
                </section>
            </div>
        </div>
    </main>

    <SiteFooter />
</div>

<style>
    .guide :global(.display) {
        font-family: var(--font-family-heading);
        letter-spacing: -0.02em;
        text-wrap: balance;
    }

    .guide h1.display {
        letter-spacing: -0.035em;
    }

    /* Grid children may shrink below their content instead of widening the page. */
    .guide :global(.grid > *) {
        min-width: 0;
    }

    /* Anchored headings land below the sticky top bar; OnThisPage reads this value. */
    .guide section[id] {
        scroll-margin-top: calc(var(--site-header-height) + 2rem);
    }

    @media (prefers-reduced-motion: reduce) {
        .guide :global(*) {
            transition-duration: 0.01ms !important;
        }
    }
</style>
