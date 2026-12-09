<script lang="ts">
    import Card from "../../../components/atoms/Card.svelte";
    import { reveal } from "../../../components/util/reveal.js";

    /**
     * Reveals for playwright/reveal.spec.ts: an entrance at the top, a row of
     * scroll reveals far below the fold (one per effect, staggered), a card
     * whose stand-in menu hangs over the card after it, a plain element with
     * the attachment, and room to scroll past all of them.
     */
    const effects = ["rise", "fade", "scale"] as const;
</script>

<svelte:head>
    <title>Reveal lab</title>
    <meta name="robots" content="noindex" />
</svelte:head>

<main class="space-y-6 p-4">
    <h1 class="text-lg font-semibold text-headline">Reveal lab</h1>

    <Card reveal revealOn="load" data-testid="entrance">
        <p>Arrives once, when the page is drawn.</p>
    </Card>

    <div class="h-[150vh]" aria-hidden="true"></div>

    <div class="grid gap-3 sm:grid-cols-3">
        {#each effects as effect, index (effect)}
            <Card reveal={effect} revealIndex={index} data-testid="reveal-{effect}">
                <p>{effect}</p>
            </Card>
        {/each}
    </div>

    <div class="h-[60vh]" aria-hidden="true"></div>

    <Card reveal href="#focus" data-testid="reveal-link">
        <span>A link card that arrives</span>
    </Card>

    <div class="h-[60vh]" aria-hidden="true"></div>

    <!-- A menu stand-in: absolutely positioned, z-index 50, hanging over the
    next card. Painted on top only if its card is not a stacking context. A
    fixed child shows whether the card is a containing block (a transform). -->
    <Card reveal data-testid="popup-host">
        <div class="relative">
            <p>Opens a menu</p>
            <div
                class="absolute left-0 top-full z-50 h-40 w-48 rounded-overlay border border-border bg-card-elevated shadow-lg"
                data-testid="popup"
            ></div>
            <div class="fixed left-0 top-0 h-px w-px" data-testid="fixed-probe"></div>
        </div>
    </Card>
    <Card reveal data-testid="popup-next">
        <p>The card after it</p>
        <p>More text, so the menu hangs over this card.</p>
    </Card>

    <div class="h-[60vh]" aria-hidden="true"></div>

    <section class="rounded-container border border-border p-6" data-zabi-reveal="fade" {@attach reveal} data-testid="plain">
        <p>A plain element with the attribute and the attachment.</p>
    </section>

    <div class="h-[150vh]" aria-hidden="true"></div>

    <!-- Short and last: at the end of the scroll it is far less than the
    reveal's 260px into view, and still has to be whole. -->
    <Card reveal size="sm" data-testid="last">
        <p>The last card of the page</p>
    </Card>
</main>
