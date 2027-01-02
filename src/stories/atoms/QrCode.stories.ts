import type { Meta, StoryObj } from '@storybook/sveltekit';
import QrCode from '../../components/atoms/QrCode.svelte';

const meta = {
    title: 'Design System/Atoms/QrCode',
    component: QrCode,
    parameters: {
        docs: {
            description: {
                component:
                    'A QR code as an SVG, dark on light in every theme, with the four-module margin scanners need. `label` is its accessible name. Also give the address as text or a link beside it: not everyone can scan the code.'
            }
        },
        layout: 'centered'
    },
    tags: ['autodocs'],
    argTypes: {
        errorCorrection: { control: 'select', options: ['L', 'M', 'Q', 'H'] },
        size: { control: 'select', options: ['sm', 'md', 'lg'] }
    }
} satisfies Meta<typeof QrCode>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = { args: { value: 'https://example.com/join', label: 'QR code: join the quiz' } };
export const Small: Story = { args: { value: 'https://example.com/join', label: 'QR code: join the quiz', size: 'sm' } };
export const HighErrorCorrection: Story = {
    args: { value: 'https://example.com/join', label: 'QR code: join the quiz', errorCorrection: 'H' }
};
export const LongAddress: Story = {
    args: { value: `https://example.com/join?${'from=poster&'.repeat(20)}`, label: 'QR code: join the quiz', size: 'lg' }
};
