<script lang="ts">
    import { onMount } from "svelte";
    import Bell from "@lucide/svelte/icons/bell";
    import Search from "@lucide/svelte/icons/search";
    import Share2 from "@lucide/svelte/icons/share-2";
    import Star from "@lucide/svelte/icons/star";
    import Badge from "../../../components/atoms/Badge.svelte";
    import Button from "../../../components/atoms/Button.svelte";
    import ActionPanel from "../../../components/atoms/ActionPanel.svelte";
    import Chip from "../../../components/atoms/Chip.svelte";
    import CodeField from "../../../components/atoms/CodeField.svelte";
    import IconButton from "../../../components/atoms/IconButton.svelte";
    import Rating from "../../../components/atoms/Rating.svelte";
    import Alert from "../../../components/molecules/Alert.svelte";
    import AppBar from "../../../components/molecules/AppBar.svelte";
    import AvatarGroup from "../../../components/molecules/AvatarGroup.svelte";
    import Breadcrumbs from "../../../components/molecules/Breadcrumbs.svelte";
    import ChipGroup from "../../../components/molecules/ChipGroup.svelte";
    import DateRangeField from "../../../components/molecules/DateRangeField.svelte";
    import EmptyState from "../../../components/molecules/EmptyState.svelte";
    import Header from "../../../components/molecules/Header.svelte";
    import LineChart from "../../../components/molecules/LineChart.svelte";
    import MultiSelect from "../../../components/molecules/MultiSelect.svelte";
    import Pagination from "../../../components/molecules/Pagination.svelte";
    import SidebarBrandHeader from "../../../components/molecules/SidebarBrandHeader.svelte";
    import SidebarFooter from "../../../components/molecules/SidebarFooter.svelte";
    import Stepper from "../../../components/molecules/Stepper.svelte";
    import StickyActionBar from "../../../components/molecules/StickyActionBar.svelte";
    import TableBulkBar from "../../../components/molecules/TableBulkBar.svelte";
    import Tabs from "../../../components/molecules/Tabs.svelte";
    import UnsavedChangesBar from "../../../components/molecules/UnsavedChangesBar.svelte";
    import SidebarNavigation from "../../../components/organisms/SidebarNavigation.svelte";
    import SidebarPanel from "../../../components/organisms/SidebarPanel.svelte";
    import TopNavbar from "../../../components/organisms/TopNavbar.svelte";
    import House from "@lucide/svelte/icons/house";

    /**
     * Components with the content counts real apps give them: many chips,
     * avatars, crumbs, pages, actions; long Swedish words; one RTL copy.
     * Each fixture fills the width of the page and nothing else, so the
     * viewport width is the container width. For
     * playwright/layout-stress.spec.ts, which sets the viewport to each width
     * and runs the layout probe (playwright/helpers/layout-probe.ts) over
     * every `[data-stress]` section: a sibling stranded on a line of its own,
     * sideways overflow, and text cut off with no way to read it.
     */

    const cities = [
        { value: "stockholm", label: "Stockholm" },
        { value: "goteborg", label: "Göteborg" },
        { value: "malmo", label: "Malmö" },
        { value: "uppsala", label: "Uppsala" },
        { value: "vasteras", label: "Västerås" },
        { value: "orebro", label: "Örebro" },
        { value: "linkoping", label: "Linköping" },
        { value: "helsingborg", label: "Helsingborg" },
        { value: "jonkoping", label: "Jönköping" },
        { value: "norrkoping", label: "Norrköping" },
        { value: "umea", label: "Umeå" },
    ];
    let fiveCities = $state(["umea", "uppsala", "goteborg", "vasteras", "stockholm"]);
    let nineCities = $state(["stockholm", "goteborg", "malmo", "uppsala", "vasteras", "orebro", "linkoping", "helsingborg", "jonkoping"]);

    const filters = [
        "Alla",
        "Whisky",
        "Rom",
        "Gin",
        "Konjak",
        "Single malt",
        "Blended",
        "Torvrökt",
        "Sherryfat",
        "Ekfatslagrad",
        "Under 500 kr",
        "Nyheter",
        "Arbetsmiljöverksinspektionsrapporten från lagerlokalen",
    ];

    const people = [
        "Anna Lindqvist",
        "Björn Åkesson",
        "Cecilia Öberg",
        "David Nilsson",
        "Elin Sjöberg",
        "Fredrik Holm",
        "Greta Ekström",
        "Hampus Berg",
        "Ida Wallin",
        "Johan Lund",
        "Karin Strand",
        "Lars Hedlund",
    ].map((name) => ({ name }));

    const crumbs = [
        { label: "Start", href: "/" },
        { label: "Destillerier", href: "/d" },
        { label: "Skottland", href: "/d/s" },
        { label: "Speyside och Highlands", href: "/d/s/sh" },
        { label: "Glenfiddich Warehouse", href: "/d/s/sh/g" },
        { label: "Provningsanteckningar", href: "/d/s/sh/g/p" },
        { label: "Arbetsmiljöverksinspektionsrapporten för lagerlokalen" },
    ];

    const tabs = [
        { id: "oversikt", label: "Översikt" },
        { id: "besok", label: "Besök" },
        { id: "betyg", label: "Betyg och omdömen" },
        { id: "bilder", label: "Bilder" },
        { id: "statistik", label: "Statistik" },
        { id: "medlemmar", label: "Medlemmar" },
        { id: "installningar", label: "Inställningar" },
        { id: "historik", label: "Historik" },
    ];

    const steps = ["Uppgifter", "Leveransadress", "Betalningsuppgifter", "Granska beställning", "Bekräftelse", "Klart"];

    const series = [
        "Glenfiddich",
        "Macallan",
        "Laphroaig",
        "Ardbeg",
        "Highland Park",
        "Talisker",
        "Lagavulin",
        "Springbank",
    ].map((name, index) => ({ name, points: [3, 5, 4, 6, 5, 7].map((value) => value + index) }));

    let hydrated = $state(false);
    onMount(() => {
        hydrated = true;
    });
