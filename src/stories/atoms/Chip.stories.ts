import type { Meta, StoryObj } from '@storybook/sveltekit';
import ChipStory from './ChipStory.svelte';

const meta = {
    title: 'Design System/Atoms/Chip',
    component: ChipStory,
    parameters: {
        layout: 'padded',
        docs: {
            description: {
                component:
                    'A pill for filtering and choosing, in one look and four forms. Give it an href and it is a link (aria-current while selected), which works without scripts. Give it nothing else and it is a toggle button (aria-pressed). type="checkbox" or type="radio" puts a real input under it, so it submits in a form without scripts and a choice made before the page hydrated is kept. type="submit" is a button that posts its name and value and does not toggle: the app decides what is selected. The selected look is tonal, not solid, in light and dark, with a semibold label; the input forms take it from the native checked state. Use a ChipGroup to lay several out and to share a name and a value.'
            }
        }
    },
    tags: ['autodocs'],
    argTypes: {
        size: { control: 'inline-radio', options: ['sm', 'md', 'lg', 'xl'] }
    }
} satisfies Meta<typeof ChipStory>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Forms: Story = {
    args: { scenario: 'forms' },
    parameters: {
        docs: {
            description: {
                story: 'The four forms with one look: a link, a toggle button, a checkbox and a radio pair. Tab reaches the link, the button and the checkbox one by one; the two radios are one Tab stop, and the arrow keys move between them. A repeat press on the chosen radio does nothing; the toggle and the checkbox turn off.'
            }
        }
    }
};

export const SelectedAndNot: Story = {
    args: { scenario: 'states' },
    parameters: {
        docs: {
            description: {
                story: 'Selected is the tonal fill, a semibold label and, for a toggle button and a checkbox, a check mark. There is no outline, no ring and no solid fill. In forced colours the fill is dropped and an outline marks the selected chip.'
            }
        }
    }
};

export const Sizes: Story = {
    args: { scenario: 'sizes' },
    parameters: {
        docs: {
            description: {
                story: '28, 32, 40 and 44px tall. Below xl, on a coarse pointer the touch target reaches 44px through an invisible layer and the chip itself does not grow; xl is 44px itself, so the visible chip is the target. A selected chip has no edge unless --color-chip-selected-border and --chip-selected-border-width are set.'
            }
        }
    }
};

export const LeadingContentAndLongLabels: Story = {
    args: { scenario: 'leading' },
    parameters: {
        docs: {
            description: {
                story: 'An icon or an avatar before the label through the leading snippet. A label stays on one line and is cut off where the chip has no more room, unless wrapLabel is set.'
            }
        }
    }
};

export const WrappedLabels: Story = {
    args: { scenario: 'wrap' },
    parameters: {
        docs: {
            description: {
                story: 'wrapLabel: a long label goes on to more lines and the chip grows, so none of it is lost with large text on a phone. One line is as tall as without it.'
            }
        }
    }
};

export const Submit: Story = {
    args: { scenario: 'submit' },
    parameters: {
        docs: {
            description: {
                story: 'type="submit" with name and value: three chips in one form, each posting its answer without scripts. It does not toggle; selected is the server\'s answer, drawn as on a toggle and said with aria-pressed.'
            }
        }
    }
};

export const Loading: Story = {
    args: { scenario: 'loading' },
    parameters: {
        docs: {
            description: {
                story: 'loading on a button chip: a spinner over the label, aria-busy and aria-disabled, the press swallowed. The chip keeps its width and stays a Tab stop, so focus is not lost while the answer is on its way.'
            }
        }
    }
};

export const Progress: Story = {
    args: { scenario: 'progress' },
    parameters: {
        docs: {
            description: {
                story: 'progress: something loads for the chip, which can still be pressed. A number from 0 to 100 draws how much is done along the bottom edge, true a line that moves while nobody knows. A screen reader reads it as the chip\'s description.'
            }
        }
    }
};

export const Disabled: Story = {
    args: { scenario: 'disabled' },
    parameters: {
        docs: {
            description: {
                story: 'Half transparent and out of reach. A disabled link has no href and is aria-disabled, as a disabled Button link is.'
            }
        }
    }
};

export const OnABrandBlock: Story = {
    args: { scenario: 'on-brand' },
    parameters: {
        docs: {
            description: {
                story: 'Chips inside a block filled with the brand colour (bg-action-primary on-brand): the neutral and tonal fills read against it.'
            }
        }
    }
};
