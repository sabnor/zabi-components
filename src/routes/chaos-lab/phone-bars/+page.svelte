<script lang="ts">
    import Bell from "@lucide/svelte/icons/bell";
    import House from "@lucide/svelte/icons/house";
    import Trophy from "@lucide/svelte/icons/trophy";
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
</main>
