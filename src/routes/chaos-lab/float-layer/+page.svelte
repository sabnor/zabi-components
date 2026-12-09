<script lang="ts">
    import Button from "../../../components/atoms/Button.svelte";
    import ColorPicker from "../../../components/atoms/ColorPicker.svelte";
    import Select from "../../../components/atoms/Select.svelte";
    import Combobox from "../../../components/molecules/Combobox.svelte";
    import Dropdown from "../../../components/molecules/Dropdown.svelte";
    import Modal from "../../../components/molecules/Modal.svelte";
    import MultiSelect from "../../../components/molecules/MultiSelect.svelte";
    import NavigationMenu from "../../../components/molecules/NavigationMenu.svelte";
    import Tooltip from "../../../components/atoms/Tooltip.svelte";
    import BottomSheet from "../../../components/molecules/BottomSheet.svelte";
    import Drawer from "../../../components/molecules/Drawer.svelte";
    import Toaster from "../../../components/molecules/Toaster.svelte";
    import { pushToast } from "../../../components/molecules/toast-store.js";
    import type { DropdownOption } from "../../../components/util/dropdown.js";

    /**
     * Floating panels inside traps, for playwright/float-layer.spec.ts.
     *
     * Each trap is a box with a running transform animation (a stacking
     * context) and `overflow: hidden`, followed by a solid sibling that comes
     * later in the page. A panel positioned in the page's flow paints under
     * that sibling and is cut off by the box; one in the top layer does neither.
     * The animation moves nothing, so a panel can be checked against its trigger.
     */
    const cities = [
        { value: "stockholm", label: "Stockholm" },
        { value: "goteborg", label: "Göteborg" },
        { value: "malmo", label: "Malmö" },
        { value: "uppsala", label: "Uppsala" },
        { value: "vasteras", label: "Västerås" },
        { value: "orebro", label: "Örebro" },
        { value: "umea", label: "Umeå" },
    ];
    const actions: DropdownOption[] = [
        { value: "rename", label: "Rename" },
        { value: "duplicate", label: "Duplicate" },
        { value: "archive", label: "Archive" },
        { value: "delete", label: "Delete", tone: "danger" },
    ];
    const tools = [
        { value: "svelte", label: "Svelte" },
        { value: "tailwind", label: "Tailwind CSS" },
        { value: "vitest", label: "Vitest" },
        { value: "vite", label: "Vite" },
        { value: "kit", label: "SvelteKit" },
        { value: "playwright", label: "Playwright" },
        { value: "typescript", label: "TypeScript" },
        { value: "storybook", label: "Storybook" },
        { value: "postcss", label: "PostCSS" },
        { value: "lucide", label: "Lucide" },
    ];
    const search = (query: string) =>
        cities.filter((city) => city.label.toLowerCase().includes(query.toLowerCase()));

    let open = $state<Record<string, boolean>>({ page: false, modal: false, stack: false, drawer: false, sheet: false });
    let modalOpen = $state(false);
    /** Overlays opened while the stack menu is open, and the ones that hold a menu of their own. */
    let stackModal = $state(false);
    let stackDrawer = $state(false);
    let stackSheet = $state(false);
    let menuDrawer = $state(false);
    let menuSheet = $state(false);
    let undone = $state(0);
    function toast() {
        pushToast({
            message: "Saved the stack",
            duration: "persistent",
            action: { label: "Undo", onclick: () => (undone += 1), dismissOnClick: false },
        });
    }
    let chosen = $state<string[]>([]);
    let chosenInModal = $state<string[]>([]);
    let color = $state("#3366cc");
    let chipValues = $state(["svelte", "tailwind", "vitest", "vite", "kit"]);
    let nineChips = $state(["svelte", "tailwind", "vitest", "vite", "kit", "playwright", "typescript", "storybook", "postcss"]);
</script>

<svelte:head>
    <title>Float layer lab</title>
    <meta name="robots" content="noindex" />
</svelte:head>

