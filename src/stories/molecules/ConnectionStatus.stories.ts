import type { Meta, StoryObj } from '@storybook/sveltekit';
import ConnectionStatus from '../../components/molecules/ConnectionStatus.svelte';

const meta = {
    title: 'Design System/Molecules/ConnectionStatus',
    component: ConnectionStatus,
    parameters: {
        docs: {
            description: {
                component:
                    'A line at the top of the screen that says the connection is lost, and for a few seconds that it is back. Without online it goes by the browser.'
            }
        },
        layout: 'fullscreen'
    },
    tags: ['autodocs'],
    argTypes: {
        online: { control: 'boolean', description: 'Whether there is a connection, as the app knows it' },
        delay: { control: 'number', description: 'How long it has to be gone before it is told, in milliseconds' }
    }
} satisfies Meta<typeof ConnectionStatus>;

export default meta;
type Story = StoryObj<typeof meta>;

/** Lost. Turn `online` on in the controls to see the return. */
export const Lost: Story = {
    args: { online: false, delay: 0 }
};

/** As in an app: the browser says whether there is a network. */
export const Browser: Story = {
    args: {}
};
