import type { Meta, StoryObj } from '@storybook/sveltekit';
import Heading from '../../components/atoms/Heading.svelte';
import FitTextStory from './FitTextStory.svelte';
import HeadingDisplayStory from './HeadingDisplayStory.svelte';

const meta = {
    title: 'Design System/Atoms/Heading',
    component: Heading,
    parameters: {
        docs: {
            description: {
                component:
                    'Renders h1-h6, with an optional visual size that differs from the semantic level.'
            }
        },
        layout: 'centered'
    },
    tags: ['autodocs'],
    argTypes: {
        level: {
            control: { type: 'number', min: 1, max: 6 }
        }
    }
} satisfies Meta<typeof Heading>;

export default meta;
type Story = StoryObj<typeof meta>;

export const H1: Story = {
    args: {
        level: 1,
        text: 'Heading 1'
    }
};

export const H2: Story = {
    args: {
        level: 2,
        text: 'Heading 2'
    }
};

export const H3: Story = {
    args: {
        level: 3,
        text: 'Heading 3'
    }
};

export const H4: Story = {
    args: {
        level: 4,
        text: 'Heading 4'
    }
};

export const H5: Story = {
    args: {
        level: 5,
        text: 'Heading 5'
    }
};

export const H6: Story = {
    args: {
        level: 6,
        text: 'Heading 6'
    }
};

export const FluidDisplay: Story = {
    parameters: {
        docs: {
            description: {
                story: 'With `fluid`, display levels 1-3 grow smoothly with the viewport (24rem to 64rem wide) instead of jumping at `sm`. Ignored with the heading variant.'
            }
        }
    },
    args: {
        level: 1,
        variant: 'display',
        fluid: true,
        text: 'Built for the web'
    }
};

export const Fit: Story = {
    parameters: {
        docs: {
            description: {
                story: 'With `fit`, the text steps down until it fits on one line. In the last box it is still too wide at the smallest size, 0.75rem, and wraps.'
            }
        }
    },
    render: () => ({ Component: FitTextStory, props: { of: 'heading' } }) as any
};

export const AllLevels: Story = {
    args: {
        level: 1,
        text: 'Heading'
    },
    render: () => ({ Component: HeadingDisplayStory, props: { mode: 'levels' } }) as any
};

export const WithSlot: Story = {
    args: {
        level: 2,
        text: 'Heading with '
    },
    render: (args) => ({
        Component: Heading,
        props: args,
        children: ['Slot Content']
    })
};

export const Display: Story = {
    parameters: {
        docs: {
            description: {
                story:
                    'The display face (`--font-family-display`) with its own, larger steps: 60px for level 1 (48px on a phone) down to 20px for level 6. Weight and tracking are `--zabi-display-weight` and `--zabi-display-tracking`.'
            }
        }
    },
    render: () => ({ Component: HeadingDisplayStory, props: { mode: 'display' } }) as any
};

export const DisplayWithOwnFace: Story = {
    parameters: {
        docs: {
            description: {
                story:
                    'A second typeface is a token, not a CSS rule: set `--font-family-display` (and, if the face wants it, `--zabi-display-weight`) on any ancestor.'
            }
        }
    },
    render: () => ({ Component: HeadingDisplayStory, props: { mode: 'ownFace' } }) as any
};

export const FitWithAFixedLineHeight: Story = {
    parameters: {
        docs: {
            description: {
                story: 'With `fit={{ keepLineHeight: true }}` the line stays as tall as at the full size while the text gets smaller. In the last box the text wraps, and its lines are closer.'
            }
        }
    },
    render: () => ({ Component: FitTextStory, props: { of: 'heading', keepLineHeight: true } }) as any
};

export const FitOnTwoLines: Story = {
    parameters: {
        docs: {
            description: {
                story: 'With `fit={{ min: "1rem", lines: 2 }}` the text gets the largest size at which it takes at most two lines and no word is broken. In the last box it takes more at 1rem, and wraps on.'
            }
        }
    },
    render: () =>
        ({
            Component: FitTextStory,
            props: { of: 'heading', min: '1rem', lines: 2, name: 'The history of the Stockholm archipelago ferries' }
        }) as any
};
