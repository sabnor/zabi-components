<script lang="ts">
    import NumberField from "../../../components/atoms/NumberField.svelte";
    import ZabiStringsProvider from "../../../components/atoms/ZabiStringsProvider.svelte";
    import type { NumberIssue } from "../../../components/util/number-field.js";
    import type { ZabiStrings } from "../../../components/util/zabi-strings.js";

    /**
     * NumberField, for playwright/number-field.spec.ts. Every field has its
     * bound value, the number of times `onchange` ran and its last issue
     * written out beside it, and buttons that change the value from outside
     * the field. They are buttons on this page, not a hook on `window`: more
     * than one copy of a demo can be mounted on a page, and a global would be
     * whichever one wrote it last.
     *
     * An empty `form` keeps an output out of the form: a reset replaces its text.
     *
     * `data-testid`s: `lab-<name>` around a field, `<name>-value`,
     * `<name>-changes`, `<name>-issue`, `<name>-set-5`, `<name>-clear`.
     */
    let plain = $state<number | null>(1234.5);
    let form = $state<number | null>(null);
    let range = $state<number | null>(null);
    let unit = $state<number | null>(2.5);
    let swedish = $state<number | null>(null);
    let narrow = $state<number | null>(-1234567.89);
    let rtl = $state<number | null>(null);
    let options = $state<number | null>(null);
    let optionsLocale = $state("sv");
    let optionsCurrency = $state("SEK");
    let external = $state<number | null>(5);
    let cancelled = $state<number | null>(5);
    let plainForm = $state<number | null>(1.234);
    let plainLocale = $state("de");

    const changes = $state<Record<string, number>>({});
    const issues = $state<Record<string, NumberIssue | null>>({});
    const count = (name: string) => () => (changes[name] = (changes[name] ?? 0) + 1);
    const issue = (name: string) => (next: NumberIssue | null) => (issues[name] = next);

    let sent = $state("");
    let submits = $state(0);
    function send(event: SubmitEvent) {
        event.preventDefault();
        submits += 1;
        sent = JSON.stringify(Object.fromEntries(new FormData(event.currentTarget as HTMLFormElement).entries()));
    }

    const sv: ZabiStrings = {
        numberField: {
            notANumber: (example) => `Skriv ett tal, till exempel ${example}.`,
            ambiguous: (text, decimal, example) =>
                `"${text}" kan tolkas på två sätt. Skriv decimaltecknet som "${decimal}" och utelämna tusentalsavgränsare, till exempel ${example}.`,
            required: "Skriv ett tal.",
            outdated: "Fältets inställningar har ändrats sedan detta skrevs. Skriv in det igen.",
            tooManyDecimals: (max) => `Använd högst ${max} decimaler.`,
            tooManyDigits: (max) => `Använd högst ${max} siffror totalt, decimaler inräknade. Skriv beloppet igen.`,
            belowMin: (min) => `Skriv ${min} eller mer.`,
            aboveMax: (max) => `Skriv ${max} eller mindre.`,
        },
    };

    const show = (value: number | null) => (value === null ? "null" : String(value));
</script>

<svelte:head>
    <title>NumberField lab</title>
    <meta name="robots" content="noindex" />
</svelte:head>

