<script lang="ts">
    import Bell from "@lucide/svelte/icons/bell";
    import House from "@lucide/svelte/icons/house";
    import Trophy from "@lucide/svelte/icons/trophy";
    import AppBar from "../../../components/molecules/AppBar.svelte";
    import List from "../../../components/atoms/List.svelte";
    import ListItem from "../../../components/atoms/ListItem.svelte";
    import BottomTabBar from "../../../components/molecules/BottomTabBar.svelte";

    /** Phone pieces with a look of their own, for playwright/phone-bars.spec.ts. */
    const tabs = [
        { href: "/chaos-lab/phone-bars", label: "Home", icon: House },
        { href: "/chaos-lab/phone-bars/quiz", label: "Quiz", icon: Trophy },
        { href: "/chaos-lab/phone-bars/inbox", label: "Inbox", icon: Bell, badge: 3 },
    ];
    const more = { label: "More", icon: Trophy, active: true, onclick: () => {} };

    const corners = [
        { id: "default", style: "" },
        { id: "square", style: "--zabi-tabbar-pill-radius: 0px; --zabi-tabbar-radius: 0px;" },
        { id: "soft", style: "--zabi-tabbar-pill-radius: 6px; --zabi-tabbar-radius: 10px;" },
    ];

    /** Its icon in another colour than the label, and no fades: `--duration-base` on the bar itself. */
    const iconLook = "--zabi-tabbar-active-icon-color: rgb(180, 20, 90); --duration-base: 0s;";
    let tab = $state("/chaos-lab/phone-bars");
    let moreActive = $state(false);

    /** The tabs are links; this page has nowhere for them to go. */
    function pick(event: MouseEvent) {
        const link = (event.target as Element).closest("a");
        if (!link) return;
        event.preventDefault();
        tab = link.getAttribute("href")!;
        moreActive = false;
    }

    const rows = [
        { id: "a", label: "Rent", description: "Due on the 1st" },
        { id: "b", label: "Electricity", description: "Due on the 15th" },
    ];
    const links = rows.map((row) => ({ ...row, href: `#${row.id}` }));

    const backs = [
        { id: "plain", title: "Round 3", backText: undefined },
        { id: "text", title: "Round 3", backText: "Quizzes" },
        { id: "long", title: "Round 3 of the autumn league", backText: "Everything from yesterday" },
    ];
</script>

<svelte:head>
    <title>Phone bars lab</title>
    <meta name="robots" content="noindex" />
</svelte:head>

<main class="flex flex-col gap-4 p-4">
    {#each corners as { id, style } (id)}
        <div class="flex flex-col gap-4" {style} data-testid="corners-{id}">
            <BottomTabBar position="static" label="Docked {id}" active="/chaos-lab/phone-bars" items={tabs} {more} />
            <BottomTabBar position="static" floating label="Floating {id}" active="/chaos-lab/phone-bars" items={tabs} {more} />
        </div>
    {/each}

    {#each ["", iconLook] as style (style)}
        <div data-testid={style ? "icon-own" : "icon-default"}>
            <BottomTabBar
                position="static"
                label={style ? "Own icon colour" : "Default icon colour"}
                active={moreActive ? "/none" : tab}
                items={tabs}
                more={{ label: "More", icon: Trophy, active: moreActive, onclick: () => (moreActive = true) }}
                onclick={pick}
                {style}
            />
        </div>
    {/each}

    {#each [true, false] as flush (flush)}
        <section class="flex flex-col gap-4" data-testid={flush ? "rows-flush" : "rows-default"}>
            <p class="text-sm text-body" data-testid="text">Text of the page.</p>
            <div data-testid="links"><List items={links} aria-label="Links" {flush} /></div>
            <div data-testid="buttons"><List items={rows} aria-label="Buttons" {flush} onclick={() => {}} /></div>
            <div data-testid="plain"><List items={rows} aria-label="Plain" {flush} /></div>
            <ul class="list-dividers m-0 list-none space-y-1 p-0" role="list" aria-label="Actions" data-testid="actions">
                {#each links as item (item.id)}
                    <li>
                        <ListItem {item} {flush}>
                            {#snippet actions()}
                                <button type="button" aria-label="Remove {item.label}">Remove</button>
                            {/snippet}
                        </ListItem>
                    </li>
                {/each}
            </ul>
        </section>
    {/each}
</main>

<!-- What clips a ring that is drawn outside a row that fills it. -->
<div class="overflow-x-hidden" data-testid="clipped"><List items={links} aria-label="Clipped" flush /></div>

{#each backs as { id, title, backText } (id)}
    <AppBar {title} headingLevel={2} position="static" backHref="#back" {backText} data-testid="back-{id}">
        {#snippet actions()}
            <button type="button" class="size-12" aria-label="Share {id}">S</button>
        {/snippet}
    </AppBar>
{/each}
