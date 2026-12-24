<script lang="ts">
    import Heading from "../../../components/atoms/Heading.svelte";
    import Text from "../../../components/atoms/Text.svelte";

    /**
     * `fit` on Heading and Text for playwright/fit-text.spec.ts: one of each
     * kind of parent, each in a box whose width the spec sets, and buttons for
     * what changes while the page is open.
     */
    const name = "Alexandra Lindqvist-Bergström";

    let text = $state(name);
    let child = $state(name);
    let size = $state<1 | 4>(1);
    let hidden = $state(true);
    let fit = $state(true);
    let mounted = $state(true);
    let many = $state(0);
    let style = $state("color: var(--color-headline)");
</script>

<svelte:head>
    <title>Fit text lab</title>
    <meta name="robots" content="noindex" />
</svelte:head>

<main class="space-y-6 p-4">
    <h1 class="text-lg font-semibold text-headline">Fit text lab</h1>

    <div class="flex flex-wrap gap-2">
        <button type="button" onclick={() => (text = "Bo Ek")}>Short text</button>
        <button type="button" onclick={() => (text = name)}>Long text</button>
        <button type="button" onclick={() => (child = "Bo Ek")}>Short child</button>
        <button type="button" onclick={() => (size = size === 1 ? 4 : 1)}>Other size</button>
        <button type="button" onclick={() => (hidden = !hidden)}>Show or hide</button>
        <button type="button" onclick={() => (fit = !fit)}>Fit on or off</button>
        <button type="button" onclick={() => (mounted = !mounted)}>Mount or not</button>
        <button type="button" onclick={() => (many = many ? 0 : 300)}>Many</button>
        <button type="button" onclick={() => (style = "color: red")}>Other style</button>
    </div>

    <div data-box="block" style="inline-size: 300px">
        {#if mounted}
            <Heading level={2} {size} {text} {fit} {style} data-testid="block" />
        {/if}
    </div>

    <div data-box="plain" style="inline-size: 300px">
        <Heading level={2} size={1} text={name} data-testid="plain" />
    </div>

    <div data-box="child" style="inline-size: 200px">
        <Text size="lg" fit data-testid="child">{child}</Text>
    </div>

    <div data-box="mixed" style="inline-size: 260px">
        <Heading level={3} size={1} fit data-testid="mixed">
            <svg class="inline-block h-10 w-10" aria-hidden="true"><rect width="40" height="40" /></svg>
            Alexandra <a href="#x" class="underline">Lindqvist</a>
        </Heading>
    </div>

    <div data-box="flex" class="flex items-center gap-4" style="inline-size: 300px">
        <Heading level={2} size={1} text={name} fit data-testid="flex" />
        <span data-testid="flex-other" class="shrink-0">12 kr</span>
    </div>

    <div data-box="flex-nested" class="flex items-center gap-4" style="inline-size: 300px">
        <div class="flex-1">
            <Heading level={2} size={1} text={name} fit data-testid="flex-nested" />
        </div>
        <span data-testid="flex-nested-other" class="shrink-0">12 kr</span>
    </div>

    <div data-box="grid" class="grid grid-cols-[1fr_auto] gap-4" style="inline-size: 300px">
        <Heading level={2} size={1} text="Lindqvist-Bergströmsson" fit data-testid="grid" />
        <span>12 kr</span>
    </div>

    <div data-box="two" class="flex gap-4" style="inline-size: 400px">
        <Heading level={2} size={1} text={name} fit data-testid="two-a" />
        <Heading level={2} size={3} text="Stockholms universitet" fit data-testid="two-b" />
    </div>

    <p data-box="span" style="inline-size: 200px" class="text-lg">
        By <Text as="span" size="lg" fit data-testid="span">{name}</Text>
    </p>

    <div data-box="rtl" dir="rtl" style="inline-size: 200px">
        <Heading level={2} size={1} text="عبد الرحمن بن عبد العزيز" fit data-testid="rtl" />
    </div>

    <div data-box="nowrap" class="whitespace-nowrap" style="inline-size: 80px">
        <Heading level={2} size={1} text={name} fit data-testid="nowrap" />
    </div>

    <div data-box="truncate" style="inline-size: 80px">
        <Heading level={2} size={1} text={name} fit class="truncate" data-testid="truncate" />
    </div>

    <div data-box="clamp" style="inline-size: 80px">
        <Heading level={2} size={1} text={name} fit class="line-clamp-2" data-testid="clamp" />
    </div>

    <div data-box="balance" style="inline-size: 120px">
        <Heading level={2} size={1} text={name} fit class="text-balance" data-testid="balance" />
    </div>

    <div data-box="fluid" style="inline-size: 460px">
        <Heading level={2} size={1} variant="display" fluid text="Built for the web" fit data-testid="fluid" />
    </div>

    <div data-box="transition" style="inline-size: 300px">
        <Heading level={2} size={1} text={name} fit class="transition-all duration-1000" data-testid="transition" />
    </div>

    <div data-box="scaled" style="inline-size: 300px; transform: scale(0.5)">
        <Heading level={2} size={1} text={name} fit data-testid="scaled" />
    </div>

    <div data-box="hidden" style="inline-size: 300px" class:hidden>
        <Heading level={2} size={1} text={name} fit data-testid="hidden" />
    </div>

    <div data-box="font" style="inline-size: 300px; --font-family-heading: 'Fit Lab Late', monospace">
        <Heading level={2} size={1} text="A name in a late font" fit data-testid="font" />
    </div>

    <!-- A box that scrolls when the text wraps, so its scrollbar comes and goes with the size. -->
    <div data-box="scroller" class="h-14 overflow-auto" style="inline-size: 300px">
        <Heading level={2} size={1} text={name} fit data-testid="scroller" />
        <Heading level={2} size={3} text="Stockholms universitet" fit data-testid="scroller-b" />
    </div>

    <div data-box="many" class="grid grid-cols-3 gap-2">
        {#each { length: many } as _, index (index)}
            <Heading level={3} size={2} text="{name} {index}" fit data-many />
        {/each}
    </div>
</main>