</script>

<svelte:head>
    <title>Layout stress lab</title>
    <meta name="robots" content="noindex" />
</svelte:head>

<main class="space-y-10 pb-[160px]">
    {#if hydrated}
        <span data-testid="stress-hydrated" aria-hidden="true" hidden></span>
    {/if}
    <h1 class="text-lg font-semibold text-headline">Layout stress lab</h1>

    <section data-stress="multiselect-5" aria-label="MultiSelect with five chips">
        <MultiSelect label="Orter" options={cities} bind:value={fiveCities} placeholder="Sök orter" />
    </section>

    <section data-stress="multiselect-9" aria-label="MultiSelect with nine chips">
        <MultiSelect label="Orter" options={cities} bind:value={nineCities} placeholder="Sök orter" />
    </section>

    <section data-stress="chipgroup-12" aria-label="ChipGroup with twelve chips">
        <ChipGroup label="Filter" type="checkbox" value={["Alla"]}>
            {#each filters as filter (filter)}
                <Chip value={filter}>{filter}</Chip>
            {/each}
        </ChipGroup>
    </section>

    <section data-stress="chipgroup-subgroups" aria-label="ChipGroup with subgroups">
        <ChipGroup label="Filter" type="checkbox">
            <ChipGroup label="Sort">
                {#each filters.slice(1, 6) as filter (filter)}
                    <Chip value={filter}>{filter}</Chip>
                {/each}
            </ChipGroup>
            <ChipGroup label="Fat">
                {#each filters.slice(6, 10) as filter (filter)}
                    <Chip value={filter}>{filter}</Chip>
                {/each}
            </ChipGroup>
        </ChipGroup>
    </section>

    <section data-stress="bulkbar-4" aria-label="TableBulkBar with four actions">
        <TableBulkBar count={12}>
            {#snippet actions()}
                <Button size="sm" variant="outline">Exportera</Button>
                <Button size="sm" variant="outline">Arkivera</Button>
                <Button size="sm" variant="outline">Flytta till mapp</Button>
                <Button size="sm" variant="danger">Ta bort</Button>
            {/snippet}
        </TableBulkBar>
    </section>

    <section data-stress="bulkbar-rtl" aria-label="TableBulkBar right to left" dir="rtl">
        <TableBulkBar count={3}>
            {#snippet actions()}
                <Button size="sm" variant="outline">تصدير</Button>
                <Button size="sm" variant="outline">أرشفة</Button>
                <Button size="sm" variant="danger">حذف</Button>
            {/snippet}
        </TableBulkBar>
    </section>

    <section data-stress="unsaved-actions" aria-label="UnsavedChangesBar with an extra action">
        <UnsavedChangesBar
            dirty
            position="top"
            message="Du har osparade ändringar i provningsanteckningarna"
            saveLabel="Spara ändringar"
            discardLabel="Ignorera"
        >
            {#snippet actions()}
                <Button variant="outline">Förhandsgranska</Button>
            {/snippet}
        </UnsavedChangesBar>
    </section>

    <section data-stress="pagination-50" aria-label="Pagination with fifty pages">
        <Pagination pageCount={50} page={25} />
    </section>

    <section data-stress="pagination-50-siblings" aria-label="Pagination with two siblings">
        <Pagination pageCount={50} page={25} siblings={2} />
    </section>

    <section data-stress="breadcrumbs-7" aria-label="Breadcrumbs with seven levels">
        <Breadcrumbs items={crumbs} />
    </section>

    <section data-stress="avatars-12" aria-label="AvatarGroup with twelve people">
        <AvatarGroup people={people} max={12} size="lg" />
    </section>

    <section data-stress="tabs-8" aria-label="Tabs with eight tabs">
        <Tabs tabs={tabs} activeTab="oversikt" />
    </section>

    <section data-stress="appbar-actions" aria-label="AppBar with a long title and four actions">
        <AppBar title="Arbetsmiljöverksinspektionsrapporten" backHref="/chaos-lab" position="static">
            {#snippet actions()}
                <IconButton variant="ghost" label="Sök"><Search size={20} /></IconButton>
                <IconButton variant="ghost" label="Aviseringar"><Bell size={20} /></IconButton>
                <IconButton variant="ghost" label="Favorit"><Star size={20} /></IconButton>
                <IconButton variant="ghost" label="Dela"><Share2 size={20} /></IconButton>
            {/snippet}
        </AppBar>
    </section>

    <section data-stress="emptystate-3" aria-label="EmptyState with three actions">
        <EmptyState title="Inga besök ännu" description="Logga ditt första besök på ett destilleri för att se statistik här.">
            {#snippet action()}
                <Button>Logga ett besök</Button>
                <Button variant="outline">Importera från fil</Button>
                <Button variant="ghost">Läs mer</Button>
            {/snippet}
        </EmptyState>
    </section>

    <section data-stress="sticky-4" aria-label="StickyActionBar with four actions">
        <StickyActionBar>
            <Button variant="ghost">Avbryt</Button>
            <Button variant="outline">Spara utkast</Button>
            <Button variant="outline">Förhandsgranska</Button>
            <Button>Publicera</Button>
        </StickyActionBar>
    </section>

    <section data-stress="header-variants" aria-label="Catalog header with many variants">
        <Header
            title="MultiSelect"
            description="Choose several options from a list."
            category="molecules"
            variantsStates={["default", "disabled", "readonly", "required", "error", "max reached", "Swedish", "small", "large", "touch"]}
        />
    </section>

    <section data-stress="rating-10" aria-label="Rating with ten stars and a value">
        <Rating label="Betyg" max={10} value={7} showValue size="lg" />
    </section>

    <section data-stress="codefield-8" aria-label="CodeField with eight digits in groups">
        <CodeField label="Engångskod" length={8} groups={[4, 4]} />
    </section>

    <section data-stress="daterange" aria-label="DateRangeField">
        <DateRangeField label="Resans datum" start="2026-07-01" end="2026-07-14" />
    </section>

    <section data-stress="stepper-6" aria-label="Stepper with six long steps">
        <Stepper steps={steps} current={2} />
    </section>

    <section data-stress="linechart-8" aria-label="LineChart with eight series">
        <LineChart label="Betyg per destilleri" series={series} xLabels={["jan", "feb", "mar", "apr", "maj", "jun"]} />
    </section>

    <section data-stress="badges-long" aria-label="Badges with long words">
        <div class="flex flex-wrap gap-2">
            <Badge text="Arbetsmiljöverksinspektionsrapporten" />
            <Badge variant="info" text="Ny" />
            <Badge variant="success" text="Godkänd" />
        </div>
    </section>

    <section data-stress="alert-long" aria-label="Alert with a long title">
        <Alert
            variant="warning"
            closable
            title="Arbetsmiljöverksinspektionsrapporten är försenad"
            message="Rapporten för lagerlokalen kommer senast på fredag. Kontakta Arbetsmiljöverket om du har frågor."
        />
    </section>

    <!-- Static places that cut text with an ellipsis, from the audit's
    static pass: each with a label too long for the room it has, in the
    width a sidebar has (16rem) or the width of the page. -->
    <section data-stress="sidebar-brand-long" aria-label="SidebarBrandHeader with a long name">
        <div class="w-64 max-w-full">
            <SidebarBrandHeader brandName="Arbetsmiljöverkets inspektionsportal" />
        </div>
    </section>

    <section data-stress="sidebar-footer-long" aria-label="SidebarFooter with a long name and address">
        <div class="w-64 max-w-full">
            <SidebarFooter
                collapsed={false}
                profileName="Margareta Johansson-Lindqvist"
                profileEmail="margareta.johansson-lindqvist@arbetsmiljoverket.se"
            />
        </div>
    </section>

    <section data-stress="sidebar-panel-long" aria-label="SidebarPanel with long labels">
        <SidebarPanel
            title="Projektväljare för arbetsmiljöinspektioner"
            subtitle="Sök och byt mellan projekt"
            searchPlaceholder="Sök projekt"
            aria-label="Projektväljare"
            widthClass="w-full min-w-0 max-w-xs"
            items={[
                { id: "a", label: "Arbetsmiljöverksinspektionsrapporten", description: "Lagerlokalen i Västerås, andra våningen, norra flygeln" },
                { id: "b", label: "Kort", description: "Ett" },
            ]}
            selectedItemId="a"
        />
    </section>

    <section data-stress="sidebar-search-long" aria-label="SidebarNavigation with a long search placeholder">
        <SidebarNavigation
            profileName="Zabi"
            profileEmail="hello@zabi.dev"
            profileInitials="ZA"
            mode="expanded"
            searchMode="button"
            searchPlaceholder="Sök bland arbetsmiljöverksinspektionsrapporterna"
            items={[{ id: "start", label: "Startsida", href: "/chaos-lab", icon: House }]}
            currentPath="/chaos-lab"
        />
    </section>

    <section data-stress="actionpanel-long" aria-label="ActionPanel with a long title and description">
        <ActionPanel
            title="Webhooks för arbetsmiljöverksinspektionsrapporterna"
            description="Skicka händelser till din server när en inspektionsrapport skapas, ändras eller arkiveras, med fullständiga uppgifter om lagerlokalen, inspektören och de åtgärder som krävs."
            href="/chaos-lab"
            badgeText="Ny"
        />
    </section>

    <section data-stress="topnavbar-long" aria-label="TopNavbar with a long brand">
        <TopNavbar
            brand="Arbetsmiljöverkets inspektionsportal för lagerlokaler"
            brandHref="/chaos-lab"
            showThemeToggle={false}
            items={[{ label: "Start", href: "/chaos-lab" }, { label: "Rapporter", href: "/chaos-lab/layout-stress" }]}
        />
    </section>
</main>
