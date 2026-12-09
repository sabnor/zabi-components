import type { Meta, StoryObj } from '@storybook/sveltekit';
import CardWithContent from './CardWithContent.svelte';
import CardCompound from './CardCompound.svelte';
import CardTonesStory from './CardTonesStory.svelte';
import CardLinkStory from './CardLinkStory.svelte';
import CardButtonStory from './CardButtonStory.svelte';
import CardFlatLayersStory from './CardFlatLayersStory.svelte';
import CardRevealStory from './CardRevealStory.svelte';

const meta = {
    title: 'Design System/Atoms/Card',
    component: CardWithContent,
    parameters: {
        layout: 'centered',
        docs: {
            description: {
                component: 'Card component with compound composition (CardHeader, CardContent, CardFooter). Supports different sizes, variants, and interactive states. Cards with an `onclick` handler show hover effects.'
            }
        }
    },
    tags: ['autodocs'],
    argTypes: {
        size: {
            control: 'select',
            options: ['sm', 'md', 'lg'],
            description: 'Size of the card padding'
        },
        fullWidth: {
            control: 'boolean',
            description: 'Whether the card takes full width'
        },
        title: {
            control: 'text',
            description: 'Card header title'
        },
        description: {
            control: 'text',
            description: 'Optional description text displayed under the title'
        }
    }
} satisfies Meta<typeof CardWithContent>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {
    args: {
        title: 'Default Card'
    }
};

export const WithDescription: Story = {
    args: {
        title: 'Card with Description',
        description: 'This is an optional description that appears under the title.'
    }
};

export const WithImage: Story = {
    args: {
        title: 'Card with Image',
        image: 'https://placehold.co/400x200'
    }
};

export const WithContent: Story = {
    args: {
        title: 'Card with Content'
    }
};

export const Interactive: Story = {
    args: {
        title: 'Interactive Card',
        onclick: () => alert('Card clicked!')
    }
};

export const Small: Story = {
    args: {
        title: 'Small Card',
        size: 'sm'
    }
};

export const Medium: Story = {
    args: {
        title: 'Medium Card',
        size: 'md'
    }
};

export const Large: Story = {
    args: {
        title: 'Large Card',
        size: 'lg'
    }
};

export const CustomWidth: Story = {
    args: {
        title: 'Custom Width Card',
        fullWidth: false
    }
};

export const Elevated: Story = {
    args: {
        title: 'Elevated Card',
        variant: 'elevated',
        description: 'Card with stronger shadow for elevated appearance'
    }
};

export const Outlined: Story = {
    args: {
        title: 'Outlined Card',
        variant: 'outlined',
        description: 'Card with border and no shadow'
    }
};

export const Flat: Story = {
    args: {
        title: 'Flat Card',
        variant: 'flat',
        description: 'Card with no shadow and no border'
    }
};

export const CompoundComponents: Story = {
    args: {
        variant: 'default'
    },
    render: (args) => ({
        Component: CardCompound,
        props: args
    })
};

export const CompoundElevated: Story = {
    args: {
        variant: 'elevated'
    },
    render: (args) => ({
        Component: CardCompound,
        props: args
    })
};

export const LinkCard: Story = {
    name: 'Link card',
    parameters: {
        docs: {
            description: {
                story: 'With `href` the whole card is one `<a>`: the focus ring follows the card edge, there is a hover and pressed state, and it works without scripts. A link card must not contain another link or button.'
            }
        }
    },
    render: (args) => ({ Component: CardLinkStory, props: args })
};

export const ButtonCard: Story = {
    name: 'Button card',
    parameters: {
        docs: {
            description: {
                story: 'With `type="submit"` the whole card is one `<button>`: it posts the form around it without scripts, with the same ring, hover and pressed states and 44px minimum as a link card. `name`, `value` and `form` go to the button; `disabled` dims it and takes it out of the Tab order; `loading` marks it busy (`aria-busy`, `aria-disabled`), swallows the press and holds the pressed look while it stays a Tab stop. Like a link card it must not contain another link or button. With `href` it is a link and `type` is ignored.'
            }
        }
    },
    render: (args) => ({ Component: CardButtonStory, props: args })
};

export const Tones: Story = {
    parameters: {
        docs: {
            description: {
                story: 'Neutral, tint, brand, accent and a custom fill with its on-colour. On brand, accent and a custom fill the heading, text, link, Button, Badge and Rating inside take the fill\'s label colour. The library cannot check the contrast of a custom fill: the app must.'
            }
        }
    },
    render: (args) => ({ Component: CardTonesStory, props: args })
};

export const FlatLayers: Story = {
    name: 'Flat layers',
    parameters: {
        docs: {
            description: {
                story: 'In dark, a flat card is a translucent, slightly lighter layer, so flat cards nested in each other, in a default card or in an elevated card each read a step lighter. In light it is the card surface, as before. Restore the opaque fill with `overrides: { dark: { \'--color-card-flat\': \'var(--color-card)\' } }`.'
            }
        }
    },
    render: (args) => ({ Component: CardFlatLayersStory, props: args })
};

export const Reveal: Story = {
    name: 'Reveal',
    parameters: {
        layout: 'padded',
        docs: {
            description: {
                story: 'With `reveal` the card arrives: `rise` (or `true`), `fade` or `scale`. `revealOn="load"` shows it once when it is drawn; the default shows it as it scrolls into view, scrubbed by the scroll. `revealIndex` staggers a row. Transform and opacity only, nothing is left on the card once it has arrived, and under reduced motion every card is simply there.'
            }
        }
    },
    render: (args) => ({ Component: CardRevealStory, props: args })
};
