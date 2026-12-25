<script lang="ts">
    import Button from "../../../components/atoms/Button.svelte";
    import IconButton from "../../../components/atoms/IconButton.svelte";
    import List from "../../../components/atoms/List.svelte";
    import Toggle from "../../../components/atoms/Toggle.svelte";
    import ConfirmDialog from "../../../components/molecules/ConfirmDialog.svelte";
    import PhotoGrid from "../../../components/molecules/PhotoGrid.svelte";

    /** Small states only a browser can show, for playwright/gap-states-2.spec.ts. */
    const picture = (fill: string) =>
        `data:image/svg+xml,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="200" height="200"><rect width="200" height="200" fill="${fill}"/></svg>`)}`;
    const photos = ["teal", "peru", "slateblue"].map((fill) => ({ id: fill, src: picture(fill), alt: fill, width: 200, height: 200 }));

    /** Blocks in a colour close to the filled button on them. */
    const blocks = [
        { name: "on-fill", class: "on-fill", style: "background: #4338ca; --zabi-on-fill: #fff" },
        { name: "on-accent", class: "on-accent bg-accent", style: "" },
    ];
    const blockEdge = "border border-(--color-action-outline-border)";

    let saving = $state(false);
    let busy = $state(false);
    let short = $state(false);
    let long = $state(false);
    let on = $state(true);
</script>

<svelte:window onkeydown={(event) => { if (event.key === "F2") busy = !busy; }} />
<svelte:head><title>Gap states, continued</title></svelte:head>

<main class="flex flex-col gap-6 p-4">
    <div class="flex gap-2">
        <Button text="Short" onclick={() => (short = true)} />
        <Button text="Long" onclick={() => (long = true)} />
    </div>
    <ConfirmDialog bind:open={short} title="Delete this?" confirmLabel="Delete" />
    <ConfirmDialog
        bind:open={long}
        title="Delete this?"
        cancelLabel="Keep the project"
        confirmLabel="Delete the project and files"
        variant="danger"
    />

    <!-- Side by side on a narrow phone, with less room left than the spinner takes. -->
    <Button text="Saving" onclick={() => (saving = true)} />
    <ConfirmDialog
        bind:open={saving}
        title="Save this?"
        cancelLabel="Keep editing"
        confirmLabel="Save changes"
        loading={busy}
        onconfirm={() => {
            busy = true;
            return false;
        }}
    />

    <div data-testid="flush">
        <List
            flush
            leadingShape="square"
            onclick={() => {}}
            items={[{ id: "a", label: "Alpha", avatar: picture("teal") }]}
        />
    </div>

    <div data-testid="photos"><PhotoGrid {photos} marked="teal" aria-label="Photos" /></div>

    <div class="flex flex-col gap-4" data-testid="toggles">
        <Toggle label="Off" />
        <Toggle label="On" bind:checked={on} />
        <Toggle label="Saving" loading />
        <Toggle label="Cannot be used" disabled />
    </div>

    <div class="flex flex-wrap gap-2" data-testid="edges">
        {#each [{ disabled: true }, { loading: true }, { unavailable: true }, { disabled: true, href: "/" }] as state, index (index)}
            <Button
                {...state}
                class="disabled:border disabled:border-(--color-action-disabled-border) aria-disabled:border aria-disabled:border-(--color-action-disabled-border)"
                >Save</Button
            >
            <Button {...state}>Save</Button>
        {/each}
    </div>

    {#each blocks as block (block.name)}
        <div class="{block.class} flex flex-wrap gap-2 p-4" style={block.style} data-block={block.name}>
            <Button data-plain>Save</Button>
            <Button class={blockEdge} data-edge="button">Save</Button>
            <Button href="#a" class={blockEdge} data-edge="link">Save</Button>
            <IconButton variant="primary" label="Add" class={blockEdge} data-edge="icon">+</IconButton>
            <Button disabled class={blockEdge} data-off>Save</Button>
        </div>
    {/each}
</main>
