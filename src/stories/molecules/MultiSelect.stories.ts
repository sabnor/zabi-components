import type { Meta, StoryObj } from '@storybook/sveltekit';
import MultiSelect from '../../components/molecules/MultiSelect.svelte';

const CITIES = [
    { value: 'stockholm', label: 'Stockholm' },
    { value: 'goteborg', label: 'Göteborg' },
    { value: 'malmo', label: 'Malmö' },
    { value: 'uppsala', label: 'Uppsala' },
    { value: 'are', label: 'Åre', disabled: true },
    { value: 'umea', label: 'Umeå' }
];

const meta = {
    title: 'Design System/Molecules/MultiSelect',
    component: MultiSelect,
    parameters: {
        docs: {
            description: {
                component:
                    'Choose several options from a list, with a search field. The chosen options are chips with a remove button each; the list stays open while choosing. Arrows, Home and End move, Enter or Space toggles, Escape closes, Backspace in an empty field removes the last chip. Submits one entry per value under `name`. Looks like Input and Select of the same size.'
            }
        },
        layout: 'centered'
    },
    tags: ['autodocs'],
    argTypes: { size: { control: 'select', options: ['sm', 'md', 'lg'] } }
} satisfies Meta<typeof MultiSelect>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {
    args: { label: 'Cities', placeholder: 'Search cities', options: CITIES, hint: 'Choose as many as you like.' }
};

export const Preselected: Story = {
    args: { label: 'Cities', options: CITIES, value: ['stockholm', 'malmo'] }
};

export const WithMax: Story = {
    args: { label: 'Cities', options: CITIES, max: 2, value: ['stockholm', 'malmo'] }
};

export const Required: Story = { args: { label: 'Cities', options: CITIES, required: true } };

export const WithError: Story = {
    args: { label: 'Cities', options: CITIES, error: 'Choose at least one city.' }
};

export const Disabled: Story = {
    args: { label: 'Cities', options: CITIES, value: ['uppsala'], disabled: true }
};

export const ReadOnly: Story = {
    args: { label: 'Cities', options: CITIES, value: ['uppsala'], readonly: true }
};

export const Large: Story = { args: { label: 'Cities', options: CITIES, size: 'lg' } };

export const Swedish: Story = {
    args: {
        label: 'Orter',
        options: CITIES,
        value: ['umea'],
        strings: {
            selected: (count: number) => (count === 0 ? 'Inget valt' : count === 1 ? '1 vald' : `${count} valda`),
            chosen: (label: string, summary: string) => `${label} vald, ${summary}`,
            removed: (label: string, summary: string) => `${label} borttagen, ${summary}`,
            results: (count: number) => (count === 1 ? '1 träff' : `${count} träffar`),
            noResults: 'Inga träffar',
            remove: (label: string) => `Ta bort ${label}`,
            chosenLabel: 'Valda',
            required: 'Välj minst ett alternativ.',
            maxReached: (max: number) => `Maximalt antal nått: du kan välja högst ${max}.`
        }
    }
};
