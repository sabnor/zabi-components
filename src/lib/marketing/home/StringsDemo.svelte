<script lang="ts">
    import Card from "../../../components/atoms/Card.svelte";
    import Select from "../../../components/atoms/Select.svelte";
    import ZabiStringsProvider from "../../../components/atoms/ZabiStringsProvider.svelte";
    import FileUpload from "../../../components/molecules/FileUpload.svelte";
    import Pagination from "../../../components/molecules/Pagination.svelte";
    import SegmentedControl from "../../../components/molecules/SegmentedControl.svelte";
    import type { ZabiStrings } from "../../../components/util/zabi-strings.js";

    /*
     * Three components under one ZabiStringsProvider. The switch changes the
     * provider's words and nothing else: no component here takes a `strings`
     * prop. The Swedish was written for this demo; the library ships English.
     */

    type Language = "en" | "sv";

    /** The library's own words: what the provider replaces. */
    const provided: Record<Language, ZabiStrings> = {
        en: {},
        sv: {
            common: { close: "Stäng", expand: "Visa mer", collapse: "Visa mindre" },
            pagination: {
                label: "Sidor",
                previous: "Föregående",
                next: "Nästa",
                pageLabel: (page) => `Sida ${page}`,
                status: (page, total) => `Sida ${page} av ${total}`,
            },
            fileUpload: { prompt: "Välj en fil eller släpp den här" },
            select: { placeholder: "Välj ett alternativ", listLabel: "Alternativ" },
        },
    };

    /** The app's own words, which were never the library's: labels and options. */
    const app = {
        en: {
            switchLabel: "Language of the built-in words",
            attachment: "Receipt",
            category: "Category",
            options: ["Travel", "Food", "Other"],
        },
        sv: {
            switchLabel: "Språk för de inbyggda orden",
            attachment: "Kvitto",
            category: "Kategori",
            options: ["Resor", "Mat", "Övrigt"],
        },
    } satisfies Record<Language, unknown>;

    let language = $state<Language>("en");
    let page = $state(2);
    let category = $state<string | number | undefined>(undefined);

    const words = $derived(app[language]);
    const options = $derived(
        words.options.map((label, index) => ({ value: `option-${index}`, label })),
    );
</script>

<Card size="lg" class="min-w-0" data-testid="strings-demo">
    <SegmentedControl
        aria-label={words.switchLabel}
        fullWidth={false}
        bind:value={language}
        options={[
            { value: "en", label: "English" },
            { value: "sv", label: "Svenska" },
        ]}
    />

    <div class="mt-6 space-y-6" lang={language}>
        <ZabiStringsProvider strings={provided[language]}>
            <Select label={words.category} {options} bind:value={category} />
            <FileUpload label={words.attachment} accept=".pdf,image/*" />
            <Pagination bind:page pageCount={5} />
        </ZabiStringsProvider>
    </div>
</Card>
