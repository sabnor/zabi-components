import type { Meta, StoryObj } from '@storybook/sveltekit';
import ZabiSizeProviderStory from './ZabiSizeProviderStory.svelte';

const meta = {
    title: 'Design System/Atoms/ZabiSizeProvider',
    component: ZabiSizeProviderStory,
    parameters: {
        layout: 'centered',
        docs: {
            description: {
                component:
                    "Sets the size of the controls inside it that name none, once for a whole app or a part of it. The controls that share one height scale follow it (buttons, fields, SegmentedControl, Slider); a component whose size is a scale of its own does not. A control's own size wins, and a provider inside another wins for its own part. It is Svelte context: it is there on the server, and a dialog drawn in body follows the provider it is written under. It renders no element of its own."
            }
        }
    },
    tags: ['autodocs'],
    argTypes: {
        size: { control: 'select', options: ['sm', 'md', 'lg'], description: 'The provider around the whole form' },
        toolbar: { control: 'select', options: ['sm', 'md', 'lg'], description: 'A provider of its own around the toolbar' }
    }
} satisfies Meta<typeof ZabiSizeProviderStory>;

export default meta;
type Story = StoryObj<typeof meta>;

/** No control has a size: all are 48px tall. */
export const Large: Story = { args: { size: 'lg' } };

/** A provider inside another: a small toolbar over a large form. */
export const SmallToolbarInALargeApp: Story = { args: { size: 'lg', toolbar: 'sm' } };

/** No size anywhere: every control is `md`, as without the provider. */
export const NoSize: Story = { args: {} };
