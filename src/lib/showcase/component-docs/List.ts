import type { ComponentDoc } from "../../../types/page.types";
import { componentsCatalog } from "../components-catalog";
import { makeDoc, demoId } from "./_shared";

const props = componentsCatalog.atoms.find((c) => c.name === "List")!.props;

export const doc: ComponentDoc = makeDoc({
    name: "List",
    category: "atoms",
    description:
        "Maps an items array to a semantic ul of rows. Compose ListItem inside your own ul when rows need trailing badges, amounts or controls.",
    defaultExample: {
        title: "Minimal rows",
        description:
            "Each item needs id and label. A row is a link with href, a button when the list has onclick, and plain content when it has neither.",
        demoId: demoId("List", "default"),
        code: `<script lang="ts">
  const items = [
    { id: "notifications", label: "Notifications" },
    { id: "privacy", label: "Privacy" },
    { id: "language", label: "Language" },
  ];
</script>

<div class="list-group">
  <List items={items} aria-label="Quick settings" onclick={(item) => open(item.id)} />
</div>`,
    },
    examples: [
        {
            title: "Helper line under the label",
            description:
                "Optional description renders as muted text beneath the title.",
            demoId: demoId("List", "withDescription"),
            code: `<script lang="ts">
  const items = [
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
</script>

<div class="list-group">
  <List items={items} aria-label="Account settings" />
</div>`,
        },
        {
            title: "Leading icons",
            description:
                "Pass a Lucide icon on rows that need one; omit it where plain text is enough.",
            demoId: demoId("List", "leadingIcon"),
            code: `<script lang="ts">
  import Bell from "@lucide/svelte/icons/bell";
  import Shield from "@lucide/svelte/icons/shield";

  const items = [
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
</script>

<div class="list-group">
  <List items={items} aria-label="Security and notifications" />
</div>`,
        },
        {
            title: "Leading avatars",
            description:
                "avatar is an image URL. Set avatarAlt for meaningful photos; use \"\" when decorative. Avatar wins over icon if both are set. For an inline SVG that reads the page's tokens, pass avatarPicture (a snippet) instead of an address; it wins over avatar.",
            demoId: demoId("List", "leadingAvatar"),
            code: `<script lang="ts">
  const items = [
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
</script>

<div class="list-group">
  <List items={items} aria-label="People" />
</div>`,
        },
        {
            title: "Active row and list chrome",
            description:
                "selectedId marks the current row. Wrap the list in list-group for border, padding, and surface styling.",
            demoId: demoId("List", "selectedAndChrome"),
            code: `<script lang="ts">
  import Bell from "@lucide/svelte/icons/bell";
  import Shield from "@lucide/svelte/icons/shield";

  const items = [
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

<div class="list-group">
  <List
    items={items}
    selectedId="security"
    aria-label="Settings sections"
  />
</div>`,
        },
        {
            title: "Trailing slot (manual ListItem)",
            description:
                "ListItemData has no trailing slot. Compose your own <ul> and pass the trailing snippet on ListItem for badges, status, or short meta. This row has no href and no onclick, so it is plain content: not a button, and no arrow.",
            demoId: demoId("List", "trailing"),
            code: `<script lang="ts">
  import { Badge, ListItem } from "zabi-components/atoms";

  const item = {
    id: "team",
    label: "Team plan",
    description: "Shared workspace for 8 people",
  };
</script>

<ul class="list-group" role="list" aria-label="Plans">
  <li>
    <ListItem item={item}>
      {#snippet trailing()}
        <Badge variant="success" text="Current" />
      {/snippet}
    </ListItem>
  </li>
</ul>`,
        },
        {
            title: "Item fields + trailing snippet",
            description:
                "Set icon on the item; add currency, totals, or labels in trailing only.",
            demoId: demoId("List", "combined"),
            code: `<script lang="ts">
  import CreditCard from "@lucide/svelte/icons/credit-card";
  import { ListItem } from "zabi-components/atoms";

  const invoice = {
    id: "inv-1042",
    label: "Invoice #1042",
    description: "Acme Corp · Net 30",
    href: "/billing/invoices/1042",
    icon: CreditCard,
  };
</script>

<ul class="list-group" role="list" aria-label="Recent invoices">
  <li>
    <ListItem item={invoice}>
      {#snippet trailing()}
        <span class="text-sm font-medium tabular-nums text-headline">$240.00</span>
      {/snippet}
    </ListItem>
  </li>
</ul>`,
        },
        {
            title: "In line with the page's text",
            description:
                "flush takes away the padding at the sides and the rounded corners, so the rows start and end where the text around them does and the dividers are as wide. For a list straight on the page, not inside list-group. ListItem has the same prop.",
            demoId: demoId("List", "flush"),
            code: `<h2>Account</h2>
<p>What we know about you, and who can see it.</p>

<List items={items} flush aria-label="Account settings" />`,
        },
        {
            title: "More than plain text in a row",
            description:
                "ListItem takes labelContent and descriptionContent, drawn in place of the item's label and description in the same style. Their text is part of the row's accessible name. They are inside the row's link or button, so use inline elements and put links and controls in actions.",
            demoId: demoId("List", "content"),
            code: `<ul class="list-group" role="list" aria-label="Messages">
  <li>
    <ListItem item={{ id: "mira", label: "Mira", href: "/messages/mira" }}>
      {#snippet labelContent()}
        <bdi translate="no">Mira</bdi> <span class="font-normal text-description">sent a photo</span>
      {/snippet}
      {#snippet descriptionContent()}
        <strong class="font-semibold text-headline">New</strong> · <time datetime="2026-12-24T18:05">24 December</time>
      {/snippet}
    </ListItem>
  </li>
</ul>`,
        },
        {
            title: "A row that cannot be used now",
            description:
                "unavailable on an item refuses a press, but the row keeps focus and its place in the Tab order, so the reason in its description can be read. The label is dimmed and the description is not. disabled takes the row out of the Tab order.",
            demoId: demoId("List", "unavailable"),
            code: `<div class="list-group">
  <List
    items={[
      { id: "card", label: "Card", description: "Visa ending in 4242" },
      { id: "invoice", label: "Invoice", description: "From the second order", unavailable: true },
    ]}
    aria-label="Ways to pay"
    onclick={(item) => choose(item.id)}
  />
</div>`,
        },
    ],
    props,
    guidelines: {
        whenToUse: [
            "Use List when each row is a simple `ListItemData` shape—settings lists, section navigation, lightweight directories.",
            "Use ListItem inside your own `<ul>` when you need trailing snippets, bespoke markup, or controls that do not belong on the shared data type.",
            "Use `selectedId` with linked rows to reflect the current route or active section.",
            "Wrap lists in `list-group` (or `class` on List) when you want grouped chrome.",
            "Use `flush` when the list stands straight on the page and its rows should line up with the text around it.",
            "Use `unavailable` on an item that cannot be used now, with the reason in its `description`. Use `disabled` for one nobody has to find.",
        ],
        whenToAvoid: [
            "Avoid long paragraphs in `description`; keep helper lines short so rows stay scannable.",
            "Avoid cramming complex interactions into a row—prefer a sheet or full screen when the pattern outgrows a list row.",
        ],
    },
});
