import type { Meta, StoryObj } from '@storybook/sveltekit';
import ListItem from '../../components/atoms/ListItem.svelte';
import ListItemCompositionDemo from './ListItemCompositionDemo.svelte';

const baseItem = {
    id: 'billing',
    label: 'Billing',
    description: 'Update payment methods and invoices',
    href: '/billing'
};

const meta = {
    title: 'Design System/Atoms/ListItem',
    component: ListItem,
    parameters: {
        layout: 'centered',
        docs: {
            description: {
                component:
                    'Standalone list row. Set `icon`, `avatar`, and `avatarAlt` on `item` for leading visuals without snippets. Use the `trailing` snippet for badges or meta on the right.'
            }
        }
    },
    tags: ['autodocs'],
    argTypes: {}
} satisfies Meta<typeof ListItem>;

export default meta;
type Story = StoryObj<typeof meta>;

export const StandaloneItem: Story = {
    args: {
        item: baseItem
    }
};

export const SelectedStandaloneItem: Story = {
    args: {
        item: baseItem,
        selected: true
    }
};

export const StandaloneItemWithoutArrow: Story = {
    args: {
        item: baseItem,
        showArrow: false
    }
};

/** Icon, avatar, and text-only rows via `item` fields, and a row with `labelContent` and `descriptionContent`. */
export const WithIconAvatarAndPlain = {
    render: () => ({
        Component: ListItemCompositionDemo
    })
} as StoryObj<Meta>;

/** With `onclick` and no `href` the row is a button: arrow, hover fill, pressed fill. */
export const ButtonRow: Story = {
    args: {
        item: { id: 'notifications', label: 'Notifications', description: 'Sounds and badges' },
        onclick: () => {}
    }
};

/** `unavailable`: a press does nothing, and the row can still be focused, so the reason in its description is read. */
export const UnavailableRow: Story = {
    args: {
        item: { id: 'invoice', label: 'Invoice', description: 'From the second order', unavailable: true },
        onclick: () => {}
    }
};

/** With neither `href` nor `onclick` the row has nothing to do: plain content, no arrow, not focusable. */
export const PlainRow: Story = {
    args: {
        item: { id: 'team', label: 'Team plan', description: 'Shared workspace for 8 people' }
    }
};

/** `flush`: no padding at the sides and square corners, for a list in line with the page's text. */
export const FlushRow: Story = {
    args: {
        item: baseItem,
        flush: true
    }
};
