import type { Meta, StoryObj } from '@storybook/sveltekit';
import CopyButton from '../../components/atoms/CopyButton.svelte';

const meta = {
    title: 'Design System/Atoms/CopyButton',
    component: CopyButton,
    parameters: {
        docs: {
            description: {
                component: 'Copies a text to the clipboard and says whether it worked.'
            }
        }
    },
    tags: ['autodocs']
} satisfies Meta<typeof CopyButton>;

export default meta;
type Story = StoryObj<typeof meta>;

export const IconOnly: Story = {
    args: { value: 'https://example.com/join/7F3K', copyLabel: 'Copy the invite link' }
};

export const WithLabel: Story = {
    args: { value: '7F3K', copyLabel: 'Copy the code', showLabel: true, variant: 'outline' }
};
