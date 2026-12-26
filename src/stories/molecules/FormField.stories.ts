import type { Meta, StoryObj } from '@storybook/sveltekit';
import FormFieldStory from './FormFieldStory.svelte';

const meta = {
    title: 'Design System/Molecules/FormField',
    component: FormFieldStory,
    parameters: {
        docs: {
            description: {
                component:
                    'Accessible field wrapper: label, description, error, and a control snippet for the input.'
            }
        }
    },
    tags: ['autodocs'],
} satisfies Meta<typeof FormFieldStory>;

export default meta;
type Story = StoryObj<typeof meta>;

export const WithInput: Story = {
    render: () => ({
        Component: FormFieldStory,
    }),
};

export const WithoutTheAsterisk: Story = {
    render: () => ({
        Component: FormFieldStory,
        props: { withoutAsterisk: true },
    }),
    parameters: {
        docs: {
            description: {
                story: 'data-required-marks="none" on a part of the page, or on the html element, leaves out the asterisk of every required field in it, for an app that marks the optional fields in their labels instead. The field is still required, and a screen reader still says so.'
            }
        }
    }
};
