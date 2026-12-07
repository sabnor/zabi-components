import type { Meta, StoryObj } from '@storybook/sveltekit';
import NumberField from '../../components/atoms/NumberField.svelte';

const meta = {
    title: 'Design System/Atoms/NumberField',
    component: NumberField,
    parameters: {
        docs: {
            description: {
                component:
                    'An amount or a quantity, written the way people write it where they live ("1 234,50" in Swedish, "1,234.50" in English) and held as a real number: `value` is a number or `null`, never 0 or NaN for an empty field. A text input with `inputmode`, so the text is the person\'s: it is not changed, and the caret does not move, while they type; it is written in the locale\'s format when the focus leaves. `locale` is the page\'s language (default "en", the same on the server and in the browser). `currency` shows the code after the number and takes its decimals; `unit` shows a text. `decimals`, `min` and `max` are checked, never applied: too many decimals or a value out of range is an error, not a rounding or a clamp. Text that is not a number is kept and flagged, and stops a native submit. With `name` the form gets a plain number ("1234.5"). A pasted "1 234,50 kr" is read; "1.234" in Swedish is refused as unclear rather than guessed.'
            }
        },
        layout: 'centered'
    },
    tags: ['autodocs'],
    argTypes: {
        variant: { control: 'select', options: ['default', 'success', 'warning', 'error'] },
        size: { control: 'inline-radio', options: ['sm', 'md', 'lg'] },
        locale: { control: 'select', options: ['en', 'sv', 'de', 'fr', 'de-CH', 'hi'] },
        currency: { control: 'select', options: [undefined, 'SEK', 'USD', 'EUR', 'JPY'] },
        decimals: { control: { type: 'number', min: 0, max: 20 } }
    },
    args: { class: 'w-80', label: 'Amount', locale: 'en', name: 'amount' }
} satisfies Meta<typeof NumberField>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = { args: { value: 1234.5 } };
export const Empty: Story = { args: { placeholder: '0' } };
export const Swedish: Story = {
    args: { label: 'Belopp', locale: 'sv', currency: 'SEK', value: 1234.5, hint: 'Skriv 1 234,50 eller klistra in 1 234,50 kr' },
    parameters: { docs: { description: { story: 'Swedish writes "1 234,50": a no-break space between thousands, a comma for the decimals. A "." from a number pad is read as a decimal point where it cannot be a thousands separator.' } } }
};
export const DollarsInEnglish: Story = { args: { locale: 'en-US', currency: 'USD', value: 1234.5, min: 0 } };
export const YenWithNoDecimals: Story = {
    args: { locale: 'ja', currency: 'JPY', value: 1234 },
    parameters: { docs: { description: { story: 'The currency\'s own decimals: 2 for SEK, 0 for JPY, 3 for KWD. `decimals` overrides.' } } }
};
export const WithUnit: Story = { args: { label: 'Weight', unit: 'kg', decimals: 3, min: 0, value: 2.5 } };
export const Quantity: Story = { args: { label: 'Quantity', decimals: 0, min: 1, value: 12, unit: 'pcs' } };
export const Negative: Story = {
    args: { label: 'Balance', currency: 'SEK', locale: 'sv', value: -250.75 },
    parameters: { docs: { description: { story: 'Without a `min` of 0 the full keyboard opens on a phone, because a phone\'s decimal pad may have no minus key. The Unicode minus (U+2212) is read as well as "-".' } } }
};
export const WithError: Story = { args: { value: 150, max: 100, error: 'Enter 100 or less.' } };
export const OutOfRange: Story = {
    args: { value: 150, max: 100, hint: 'At most 100' },
    parameters: { docs: { description: { story: 'A value out of range is not changed: the field shows it, is invalid once it has been left, and stops a native submit. The number stays the value.' } } }
};
export const Required: Story = { args: { required: true } };
export const Disabled: Story = { args: { value: 1234.5, disabled: true } };
export const ReadOnly: Story = { args: { value: 1234.5, readonly: true } };
export const Small: Story = { args: { size: 'sm', value: 1234.5 } };
export const Large: Story = { args: { size: 'lg', value: 1234.5, currency: 'EUR' } };