{#snippet readout(name: string, value: number | null, set: (next: number | null) => void)}
    <p class="mt-1 text-sm text-description">
        value <output form="" data-testid="{name}-value">{show(value)}</output>, changes
        <output form="" data-testid="{name}-changes">{changes[name] ?? 0}</output>, issue
        <output form="" data-testid="{name}-issue">{issues[name] ?? "none"}</output>
    </p>
    <div class="mt-1 flex gap-2">
        <button type="button" class="min-h-11 rounded-control border border-border px-3" data-testid="{name}-set-5" onclick={() => set(5)}>Set 5</button>
        <button type="button" class="min-h-11 rounded-control border border-border px-3" data-testid="{name}-clear" onclick={() => set(null)}>Clear</button>
    </div>
{/snippet}

<main class="p-[16px]">
    <h1 class="text-lg font-semibold text-headline">NumberField lab</h1>

    <!-- 328px: a 360px phone less 16px on each side. -->
    <div class="mt-4 w-[328px] max-w-full space-y-8">
        <div data-testid="lab-plain">
            <NumberField
                label="Belopp"
                locale="sv"
                currency="SEK"
                bind:value={plain}
                onchange={count("plain")}
                onissuechange={issue("plain")}
            />
            {@render readout("plain", plain, (next) => (plain = next))}
        </div>

        <form class="space-y-2" onsubmit={send} data-testid="lab-form">
            <NumberField
                label="Pris"
                name="price"
                locale="sv"
                currency="SEK"
                min={0}
                required
                bind:value={form}
                onchange={count("form")}
                onissuechange={issue("form")}
            />
            {@render readout("form", form, (next) => (form = next))}
            <label class="block text-sm">Anteckning <input name="note" class="max-w-full border border-border" data-testid="form-note" /></label>
            <div class="flex gap-2">
                <button type="submit" class="min-h-11 rounded-control border border-border px-3" data-testid="form-submit">Send</button>
                <button type="reset" class="min-h-11 rounded-control border border-border px-3" data-testid="form-reset">Reset</button>
            </div>
            <p class="text-sm text-description [overflow-wrap:anywhere]">
                sent <output form="" data-testid="form-sent">{sent}</output>, submits <output form="" data-testid="form-submits">{submits}</output>
            </p>
        </form>

        <div data-testid="lab-range">
            <NumberField
                label="Amount"
                locale="en-US"
                currency="USD"
                min={0}
                max={100}
                hint="Between 0 and 100"
                bind:value={range}
                onchange={count("range")}
                onissuechange={issue("range")}
            />
            {@render readout("range", range, (next) => (range = next))}
        </div>

        <div data-testid="lab-unit">
            <NumberField label="Vikt" locale="sv" unit="kg" decimals={3} min={0} bind:value={unit} onchange={count("unit")} />
            {@render readout("unit", unit, (next) => (unit = next))}
        </div>

        <div data-testid="lab-swedish">
            <ZabiStringsProvider strings={sv}>
                <NumberField label="Summa" locale="sv" decimals={2} min={0} max={1000} bind:value={swedish} onissuechange={issue("swedish")} />
            </ZabiStringsProvider>
            {@render readout("swedish", swedish, (next) => (swedish = next))}
        </div>

        <div data-testid="lab-narrow">
            <NumberField label="Ett långt namn på ett belopp som får plats på en smal skärm" locale="sv" currency="SEK" size="lg" bind:value={narrow} />
        </div>

        <!-- Options that change while the field is on the page. -->
        <form class="space-y-2" onsubmit={send} data-testid="lab-options">
            <NumberField
                label="Belopp"
                name="amount"
                locale={optionsLocale}
                currency={optionsCurrency}
                decimals={optionsCurrency === "JPY" ? 0 : 3}
                bind:value={options}
                onchange={count("options")}
                onissuechange={issue("options")}
            />
            {@render readout("options", options, (next) => (options = next))}
            <div class="flex flex-wrap gap-2">
                {#each ["sv", "en", "de", "de-CH", "fr"] as tag (tag)}
                    <button type="button" class="min-h-11 rounded-control border border-border px-3" data-testid="options-locale-{tag}" onclick={() => (optionsLocale = tag)}>{tag}</button>
                {/each}
                <button type="button" class="min-h-11 rounded-control border border-border px-3" data-testid="options-currency-jpy" onclick={() => (optionsCurrency = "JPY")}>JPY</button>
                <button type="button" class="min-h-11 rounded-control border border-border px-3" data-testid="options-currency-sek" onclick={() => (optionsCurrency = "SEK")}>SEK</button>
                <button type="submit" class="min-h-11 rounded-control border border-border px-3" data-testid="options-submit">Send</button>
            </div>
            <p class="text-sm text-description [overflow-wrap:anywhere]">
                sent <output form="" data-testid="options-sent">{sent}</output>
            </p>
        </form>

        <!-- No currency: 1.234 is a thousand times more in the other locale, so the text must follow the value. -->
        <form class="space-y-2" onsubmit={send} data-testid="lab-plain-form">
            <NumberField
                label="Mängd"
                name="amount"
                locale={plainLocale}
                decimals={3}
                bind:value={plainForm}
                onchange={count("plainForm")}
                onissuechange={issue("plainForm")}
            />
            {@render readout("plainForm", plainForm, (next) => (plainForm = next))}
            <div class="flex flex-wrap gap-2">
                <button type="button" class="min-h-11 rounded-control border border-border px-3" data-testid="plainform-locale-de" onclick={() => (plainLocale = "de")}>de</button>
                <button type="button" class="min-h-11 rounded-control border border-border px-3" data-testid="plainform-locale-en" onclick={() => (plainLocale = "en")}>en</button>
                <button type="submit" class="min-h-11 rounded-control border border-border px-3" data-testid="plainform-submit">Send</button>
            </div>
            <p class="text-sm text-description [overflow-wrap:anywhere]">
                sent <output form="" data-testid="plainform-sent">{sent}</output>, submits <output form="" data-testid="plainform-submits">{submits}</output>
            </p>
        </form>

        <!-- A field outside its form, joined to it by `form`, and a form that cancels its reset. -->
        <div data-testid="lab-external">
            <NumberField label="Utanför" locale="en" form="lab-external-form" bind:value={external} onchange={count("external")} />
            {@render readout("external", external, (next) => (external = next))}
            <form id="lab-external-form" onsubmit={(event) => event.preventDefault()}>
                <button type="reset" class="min-h-11 rounded-control border border-border px-3" data-testid="external-reset">Reset</button>
            </form>
        </div>
        <form data-testid="lab-cancelled" onreset={(event) => event.preventDefault()}>
            <NumberField label="Avbruten" name="cancelled" locale="en" bind:value={cancelled} onchange={count("cancelled")} onissuechange={issue("cancelled")} />
            {@render readout("cancelled", cancelled, (next) => (cancelled = next))}
            <button type="reset" class="min-h-11 rounded-control border border-border px-3" data-testid="cancelled-reset">Reset, cancelled</button>
        </form>

        <div dir="rtl" lang="ar" data-testid="lab-rtl">
            <NumberField label="المبلغ" locale="ar" currency="SAR" bind:value={rtl} onchange={count("rtl")} />
            {@render readout("rtl", rtl, (next) => (rtl = next))}
        </div>
    </div>
</main>
