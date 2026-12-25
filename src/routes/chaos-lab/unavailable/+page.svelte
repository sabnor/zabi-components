<script lang="ts">
    import ReceiptText from "@lucide/svelte/icons/receipt-text";
    import { Button, Dropdown, DropdownItem, IconButton, List, ListItem, Tooltip } from "../../../components/index.js";
    import type { ButtonVariant } from "../../../components/types/variants.js";

    /**
     * `unavailable` on Button, IconButton and ListItem, for playwright/unavailable.spec.ts:
     * the button at the top turns it on and off for everything
     * below, also from the keyboard (F2) while a control holds focus.
     */
    const VARIANTS: ButtonVariant[] = ["primary", "secondary", "tonal", "outline", "outline-danger", "ghost", "link", "text", "danger", "accent"];

    let unavailable = $state(true);
    /** F4, for the buttons that keep their look for a second. */
    let held = $state(false);
    let presses = $state(0);
    let submits = $state(0);
    let resets = $state(0);
    let pressed = $state(true);
    let menuOpen = $state(false);
</script>

<svelte:head>
    <title>Unavailable lab</title>
    <meta name="robots" content="noindex" />
</svelte:head>

<svelte:window onkeydown={(event) => { if (event.key === "F2") unavailable = !unavailable; if (event.key === "F4") held = !held; }} />

<main class="space-y-6 p-4">
    <h1 class="text-lg font-semibold text-headline">Unavailable lab</h1>
    <button type="button" data-testid="toggle" onclick={() => (unavailable = !unavailable)}>Turn {unavailable ? "off" : "on"}</button>
    <p class="text-body">
        <span data-testid="presses">{presses}</span>
        <span data-testid="submits">{submits}</span>
        <span data-testid="resets">{resets}</span>
    </p>

    {#each VARIANTS as variant (variant)}
        <div class="flex flex-wrap items-center gap-3" data-variant={variant}>
            <Button {variant} disabled data-look="button-disabled">{variant}</Button>
            <Button {variant} {unavailable} onclick={() => (presses += 1)} data-look="button">{variant}</Button>
            <Button {variant} href="#gone" disabled data-look="link-disabled">{variant}</Button>
            <Button {variant} href="#gone" {unavailable} onclick={() => (presses += 1)} data-look="link">{variant}</Button>
            <IconButton {variant} disabled label="Off" data-look="icon-disabled"><span aria-hidden="true">I</span></IconButton>
            <IconButton {variant} {unavailable} label="Icon {variant}" onclick={() => (presses += 1)} data-look="icon"><span aria-hidden="true">I</span></IconButton>
            <IconButton {variant} disabled pressed label="Off on" data-look="toggle-disabled"><span aria-hidden="true">I</span></IconButton>
            <IconButton {variant} {unavailable} pressed label="Toggle {variant}" data-look="toggle"><span aria-hidden="true">I</span></IconButton>
        </div>
    {/each}

    <div class="flex flex-wrap items-center gap-3">
        <IconButton variant="ghost" {unavailable} bind:pressed label="Mute" data-testid="mute"><span aria-hidden="true">M</span></IconButton>
        <span data-testid="muted">{pressed}</span>
        <IconButton {unavailable} href="#gone" label="Icon link" data-testid="icon-link"><span aria-hidden="true">L</span></IconButton>
        <Tooltip content="Only the host can start">
            <Button {unavailable} onclick={() => (presses += 1)} data-testid="with-tooltip">Start</Button>
        </Tooltip>
        <Tooltip content="Only the host can open it">
            <Button href="#gone" {unavailable} data-testid="link-with-tooltip">Open</Button>
        </Tooltip>
        <Button {unavailable} aria-describedby="why" data-testid="described">Next</Button>
        <span id="why" class="text-description">Two players are missing</span>
        <Dropdown bind:open={menuOpen}>
            {#snippet trigger(props)}
                <Button variant="outline" {unavailable} {...props} onclick={() => (menuOpen = !menuOpen)} data-testid="menu">Menu</Button>
            {/snippet}
            <DropdownItem>One</DropdownItem>
        </Dropdown>
    </div>

    {#each VARIANTS as variant (variant)}
        <div class="flex flex-wrap items-center gap-3" data-delayed={variant}>
            <Button {variant} data-look="ordinary">{variant}</Button>
            <Button {variant} unavailable={held} unavailableLook="delayed" onclick={() => (presses += 1)}>{variant}</Button>
            <Button {variant} href="#gone" unavailable={held} unavailableLook="delayed">{variant}</Button>
            <IconButton {variant} unavailable={held} unavailableLook="delayed" label="Later {variant}"><span aria-hidden="true">I</span></IconButton>
            <IconButton {variant} pressed unavailable={held} unavailableLook="delayed" label="Later on {variant}"><span aria-hidden="true">I</span></IconButton>
        </div>
    {/each}

    <!-- Rows: the reason is in the description. A press counts, and the plain row has nothing to press. -->
    <div class="max-w-lg" data-testid="rows">
        <List
            aria-label="Ways to pay"
            pressedIds={["on"]}
            onclick={() => (presses += 1)}
            items={[
                { id: "card", label: "Card", description: "Visa ending in 4242" },
                { id: "button", label: "Invoice", description: "From the second order", icon: ReceiptText, unavailable },
                { id: "on", label: "Points", description: "You have none left", unavailable },
                { id: "link", label: "Gift card", description: "Closed until Monday", href: "#gone", unavailable },
                { id: "off", label: "Cash", description: "Not here", disabled: true },
            ]}
        />
        <ListItem item={{ id: "plain", label: "Plain", description: "Nothing to press", unavailable }} />
        <ListItem item={{ id: "split", label: "Split", description: "Needs two people", href: "#gone", unavailable }} selected>
            {#snippet trailing()}<span>0 kr</span>{/snippet}
            {#snippet actions()}<IconButton size="sm" variant="ghost" label="About Split"><span aria-hidden="true">?</span></IconButton>{/snippet}
        </ListItem>
    </div>

    <form
        id="lab-form"
        class="flex items-center gap-3"
        onsubmit={(event) => { event.preventDefault(); submits += 1; }}
        onreset={() => (resets += 1)}
    >
        <input aria-label="Name" class="border border-border" data-testid="name" />
        <Button type="submit" {unavailable} data-testid="submit">Send</Button>
        <Button type="reset" {unavailable} data-testid="reset">Clear</Button>
        <IconButton type="submit" {unavailable} label="Send icon" data-testid="icon-submit"><span aria-hidden="true">S</span></IconButton>
    </form>
    <Button type="submit" form="lab-form" {unavailable} data-testid="outside">Send from outside</Button>
</main>
