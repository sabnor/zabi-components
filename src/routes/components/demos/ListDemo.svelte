<script lang="ts">
    import Bell from "@lucide/svelte/icons/bell";
    import CreditCard from "@lucide/svelte/icons/credit-card";
    import Pencil from "@lucide/svelte/icons/pencil";
    import ReceiptText from "@lucide/svelte/icons/receipt-text";
    import Shield from "@lucide/svelte/icons/shield";
    import Trash2 from "@lucide/svelte/icons/trash-2";
    import Badge from "../../../components/atoms/Badge.svelte";
    import IconButton from "../../../components/atoms/IconButton.svelte";
    import Toggle from "../../../components/atoms/Toggle.svelte";
    import List from "../../../components/atoms/List.svelte";
    import { ListItem } from "../../../components/atoms/index.js";
    import type { ListItemData } from "../../../components/atoms/ListItem.svelte";
    import type { DemoRendererProps } from "./types";

    let { exampleIndex }: DemoRendererProps = $props();

    let opened = $state("nothing yet");

    const posts = [
        { id: "rent", label: "Rent", description: "Due on the 1st", href: "/components/List", amount: "9 500 kr" },
        { id: "power", label: "Electricity", description: "Due on the 15th", href: "/components/List", amount: "640 kr" },
    ];
    let paysWith = $state("nothing yet");
    const payItems: ListItemData[] = [
        { id: "card", label: "Card", description: "Visa ending in 4242", icon: CreditCard },
        { id: "invoice", label: "Invoice", description: "From the second order", icon: ReceiptText, unavailable: true },
    ];
    let paid = $state<string[]>(["rent"]);
    let removed = $state("nothing yet");
    /** Newest first. `by` is the person who wrote a note; what the system logged has none. */
    const log = [
        { id: "answer", title: "Offer accepted", date: "2026-12-18", day: "18 December", by: "" },
        { id: "call", title: "Called about the price", date: "2026-12-16", day: "16 December", by: "Mira", text: "They want to start in February." },
        { id: "sent", title: "Offer sent", date: "2026-12-12", day: "12 December", by: "" },
    ];
    let correcting = $state("");
    function togglePaid(id: string) {
        paid = paid.includes(id) ? paid.filter((item) => item !== id) : [...paid, id];
    }

    const basicItems: ListItemData[] = [
        { id: "notifications", label: "Notifications" },
        { id: "privacy", label: "Privacy" },
        { id: "language", label: "Language" },
    ];

    const iconMixItems: ListItemData[] = [
        {
            id: "notify",
            label: "Push notifications",
            description: "Alerts on this device",
            href: "/settings/notifications",
            icon: Bell,
        },
        {
            id: "security",
            label: "Security keys",
            description: "Passkeys and backup codes",
            href: "/settings/security",
            icon: Shield,
        },
        { id: "privacy", label: "Privacy", href: "/settings/privacy" },
    ];

    const avatarItems: ListItemData[] = [
        {
            id: "alex",
            label: "Alex Rivera",
            description: "Product design",
            href: "/people/alex",
            avatar:
                "https://api.dicebear.com/7.x/avataaars/svg?seed=Alex",
            avatarAlt: "",
        },
        {
            id: "sam",
            label: "Sam Lee",
            description: "Engineering",
            href: "/people/sam",
            avatar:
                "https://api.dicebear.com/7.x/avataaars/svg?seed=Sam",
            avatarAlt: "",
        },
    ];

    const accountItems: ListItemData[] = [
        {
            id: "profile",
            label: "Profile",
            description: "Photo, name, and contact details",
            href: "/settings/profile",
        },
        {
            id: "security",
            label: "Security",
            description: "Password, 2FA, and sessions",
            href: "/settings/security",
        },
    ];

    const planItem: ListItemData = {
        id: "team",
        label: "Team plan",
        description: "Shared workspace for up to 8 people",
    };

    const invoiceItem: ListItemData = {
        id: "inv-1042",
        label: "Invoice #1042",
        description: "Acme Corp · Net 30",
        href: "/billing/invoices/1042",
        icon: CreditCard,
    };

    const selectedChromeItems: ListItemData[] = [
        {
            id: "notify",
            label: "Notifications",
            icon: Bell,
            href: "/settings/notifications",
        },
        {
            id: "security",
            label: "Security",
            icon: Shield,
            href: "/settings/security",
        },
    ];

</script>

