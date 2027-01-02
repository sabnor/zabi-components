<script lang="ts">
    import CreditCard from "@lucide/svelte/icons/credit-card";
    import { Button } from "../../../components/index.js";
    import type { ButtonSize } from "../../../components/types/variants.js";

    /** `flush` on Button beside the text of its column, for playwright/button-flush.spec.ts. */
    const sizes: ButtonSize[] = ["sm", "md", "lg", "xl", "tv"];
    let presses = $state("");
</script>

<svelte:head>
    <title>Button flush lab</title>
    <meta name="robots" content="noindex" />
</svelte:head>

<main class="p-4">
    <h1 class="text-lg font-semibold text-headline"><span data-edge="start">Button flush lab</span></h1>
    <div class="flex flex-col items-start" data-testid="column">
        {#each ["text", "ghost"] as const as variant (variant)}
            {#each sizes as size (size)}
                <Button {variant} {size} flush><span data-label>{variant} {size}</span></Button>
            {/each}
            <Button {variant} flush disabled><span data-label>{variant} off</span></Button>
            <Button {variant} flush unavailable><span data-label>{variant} held</span></Button>
            <Button {variant} flush href="#a"><span data-label>{variant} link</span></Button>
            <Button {variant} flush href="#a" disabled><span data-label>{variant} link off</span></Button>
        {/each}
        <Button variant="text" flush><CreditCard size={16} aria-hidden="true" data-label /> With an icon</Button>
    </div>
    <div data-testid="wide">
        <Button variant="ghost" flush fullWidth><span data-label>Full width</span></Button>
        <Button variant="text" flush fullWidth>
            <span data-label>A label that is much too long for one line of a phone, so it goes on to a second line of the button</span>
        </Button>
    </div>
    <div class="flex items-center justify-between" data-testid="end">
        <span class="text-body">Payment</span>
        <Button variant="text" flush><span data-label>See all</span></Button>
    </div>
    <div class="flex gap-2" data-testid="pair">
        <Button variant="ghost" flush onclick={() => (presses += "a")}><span data-label>Change</span></Button>
        <Button variant="ghost" flush onclick={() => (presses += "b")}><span data-label>Remove</span></Button>
        <output data-testid="presses">{presses}</output>
    </div>
    <div class="overflow-hidden" data-testid="clipped">
        <Button variant="text" flush><span data-label>In a box that clips</span></Button>
    </div>
    <Button variant="ghost"><span data-testid="default">Not flush</span></Button>
</main>
