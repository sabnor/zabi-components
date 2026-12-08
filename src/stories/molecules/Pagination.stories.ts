import type { Meta, StoryObj } from '@storybook/sveltekit';
import PaginationStory from './PaginationStory.svelte';

const meta = {
    title: 'Design System/Molecules/Pagination',
    component: PaginationStory,
    parameters: {
        layout: 'padded',
        docs: {
            description: {
                component:
                    'Page navigation for a table or a list. The app owns the data and the current page; Pagination shows where you are and asks for another. It is a navigation landmark holding one list: the first page, the last, the current one with its siblings, and a gap where pages are left out. A gap never stands for a single page: that page is shown instead, and once there are more pages than fit the row stays the same length wherever you are. The current page has aria-current="page" and is a filled button; Previous and Next are named controls that are unavailable at the two ends, and focus moves to the current page if the change that got there (a press, or the app changing the page later) left focus on one of them. Gaps are not focusable and not read. Without href every control is a button and a press changes the page; with it every control is a real link, so Cmd-click works and so does the row without JavaScript, and the address decides the page: a click does not change it, the app passes the page from its address, so a cancelled or failed navigation leaves the row on the page that is really shown. The row wraps instead of overflowing on a 320px screen, every control is 44px on a touch screen, and the arrows turn over in a right-to-left page.'
            }
        }
    },
    tags: ['autodocs'],
    argTypes: {
        pageCount: { control: { type: 'number', min: 0, max: 100000 } },
        start: { control: { type: 'number', min: 1 } },
        siblings: { control: { type: 'range', min: 0, max: 5, step: 1 } },
        links: { control: 'boolean' },
        swedish: { control: 'boolean' },
        frameWidth: { control: 'inline-radio', options: [288, 343, 480, 640, 960] }
    }
} satisfies Meta<typeof PaginationStory>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {
    parameters: {
        docs: {
            description: {
                story: 'Twenty pages, at the fifth: a gap on each side of the current page and its two siblings.'
            }
        }
    }
};

export const AsLinks: Story = {
    args: {
        links: true
    },
    parameters: {
        docs: {
            description: {
                story: 'With href every control is a link to its page. Open one in a new tab. A click does not change the page: this story stands in for an app\'s router and changes the page when its simulated navigation ends, as an app\'s page changes when its address does. Focus stays on the pressed link after a SvelteKit navigation (the nav carries data-sveltekit-keepfocus; pass data-sveltekit-keepfocus="off" to opt out). A bind:page does not change on a press. To show loading, set aria-busy and a skeleton on the list once navigating.to has been set for about 300 ms and keep your own status text in the page ("Loading page 3"); Pagination then announces "Page 3 of 10" once. If the page title also carries the page number it may be announced twice: set strings.status to return an empty string (a title with the page number is good practice), or else leave the number out of the title.'
            }
        }
    }
};

export const FirstPage: Story = {
    args: {
        start: 1
    },
    parameters: {
        docs: {
            description: {
                story: 'Previous is unavailable and the gap is on the far side. The row is as long as in the middle.'
            }
        }
    }
};

export const LastPage: Story = {
    args: {
        start: 20
    },
    parameters: {
        docs: {
            description: {
                story: 'Next is unavailable. Press Next from the second last page with the keyboard: focus lands on the current page, not on the top of the page.'
            }
        }
    }
};

export const NearTheStart: Story = {
    args: {
        start: 4
    },
    parameters: {
        docs: {
            description: {
                story: 'At the fourth page a gap on the left would hide only page 2, so page 2 is shown.'
            }
        }
    }
};

export const ManyPages: Story = {
    args: {
        pageCount: 100000,
        start: 5000,
        siblings: 2
    }
};

export const FewPages: Story = {
    args: {
        pageCount: 3,
        start: 2
    }
};

export const OnAPhone: Story = {
    args: {
        frameWidth: 288
    },
    parameters: {
        docs: {
            description: {
                story: 'A 288px box is a 320px phone with 16px margins. The row wraps rather than scrolling sideways.'
            }
        }
    }
};

export const Translated: Story = {
    args: {
        swedish: true
    }
};
