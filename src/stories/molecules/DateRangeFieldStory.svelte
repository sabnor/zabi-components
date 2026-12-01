<script lang="ts">
    import DateRangeField from '../../components/molecules/DateRangeField.svelte';
    import { rangeLength } from '../../components/util/date-range.js';

    interface Props {
        /** The dates the story starts with; empty for none. */
        initialStart?: string;
        initialEnd?: string;
        label?: string;
        hint?: string;
        error?: string;
        min?: string;
        max?: string;
        required?: boolean;
        disabled?: boolean;
        readonly?: boolean;
        size?: 'sm' | 'md' | 'lg';
        /** The fields' own `locale`: the library's display and Calendar instead of the browser's. */
        fieldLocale?: string;
        picker?: 'library' | 'native';
        /** Say the labels and the messages in Swedish. */
        swedish?: boolean;
        /** Width of the frame in px, to see the fields stack. */
        frameWidth?: number;
    }

    let {
        initialStart = '2026-10-01',
        initialEnd = '2026-10-31',
        label = 'Report period',
        hint,
        error,
        min,
        max,
        required,
        disabled,
        readonly,
        size,
        fieldLocale,
        picker,
        swedish = false,
        frameWidth = 520,
    }: Props = $props();

    // svelte-ignore state_referenced_locally
    let start = $state(initialStart);
    // svelte-ignore state_referenced_locally
    let end = $state(initialEnd);

    const sv = {
        start: 'Startdatum',
        end: 'Slutdatum',
        endBeforeStart:
            'Slutdatumet ligger före startdatumet. Välj ett slutdatum samma dag eller senare, eller ett tidigare startdatum.',
        bothRequired: 'Båda datumen krävs. Välj ett startdatum och ett slutdatum.',
        startRequired: 'Startdatum krävs. Välj ett startdatum.',
        endRequired: 'Slutdatum krävs. Välj ett slutdatum.',
    };
    const days = $derived(rangeLength(start, end));
</script>

<form style:width="{frameWidth}px" style:max-width="100%" onsubmit={(event) => event.preventDefault()}>
    <DateRangeField
        label={swedish && label === 'Report period' ? 'Rapportperiod' : label}
        {hint}
        {error}
        {min}
        {max}
        {required}
        {disabled}
        {readonly}
        {size}
        locale={fieldLocale ?? (swedish ? 'sv' : undefined)}
        {picker}
        strings={swedish ? sv : undefined}
        startName="from"
        endName="to"
        bind:start
        bind:end
    />
    <p class="mt-4 text-sm text-description">
        {start || '–'} to {end || '–'}{days ? `, ${days} ${days === 1 ? 'day' : 'days'}` : ''}
    </p>
    <button type="submit" class="mt-2 text-sm underline">Send</button>
</form>
