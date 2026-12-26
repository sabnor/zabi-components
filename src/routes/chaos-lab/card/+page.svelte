<script lang="ts">
    import { Button, Card, Dropdown, Input, Select } from "../../../components/index.js";

    let card = $state(0);
    let inner = $state(0);
    let menu = $state(false);

    /** Controls inside a card with `onclick`, for playwright/card.spec.ts. */
    function shadow(node: HTMLElement) {
        const button = document.createElement("button");
        button.textContent = "In a shadow root";
        button.addEventListener("click", () => (inner += 1));
        node.attachShadow({ mode: "open" }).append(button);
    }
</script>

<svelte:head>
    <title>Card lab</title>
    <meta name="robots" content="noindex" />
</svelte:head>

<main class="space-y-4 p-4">
    <h1 class="text-lg font-semibold text-headline">Card lab</h1>
    <p>Card: <output data-testid="card-count">{card}</output>, inside: <output data-testid="inner-count">{inner}</output></p>
    <Card onclick={() => void (card += 1)} aria-label="Open" data-testid="card" class="space-y-4">
        <p data-testid="text">Plain content</p>
        <Button onclick={() => (inner += 1)}>Save</Button>
        <Input label="Name" />
        <label><input type="checkbox" onchange={() => (inner += 1)} /> Follow</label>
        <Select label="Town" searchable options={["Lund", "Malmö", "Ystad"].map((name) => ({ value: name, label: name }))} />
        <span {@attach shadow}></span>
        <Dropdown bind:open={menu} options={[{ value: "a", label: "Archive" }]} onoptionclick={() => (inner += 1)}>
            {#snippet trigger(props)}<Button variant="outline" onclick={() => (menu = !menu)} {...props}>Menu</Button>{/snippet}
        </Dropdown>
    </Card>
</main>
