import type { Meta, StoryObj } from '@storybook/sveltekit';
import ChipGroupStory from './ChipGroupStory.svelte';

const meta = {
    title: 'Design System/Molecules/ChipGroup',
    component: ChipGroupStory,
    parameters: {
        layout: 'padded',
        docs: {
            description: {
                component:
                    'A named set of chips. layout="wrap" breaks onto as many lines as it needs; layout="row" is one line that scrolls sideways, with the chosen chip brought into view on load and when another is chosen, and an edge fade on the side that has more chips beyond it (edge="none" turns it off). type="radio" or "checkbox" makes the chips inputs that share the group\'s name and value; without a type the group only lays out links and toggle buttons. A ChipGroup inside a ChipGroup is a named sub-group in the same row, with a wider gap around it. Every group has an accessible name through label, aria-label or aria-labelledby.'
            }
        }
    },
    tags: ['autodocs'],
    argTypes: {
        edge: { control: 'inline-radio', options: ['fade', 'none'] }
    }
} satisfies Meta<typeof ChipGroupStory>;

export default meta;
type Story = StoryObj<typeof meta>;

export const WrapWithCheckboxChips: Story = {
    args: { scenario: 'wrap-checkbox' },
    parameters: {
        docs: {
            description: {
                story: 'A checkbox group: value is an array, chips turn on and off, and each submits under the group\'s name in a form. Tab reaches each chip.'
            }
        }
    }
};

export const RadioGroup: Story = {
    args: { scenario: 'radio' },
    parameters: {
        docs: {
            description: {
                story: 'A radiogroup: one Tab stop, the arrow keys move and choose, and a repeat press on the chosen chip changes nothing. A single selection never clears.'
            }
        }
    }
};

export const OneChoiceOrNone: Story = {
    args: { scenario: 'clearable' },
    parameters: {
        docs: {
            description: {
                story: 'type="radio" with clearable: a press on the chosen chip, or Space, leaves none chosen. The chips are checkboxes, of which one at most is ticked, so Tab reaches each and a screen reader hears that a chip can be cleared. value is a string, or undefined for none.'
            }
        }
    }
};

export const OneRowOfLinkChips: Story = {
    args: { scenario: 'row-links' },
    parameters: {
        docs: {
            description: {
                story: '13 link chips in a 360px container, the 11th selected. The row scrolls sideways (only the row, never the page), the selected chip is in view on load without animation, a press on one that is cut off at the edge brings the rest of it, and a fade marks the side with more chips. Each chip is a plain link, so the row works with JavaScript off.'
            }
        }
    }
};

export const NamedSubGroupsInOneRow: Story = {
    args: { scenario: 'row-subgroups' },
    parameters: {
        docs: {
            description: {
                story: 'Three named groups in one row, with a wider gap between groups (24px) than between chips (8px). Each sub-group has its own accessible name, and its own type, name and value.'
            }
        }
    }
};

export const WithoutTheEdgeFade: Story = {
    args: { scenario: 'row-no-edge' },
    parameters: {
        docs: {
            description: {
                story: 'edge="none": flat colour, the chips are cut off at the edge with no fade.'
            }
        }
    }
};

export const OnABrandBlock: Story = {
    args: { scenario: 'on-brand' },
    parameters: {
        docs: {
            description: {
                story: 'The fade is a mask on the row, so it works on any background, a block filled with the brand colour included.'
            }
        }
    }
};

export const EqualCellGrid: Story = {
    args: { scenario: 'grid' },
    parameters: {
        docs: {
            description: {
                story: 'layout="grid" with columns={3}: equal cells, each chip filling its cell (here the 44px size, so the visible chip is the target). Without columns the columns fit the width, each at least 7rem. Tab reaches the chosen radio once; Left and Right step through the chips in order, Up and Down move a row. A repeat press on the chosen chip does nothing.'
            }
        }
    }
};