{#snippet menu(id: string)}
    <Dropdown
        bind:isOpen={() => open[id] ?? false, (value) => (open[id] = value)}
        ariaLabel="Actions"
        options={actions}
        onOptionClick={() => (open[id] = false)}
    >
        {#snippet trigger(aria)}
            <Button size="sm" variant="outline" onclick={() => (open[id] = !open[id])} {...aria}>Actions</Button>
        {/snippet}
    </Dropdown>
{/snippet}

{#snippet trap(id: string, body: import("svelte").Snippet)}
    <section class="trap" data-testid="trap-{id}">
        {@render body()}
    </section>
    <div class="cover" data-testid="cover-{id}">A later sibling</div>
{/snippet}

{#snippet dropdownBody()}{@render menu("page")}{/snippet}
{#snippet selectBody()}<Select label="City" options={cities} />{/snippet}
{#snippet comboboxBody()}<Combobox label="Town" search={search} debounce={0} />{/snippet}
{#snippet multiBody()}<MultiSelect label="Cities" options={cities} bind:value={chosen} />{/snippet}
{#snippet colorBody()}<div class="flex justify-end"><div class="w-72"><ColorPicker label="Colour" bind:value={color} /></div></div>{/snippet}
{#snippet tooltipBody()}
    <div class="flex h-full items-end">
        <Tooltip placement="bottom" content="A tooltip long enough to reach out of the box it is in and over the next one.">
            <Button size="sm" variant="outline">Hover me</Button>
        </Tooltip>
    </div>
{/snippet}
{#snippet navBody()}
    <NavigationMenu
        menuId="float-nav"
        ariaLabel="Lab menu"
        items={[
            {
                value: "teams",
                label: "Teams",
                content: [
                    { href: "#a", label: "All teams", description: "Everyone who has played this season." },
                    { href: "#b", label: "My team" },
                    { href: "#c", label: "Invitations" },
                ],
            },
        ]}
    />
{/snippet}

<main class="p-4">
    <h1 class="text-lg font-semibold text-headline">Float layer lab</h1>
    <!-- Room above, so any trap can be scrolled down to the bottom of the screen, for the flip. -->
    <div style="height: 100vh" aria-hidden="true"></div>

    <div class="mt-4 max-w-xs">
        {@render trap("dropdown", dropdownBody)}
        {@render trap("select", selectBody)}
        {@render trap("combobox", comboboxBody)}
        {@render trap("multi", multiBody)}
        {@render trap("color", colorBody)}
        {@render trap("nav", navBody)}
        {@render trap("tooltip", tooltipBody)}
    </div>

    <!-- The chips and the text field share the last row: five chips in a 430px box. -->
    <div class="mt-6" style="width: 430px" data-testid="chip-row">
        <MultiSelect label="Stack" options={tools} bind:value={chipValues} />
    </div>
    <!-- Nine chips in a 700px box: the same case, a row further down. -->
    <div class="mt-6" style="width: 700px" data-testid="chip-row-nine">
        <MultiSelect label="Whole stack" options={tools} bind:value={nineChips} />
    </div>

    <div class="mt-6">
        <Button size="sm" variant="secondary" onclick={() => (modalOpen = true)} data-testid="open-modal">
            Open the dialog
        </Button>
    </div>
    <Modal bind:isOpen={modalOpen} title="Panels in a dialog">
        <div data-testid="modal-body">
            {@render trap("modal-dropdown", modalDropdown)}
            {@render trap("modal-select", selectBody)}
            {@render trap("modal-combobox", comboboxBody)}
            {@render trap("modal-multi", modalMulti)}
        </div>
    </Modal>
    {#snippet modalDropdown()}{@render menu("modal")}{/snippet}
    {#snippet modalMulti()}<MultiSelect label="Cities" options={cities} bind:value={chosenInModal} />{/snippet}

    <!-- Overlays and toasts above an open menu, opened by script (a click on a
    page button would close the menu first). -->
    <div class="mt-6 flex flex-wrap gap-2" data-testid="stack">
        {@render menu("stack")}
        <button type="button" data-testid="open-stack-modal" onclick={() => (stackModal = true)}>Modal</button>
        <button type="button" data-testid="open-stack-drawer" onclick={() => (stackDrawer = true)}>Drawer</button>
        <button type="button" data-testid="open-stack-sheet" onclick={() => (stackSheet = true)}>Sheet</button>
        <button type="button" data-testid="push-toast" onclick={toast}>Toast</button>
        <button type="button" data-testid="open-menu-drawer" onclick={() => (menuDrawer = true)}>Drawer with a menu</button>
        <button type="button" data-testid="open-menu-sheet" onclick={() => (menuSheet = true)}>Sheet with a menu</button>
        <span data-testid="undone">{undone}</span>
    </div>
    <Modal bind:isOpen={stackModal} title="Over the menu"><p data-testid="stack-modal-body">Above the menu.</p></Modal>
    <Drawer bind:isOpen={stackDrawer} title="Over the menu"><p data-testid="stack-drawer-body">Above the menu.</p></Drawer>
    <BottomSheet bind:isOpen={stackSheet} title="Over the menu"><p data-testid="stack-sheet-body">Above the menu.</p></BottomSheet>
    <Drawer bind:isOpen={menuDrawer} title="A menu in a drawer">
        <div data-testid="drawer-menu">{@render menu("drawer")}</div>
    </Drawer>
    <BottomSheet bind:isOpen={menuSheet} title="A menu in a sheet">
        <div data-testid="sheet-menu">{@render menu("sheet")}</div>
    </BottomSheet>
    <Toaster />

    <!-- Room below, so any trap can be scrolled up to the top of the screen. -->
    <div style="height: 150vh" aria-hidden="true"></div>
</main>

<style>
    @keyframes trap-hold {
        from {
            transform: translateY(0);
        }
        to {
            transform: translateY(0) rotate(0deg);
        }
    }

    .trap {
        position: relative;
        height: 7.5rem;
        padding: 0.75rem;
        overflow: hidden;
        animation: trap-hold 4s linear infinite;
        border: 1px solid var(--color-border);
    }

    .cover {
        position: relative;
        height: 12rem;
        padding: 0.75rem;
        background: #c8ccd4;
        color: #222;
    }
</style>
