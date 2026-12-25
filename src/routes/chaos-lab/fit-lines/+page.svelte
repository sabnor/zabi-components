<script lang="ts">
    import Heading from "../../../components/atoms/Heading.svelte";
    import Text from "../../../components/atoms/Text.svelte";

    /**
     * `fit={{ min, lines, keepLineHeight }}` on Heading and Text for
     * playwright/fit-lines.spec.ts. Each box has a width the spec sets.
     */
    const title = "The history of the Stockholm archipelago ferries";
    const name = "Alexandra Lindqvist-Bergström";

    let text = $state(title);
    let renders = $state(0);
    let min = $state("1rem");
    let lines = $state(2);
    let many = $state<"" | "plain" | "lines">("");
</script>

<svelte:head>
    <title>Fit lines lab</title>
    <meta name="robots" content="noindex" />
</svelte:head>

<main class="space-y-6 p-4">
    <h1 class="text-lg font-semibold text-headline">Fit lines lab</h1>

    <div class="flex flex-wrap gap-2">
        <button type="button" onclick={() => (text = "Bo Ek")}>Short text</button>
        <button type="button" onclick={() => (text = title)}>Long text</button>
        <button type="button" onclick={() => (renders += 1)}>Render again</button>
        <button type="button" onclick={() => (min = min === "1rem" ? "1.5rem" : "1rem")}>Other min</button>
        <button type="button" onclick={() => (lines = lines === 2 ? 3 : 2)}>Other lines</button>
        <button type="button" onclick={() => (many = many === "plain" ? "" : "plain")}>Many plain</button>
        <button type="button" onclick={() => (many = many === "lines" ? "" : "lines")}>Many lines</button>
    </div>

    <!-- `min` on one line. -->
    <div data-box="min" style="inline-size: 300px">
        <Heading level={2} size={1} text={name} fit={{ min: "1.5rem" }} data-testid="min" />
    </div>
    <div data-box="min-small" style="inline-size: 90px">
        <Heading level={2} size={1} text={name} fit={{ min: "0.375rem" }} data-testid="min-small" />
    </div>
    <div data-box="min-large" style="inline-size: 200px">
        <Heading level={2} size={1} text={name} fit={{ min: "4rem" }} data-testid="min-large" />
    </div>
    <div data-box="min-bad" style="inline-size: 90px">
        <Heading level={2} size={1} text={name} fit={{ min: "large" }} data-testid="min-bad" />
        <Heading level={2} size={1} text={name} fit={{ min: "-1rem" }} data-testid="min-negative" />
        <Heading level={2} size={1} text={name} fit={{ min: "var(--fit-lab-none)" }} data-testid="min-unset" />
    </div>
    <div data-box="min-var" style="inline-size: 90px; --fit-lab-min: calc(1rem + 2px)">
        <Heading level={2} size={1} text={name} fit={{ min: "var(--fit-lab-min)" }} data-testid="min-var" />
    </div>

    <!-- `lines`. -->
    <div data-box="lines" style="inline-size: 300px">
        <Heading level={2} size={1} {text} fit={{ min, lines }} data-testid="lines" data-renders={renders} />
    </div>
    <div data-box="three" style="inline-size: 200px">
        <Text size="lg" fit={{ lines: 3 }} data-testid="three">{title} and the islands they still call at every summer</Text>
    </div>
    <div data-box="word" style="inline-size: 200px">
        <Heading level={2} size={1} text={name} fit={{ lines: 3 }} data-testid="word" />
    </div>
    <div data-box="hyphens" lang="en" style="inline-size: 160px">
        <Heading level={2} size={1} text="Extra&shy;ordinary inter&shy;national under&shy;standing" fit={{ lines: 3 }} data-testid="hyphens" />
    </div>
    <div data-box="balance" style="inline-size: 300px">
        <Heading level={2} size={1} text={title} fit={{ lines: 2 }} class="text-balance" data-testid="balance" />
    </div>
    <div data-box="pretty" style="inline-size: 300px">
        <Heading level={2} size={1} text={title} fit={{ lines: 3 }} class="text-pretty" data-testid="pretty" />
    </div>
    <div data-box="display" style="inline-size: 300px">
        <Heading level={2} size={1} variant="display" fluid text={title} fit={{ lines: 2 }} data-testid="display" />
    </div>
    <div data-box="rtl" dir="rtl" style="inline-size: 200px">
        <Heading level={2} size={1} text="تاريخ عبارات أرخبيل ستوكهولم القديمة" fit={{ lines: 2 }} data-testid="rtl" />
    </div>
    <div data-box="cjk" lang="ja" style="inline-size: 200px">
        <Heading level={2} size={1} text="群島を結ぶ連絡船の長い歴史とその島々" fit={{ lines: 2 }} data-testid="cjk" />
    </div>
    <div data-box="break" style="inline-size: 200px">
        <Heading level={2} size={1} fit={{ lines: 2 }} data-testid="break">Stockholm<br />archipelago ferries</Heading>
    </div>
    <div data-box="icon" style="inline-size: 260px">
        <Heading level={2} size={1} fit={{ lines: 2 }} data-testid="icon">
            <svg class="inline-block h-10 w-10" aria-hidden="true"><rect width="40" height="40" /></svg>
            {title}
        </Heading>
    </div>
    <div data-box="inline-block" style="inline-size: 300px">
        <Heading level={2} size={1} fit={{ lines: 2 }} data-testid="inline-block"><span class="inline-block leading-8">{title}</span></Heading>
    </div>
    <div data-box="hidden-text" style="inline-size: 300px">
        <Heading level={2} size={1} fit={{ lines: 2 }} class="relative" data-testid="hidden-text"
            >Stockholm ferries<span class="sr-only">, opens the whole of the long history in a new window</span><span class="absolute end-0 top-24 text-xs">New</span></Heading
        >
    </div>
    <div data-box="after" style="inline-size: 300px">
        <Heading level={2} size={1} text={title} fit={{ lines: 2 }} class="after:content-['_(opens_in_a_new_window)']" data-testid="after" />
    </div>

    <!-- What it stands in. -->
    <div data-box="flex" class="flex items-center gap-4" style="inline-size: 300px">
        <Heading level={2} size={1} text={title} fit={{ lines: 2 }} data-testid="flex" />
        <span class="shrink-0">12 kr</span>
    </div>
    <div data-box="stretch" class="flex h-60 gap-4" style="inline-size: 300px">
        <Heading level={2} size={1} text={title} fit={{ lines: 2 }} class="flex-1" data-testid="stretch" />
        <span class="shrink-0">12 kr</span>
    </div>
    <div data-box="column" class="flex h-60 flex-col" style="inline-size: 300px">
        <Heading level={2} size={1} text={title} fit={{ lines: 2 }} class="flex-1" data-testid="column" />
    </div>
    <div data-box="padded" style="inline-size: 300px">
        <Heading level={2} size={1} text={title} fit={{ lines: 2 }} class="border-4 border-border p-6" data-testid="padded" />
    </div>
    <div data-box="icon-flex" style="inline-size: 300px">
        <Heading level={2} size={1} fit={{ lines: 2 }} class="flex items-center gap-2" data-testid="icon-flex">
            <svg class="h-10 w-10 shrink-0" aria-hidden="true"><rect width="40" height="40" /></svg>
            <span>{title}</span>
        </Heading>
    </div>
    <p data-box="span" style="inline-size: 200px" class="text-lg">
        By <Text as="span" size="lg" fit={{ lines: 2 }} data-testid="span">{title} and the islands</Text>
    </p>
    <div data-box="truncate" style="inline-size: 200px">
        <Heading level={2} size={1} text={title} fit={{ lines: 2 }} class="truncate" data-testid="truncate" />
    </div>
    <div data-box="clamp" style="inline-size: 300px">
        <Heading level={2} size={1} text={title} fit={{ lines: 2 }} class="line-clamp-2" data-testid="clamp" />
    </div>
    <div data-box="font" style="inline-size: 300px; --font-family-heading: 'Fit Lab Late', monospace">
        <Heading level={2} size={1} text={title} fit={{ lines: 2 }} data-testid="font" />
    </div>
    <div data-box="transition" style="inline-size: 300px">
        <Heading level={2} size={1} text={title} fit={{ lines: 2 }} class="transition-all duration-1000" data-testid="transition" />
    </div>
    <div data-box="scroller" class="h-20 overflow-auto" style="inline-size: 300px">
        <Heading level={2} size={1} text={title} fit={{ lines: 2 }} data-testid="scroller" />
    </div>
    <div data-box="keep" style="inline-size: 300px">
        <Heading level={2} size={1} text={title} fit={{ min: "1rem", lines: 2, keepLineHeight: true }} data-testid="keep" />
    </div>

    <div data-box="many" class="grid grid-cols-3 gap-2">
        {#if many}
            {#each { length: 200 } as _, index (index)}
                <Heading level={3} size={2} text="{title} {index}" fit={many === "plain" ? true : { lines: 2 }} data-many />
            {/each}
        {/if}
    </div>
</main>
