import type { Meta, StoryObj } from '@storybook/sveltekit';
import TableSortHeaderStory from './TableSortHeaderStory.svelte';

const meta = {
    title: 'Design System/Atoms/TableSortHeader',
    component: TableSortHeaderStory,
    parameters: {
        docs: {
            description: {
                component:
                    'A sortable column header for Table. The app sorts its rows and passes the direction back; only the sorted column has aria-sort.'
            }
        }
    },
    tags: ['autodocs'],
} satisfies Meta<typeof TableSortHeaderStory>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};

export const Stacked: Story = {
    args: { stacked: true },
    parameters: {
        docs: {
            description: {
                story: 'In a stacked Table the sort buttons stay in view, in a row above the rows. Headers that do not sort are hidden from view as before.'
            }
        }
    }
};
