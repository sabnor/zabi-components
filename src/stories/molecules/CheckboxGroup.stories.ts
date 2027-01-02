import type { Meta, StoryObj } from '@storybook/sveltekit';
import CheckboxGroup from '../../components/molecules/CheckboxGroup.svelte';

const options = [
    { value: 'email', label: 'Email', description: 'A summary every morning' },
    { value: 'sms', label: 'Text message' },
    { value: 'push', label: 'Push notification' },
    { value: 'post', label: 'Letter', disabled: true }
];

const meta = {
    title: 'Design System/Molecules/CheckboxGroup',
    component: CheckboxGroup,
    parameters: {
        docs: {
            description: {
                component:
                    'Fieldset of checkboxes with a legend. The value is an array of the ticked options. Each box is its own Tab stop and Space ticks it.'
            }
        },
        layout: 'centered'
    },
    tags: ['autodocs']
} satisfies Meta<typeof CheckboxGroup>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {
    args: { legend: 'Reach me by', name: 'channels', options, defaultValue: ['email'] }
};

export const WithHint: Story = {
    args: { legend: 'Reach me by', options, hint: 'You can change this later.' }
};

export const WithError: Story = {
    args: { legend: 'Reach me by', name: 'channels', options, required: true, error: 'Choose at least one way to reach you.' },
    parameters: {
        docs: {
            description: {
                story: 'required: at least one has to be ticked. While none is, every box that can be ticked is required, so a form around the group does not submit. The error is the app\'s: it is announced as an alert, the group is described by it and every box is marked invalid.'
            }
        }
    }
};

export const AtMostTwo: Story = {
    args: { legend: 'Reach me by', options, max: 2, defaultValue: ['email', 'sms'], hint: 'Up to two.' },
    parameters: {
        docs: {
            description: {
                story: 'max={2}: at the limit the boxes that are not ticked are disabled until one is unticked.'
            }
        }
    }
};

export const Disabled: Story = {
    args: { legend: 'Reach me by', options, disabled: true, defaultValue: ['sms'] }
};

export const NamedWithoutLegend: Story = {
    args: { 'aria-label': 'Reach me by', options },
    parameters: {
        docs: {
            description: {
                story: 'aria-label names the group when the heading above it already says what it is.'
            }
        }
    }
};