{#if exampleIndex === 0}
    <div class="w-full space-y-2">
        <div class="list-group">
            <List
                items={basicItems}
                aria-label="Quick settings"
                onclick={(item) => (opened = item.label)}
            />
        </div>
        <p class="text-sm text-description">
            Opened: <span data-testid="list-demo-opened">{opened}</span>
        </p>
    </div>
{:else if exampleIndex === 1}
    <div class="w-full">
        <div class="list-group">
            <List items={accountItems} aria-label="Account settings" />
        </div>
    </div>
{:else if exampleIndex === 2}
    <div class="w-full">
        <div class="list-group">
            <List items={iconMixItems} aria-label="Security and notifications" />
        </div>
    </div>
{:else if exampleIndex === 3}
    <div class="w-full">
        <div class="list-group">
            <List items={avatarItems} aria-label="People" />
        </div>
    </div>
{:else if exampleIndex === 4}
    <div class="w-full">
        <div class="list-group">
            <List items={selectedChromeItems} selectedId="security" aria-label="Settings sections" />
        </div>
    </div>
{:else if exampleIndex === 5}
    <ul class="list-group" role="list" aria-label="Plans">
        <li>
            <ListItem item={planItem}>
                {#snippet trailing()}
                    <Badge variant="success" text="Current" />
                {/snippet}
            </ListItem>
        </li>
    </ul>
{:else if exampleIndex === 6}
    <ul class="list-group" role="list" aria-label="Recent invoices">
        <li>
            <ListItem item={invoiceItem}>
                {#snippet trailing()}
                    <span class="text-sm font-medium tabular-nums text-headline"
                        >$240.00</span
                    >
                {/snippet}
            </ListItem>
        </li>
    </ul>
{:else if exampleIndex === 7}
    <div class="w-full space-y-3">
        <p class="text-body">What we know about you, and who can see it.</p>
        <List items={accountItems} flush aria-label="Account settings, flush" />
    </div>
{:else if exampleIndex === 8}
    <ul class="list-group" role="list" aria-label="Messages">
      <li>
        <ListItem item={{ id: "mira", label: "Mira", href: "#mira" }}>
          {#snippet labelContent()}
            <bdi translate="no">Mira</bdi> <span class="font-normal text-description">sent a photo</span>
          {/snippet}
          {#snippet descriptionContent()}
            <strong class="font-semibold text-headline">New</strong> · <time datetime="2026-12-24T18:05">24 December</time>
          {/snippet}
        </ListItem>
      </li>
    </ul>
{:else if exampleIndex === 9}
    <div class="w-full space-y-2" data-testid="list-demo-unavailable">
        <div class="list-group">
            <List items={payItems} aria-label="Ways to pay" onclick={(item) => (paysWith = item.label)} />
        </div>
        <p class="text-sm text-description">Pays with: {paysWith}</p>
    </div>
{:else if exampleIndex === 10}
    <!-- A row that opens something, with two controls of its own beside it.
    They are next to the row's link, not inside it: a control inside a link
    or a button is not valid, and a press on it would also open the row. -->
    <div class="w-full space-y-2">
        <ul class="list-group" role="list" aria-label="Budget posts">
            {#each posts as post (post.id)}
                <li>
                    <ListItem item={post}>
                        {#snippet trailing()}
                            <span class="text-sm font-medium tabular-nums text-headline">{post.amount}</span>
                        {/snippet}
                        {#snippet actions()}
                            <Toggle
                                checked={paid.includes(post.id)}
                                onchange={() => togglePaid(post.id)}
                                aria-label={`${post.label} paid`}
                            />
                            <IconButton
                                label={`Remove ${post.label}`}
                                variant="ghost"
                                size="sm"
                                onclick={() => (removed = post.label)}
                            >
                                <Trash2 size={16} aria-hidden="true" />
                            </IconButton>
                        {/snippet}
                    </ListItem>
                </li>
            {/each}
        </ul>
        <p class="text-sm text-description">
            Paid: <span data-testid="list-demo-paid">{paid.length}</span> of {posts.length}. Last removed:
            <span data-testid="list-demo-removed">{removed}</span>
        </p>
    </div>
{:else if exampleIndex === 11}
    <div class="w-full" data-testid="list-demo-log">
        <ol role="list" aria-label="What has happened" class="m-0 list-none p-0">
            {#each log as entry, index (entry.id)}
                <li class="flex gap-3">
                    <!-- A filled circle or an open square, both drawn by a border: a background is not drawn in forced colours. -->
                    <span class="flex w-3 shrink-0 flex-col items-center gap-1 pt-1" aria-hidden="true">
                        <span class={["size-3 shrink-0", entry.by ? "rounded-xs border-2 border-body" : "rounded-full border-[0.375rem] border-description"]}></span>
                        {#if index < log.length - 1}<span class="flex-1 border-s border-border"></span>{/if}
                    </span>
                    <div class="flex min-w-0 flex-1 flex-wrap items-start gap-x-2 pb-6">
                        <div class="min-w-0 flex-[1_1_8rem] text-sm wrap-break-word">
                            <p class="font-medium text-headline">{entry.title}</p>
                            <p class="text-description">
                                <time datetime={entry.date}>{entry.day}</time> · {entry.by ? `Note by ${entry.by}` : "Logged automatically"}
                            </p>
                            {#if entry.text}<p class="mt-1 text-body">{entry.text}</p>{/if}
                        </div>
                        <IconButton label={`Correct the date of ${entry.title}`} variant="ghost" size="sm" onclick={() => (correcting = entry.title)}>
                            <Pencil size={16} aria-hidden="true" />
                        </IconButton>
                    </div>
                </li>
            {/each}
        </ol>
        <p class="text-sm text-description" role="status">{correcting ? `Correct the date of: ${correcting}` : ""}</p>
    </div>
{/if}
