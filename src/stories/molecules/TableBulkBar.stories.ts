import type { Meta, StoryObj } from '@storybook/sveltekit';
import TableSelectionStory from './TableSelectionStory.svelte';

const meta = {
    title: 'Design System/Molecules/TableBulkBar',
    component: TableSelectionStory,
    parameters: {
        docs: {
            description: {
                component:
                    'Row selection for Table, in three small pieces: TableSelectAll (a header cell with a mixed state), TableRowSelect (a cell with a named box) and TableBulkBar (the count, Clear and your actions). The app owns the rows, the selection and the actions; summarizeSelection counts what is really there. Give TableBulkBar a tableId (and the Table the same id) when more than one table shares its parent, even an unrelated one, or when the bar is placed away from its table; ids must be unique on the page.'
            }
        }
    },
    tags: ['autodocs'],
} satisfies Meta<typeof TableSelectionStory>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};

export const Stacked: Story = {
    parameters: {
        viewport: { defaultViewport: 'mobile1' },
        docs: {
            description: {
                story: 'Below the breakpoint the rows stack. The select-all box and the sort buttons stay in a row above them, with the words drawn beside the box.'
            }
        }
    }
};
