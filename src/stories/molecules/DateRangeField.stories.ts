import type { Meta, StoryObj } from '@storybook/sveltekit';
import DateRangeFieldStory from './DateRangeFieldStory.svelte';

const meta = {
    title: 'Design System/Molecules/DateRangeField',
    component: DateRangeFieldStory,
    parameters: {
        layout: 'padded',
        docs: {
            description: {
                component:
                    'A from date and a to date, for reports and filters: a fieldset named by its legend, around two DateFields. Each is a whole DateField, with its native input or, with a locale, its Calendar in a sheet, and the values are YYYY-MM-DD or an empty string, bound as start and end and submitted under startName and endName. Either date may be left empty unless the field is required. min and max apply to both; neither date limits the other, so a period can be moved later or earlier by changing the dates in either order. An end before the start is said under the fields, once, in words that say how to fix it, and stops the form being sent; neither date is swapped, cleared or changed. While focus is in the group the words wait, so a year being typed does not flash an error; they appear when focus leaves the group, the form is sent, a date is chosen in the sheet, or the app changes the dates. Only the browser with scripts checks the order, so the server must check it too. The fields sit side by side where the group is wide enough for two of 12rem (rem, so larger text stacks them sooner) and one above the other where it is not.'
            }
        }
    },
    tags: ['autodocs'],
    argTypes: {
        size: { control: 'inline-radio', options: ['sm', 'md', 'lg'] },
        picker: { control: 'inline-radio', options: ['library', 'native'] },
        frameWidth: { control: 'inline-radio', options: [320, 360, 520] },
    },
} satisfies Meta<typeof DateRangeFieldStory>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {
    parameters: {
        docs: { description: { story: 'A month, bound to two values. The line under the form shows them, and how many days they cover, both ends counted.' } }
    }
};

export const OpenRange: Story = {
    args: { initialStart: '2026-10-01', initialEnd: '' },
    parameters: {
        docs: { description: { story: 'Only the first date filled in: an open range, allowed unless the field is required. The empty one is submitted as an empty string.' } }
    }
};

export const EndBeforeStart: Story = {
    args: { initialStart: '2026-10-20', initialEnd: '2026-10-06' },
    parameters: {
        docs: { description: { story: 'The end is before the start. Both fields are marked invalid and one message under them says what is wrong and how to fix it. Nothing is swapped: change either date and it goes.' } }
    }
};

export const RequiredWithLimitsAndHint: Story = {
    args: {
        initialStart: '',
        initialEnd: '',
        required: true,
        min: '2026-01-01',
        max: '2026-12-31',
        hint: 'Bookings run from the first day to the last, both included.',
        label: 'Booking',
    },
    parameters: {
        docs: { description: { story: 'Both dates are needed, and both are limited to 2026. Send the empty form and the first date missing is named.' } }
    }
};

export const Swedish: Story = {
    args: { swedish: true, initialStart: '2026-10-12', initialEnd: '2026-10-09' },
    parameters: {
        docs: { description: { story: 'With a locale each field shows its date in Swedish and opens the Calendar in a sheet. The labels and messages come from strings; an app sets them once with a ZabiStringsProvider entry named dateRangeField. The end date opens on the month of the start date while it is empty.' } }
    }
};

export const Narrow: Story = {
    args: { frameWidth: 320 },
    parameters: {
        docs: { description: { story: 'In a 320px frame the two fields stack, the first above the second, and nothing runs off the side. They stack sooner at larger text sizes.' } }
    }
};

export const Disabled: Story = {
    args: { disabled: true },
    parameters: {
        docs: { description: { story: 'Both fields disabled: neither can be changed and neither is submitted.' } }
    }
};
