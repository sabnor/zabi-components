import type { Meta, StoryObj } from '@storybook/sveltekit';
import BreadcrumbsStory from './BreadcrumbsStory.svelte';

const meta = {
    title: 'Design System/Molecules/Breadcrumbs',
    component: BreadcrumbsStory,
    parameters: {
        layout: 'padded',
        docs: {
            description: {
                component:
                    'The trail from the top of a site to the current page. It is a navigation landmark (named "Breadcrumb" by default) holding an ordered list: every level with an href is a plain link, the last level is the current page with aria-current="page" and is not a link unless linkCurrent is set. The separators are decoration: hidden from screen readers, and turned over in a right-to-left page. A long trail collapses with maxItems: the first level, a button that names how many levels are hidden, and the last levels. Pressing it shows them all and moves focus to the first level that was hidden, so a keyboard or screen reader user carries on from there. The trail wraps onto more lines on a narrow screen and never scrolls sideways; a label longer than the line wraps within it, so all of it can be read at any zoom. Links are underlined, and they and the button are 24px high, and 44px on a touch screen.'
            }
        }
    },
    tags: ['autodocs'],
    argTypes: {
        levels: { control: { type: 'range', min: 1, max: 8, step: 1 } },
        maxItems: { control: { type: 'number', min: 0, max: 8 } },
        linkCurrent: { control: 'boolean' },
        longLabel: { control: 'boolean' },
        swedish: { control: 'boolean' },
        frameWidth: { control: 'inline-radio', options: [288, 343, 480, 640, 960] }
    }
} satisfies Meta<typeof BreadcrumbsStory>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {
    args: {
        levels: 4,
        maxItems: 0
    }
};

export const Collapsed: Story = {
    args: {
        levels: 8,
        maxItems: 4
    },
    parameters: {
        docs: {
            description: {
                story: 'Eight levels with at most four drawn: the first, a button for the five in between, and the last two.'
            }
        }
    }
};

export const LongLabel: Story = {
    args: {
        levels: 3,
        maxItems: 0,
        longLabel: true,
        frameWidth: 343
    }
};

export const OnAPhone: Story = {
    args: {
        levels: 7,
        maxItems: 0,
        frameWidth: 288
    },
    parameters: {
        docs: {
            description: {
                story: 'A 288px box is a 320px phone with 16px margins. The trail wraps rather than scrolling sideways.'
            }
        }
    }
};

export const CurrentAsLink: Story = {
    args: {
        levels: 3,
        maxItems: 0,
        linkCurrent: true
    }
};

export const Translated: Story = {
    args: {
        levels: 6,
        maxItems: 4,
        swedish: true
    }
};
