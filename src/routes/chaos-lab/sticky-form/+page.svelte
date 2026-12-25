<script lang="ts">
    import { page } from "$app/state";
    import Bell from "@lucide/svelte/icons/bell";
    import House from "@lucide/svelte/icons/house";
    import Trophy from "@lucide/svelte/icons/trophy";
    import Button from "../../../components/atoms/Button.svelte";
    import Input from "../../../components/atoms/Input.svelte";
    import AppShell from "../../../components/organisms/AppShell.svelte";
    import BottomSheet from "../../../components/molecules/BottomSheet.svelte";
    import BottomTabBar from "../../../components/molecules/BottomTabBar.svelte";
    import StickyActionBar from "../../../components/molecules/StickyActionBar.svelte";

    /**
     * A form that scrolls with the page, and its StickyActionBar, for
     * playwright/sticky-form.spec.ts. `?box` puts the form in a scrolling box
     * of its own, on a page that scrolls too, `?shell` in an AppShell, and
     * `?short` makes it shorter than the screen. `?tabs` puts a fixed
     * BottomTabBar over the page with no AppShell: `floating`, `phone` (not
     * rendered from 768px), `late` (it comes when asked for) or anything else;
     * `?tabs&off` leaves `aboveTabBar` out.
     */
    const inBox = $derived(page.url.searchParams.has("box"));
    const inShell = $derived(page.url.searchParams.has("shell"));
    const short = $derived(page.url.searchParams.has("short"));
    const tabs = $derived(page.url.searchParams.get("tabs"));
    const aboveTabBar = $derived(tabs !== null && !page.url.searchParams.has("off"));
    let away = $state(false);
    let late = $state(false);
    let sheetOpen = $state(false);
    const items = [
        { href: "/chaos-lab/sticky-form", label: "Home", icon: House },
        { href: "/chaos-lab/sticky-form/quiz", label: "Quiz", icon: Trophy },
        { href: "/chaos-lab/sticky-form/inbox", label: "Inbox", icon: Bell },
    ];
    const fields = $derived(Array.from({ length: short ? 5 : 14 }, (_, index) => index + 1));
</script>

<svelte:head>
    <title>Sticky form lab</title>
    <meta name="robots" content="noindex" />
</svelte:head>

{#snippet form()}
    <form class={["flex flex-col", short && "min-h-[calc(100dvh-4rem)]"]} data-testid="form">
        <div class="space-y-4 p-4">
            {#each fields as field (field)}
                <Input id="field-{field}" label="Field {field}" />
            {/each}
        </div>
        <StickyActionBar label="Form" {aboveTabBar}>
            <Button size="lg" fullWidth>Save</Button>
        </StickyActionBar>
    </form>
{/snippet}

{#if inBox}
    <div class="h-[500px] overflow-y-auto border border-border" data-testid="box">
        {@render form()}
    </div>
    <div class="h-[1200px]"></div>
{:else if inShell}
    <div class="fixed inset-0 z-modal"><AppShell contentElement="div">{@render form()}</AppShell></div>
{:else if tabs !== null}
    <div class="flex flex-wrap gap-2 p-4">
        <Button variant="secondary" text="Hide or show the tabs" onclick={() => (away = !away)} />
        <Button variant="secondary" text="Add or remove the tabs" onclick={() => (late = !late)} />
        <Button variant="secondary" text="Open the sheet" onclick={() => (sheetOpen = true)} />
    </div>
    <!-- The padding a page with a fixed tab bar gives itself. -->
    <div class="pb-[calc(64px+env(safe-area-inset-bottom))]">{@render form()}</div>
    {#if tabs !== "late" || late}
        <BottomTabBar
            {items}
            active="/chaos-lab/sticky-form"
            floating={tabs === "floating"}
            class={[
                "transition-transform duration-300 motion-reduce:transition-none",
                away && "translate-y-full",
                tabs === "phone" && "md:hidden",
            ]
                .filter(Boolean)
                .join(" ")}
        />
    {/if}
    <BottomSheet bind:open={sheetOpen} title="A sheet over the tabs">
        <form class="flex flex-col" data-testid="sheet-form">
            {#each fields as field (field)}
                <Input id="sheet-field-{field}" label="Sheet field {field}" />
            {/each}
            <StickyActionBar label="Sheet form" class="-mx-4" aboveTabBar>
                <Button size="lg" fullWidth>Save the sheet</Button>
            </StickyActionBar>
        </form>
    </BottomSheet>
{:else}
    {@render form()}
{/if}
