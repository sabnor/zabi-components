import type { Meta, StoryObj } from '@storybook/sveltekit';
import CalendarDays from '@lucide/svelte/icons/calendar-days';
import List from '@lucide/svelte/icons/list';
import SegmentedControl from '../../components/molecules/SegmentedControl.svelte';
import SegmentedToolbarStory from './SegmentedToolbarStory.svelte';

const meta = {
    title: 'Design System/Molecules/SegmentedControl',
    component: SegmentedControl,
    parameters: {
        layout: 'padded',
        docs: {
            description: {
                component:
                    'Two to six choices in one row, such as List and Month, or Going, Maybe and Can\'t. It is a radio group of native radio inputs, not tabs: one segment is selected, the arrow keys move and select, the group is one Tab stop, and name submits the value with a form. Pressing the selected segment again does nothing. Give the group a name with label, or with aria-labelledby when a visible heading already says it. Segments share the row equally and stay at least 44px tall on a touch screen; a long label wraps onto a second line, and the segments fold into rows only when the control\'s container is narrower than 3.5rem a segment, as when the text is zoomed too far for one row. Beside other items in a flex row or toolbar, set fullWidth={false}.'
            }
        }
    },
    argTypes: {
        size: {
            control: 'inline-radio',
            options: ['sm', 'md', 'lg']
        },
        tone: {
            control: 'inline-radio',
            options: ['neutral', 'primary', 'text']
        }
    },
    tags: ['autodocs']
} satisfies Meta<typeof SegmentedControl>;

export default meta;
type Story = StoryObj<typeof meta>;

const views = [
    { value: 'list', label: 'List' },
    { value: 'month', label: 'Month' }
];

export const Default: Story = {
    args: {
        label: 'View',
        options: views,
        value: 'list'
    },
    parameters: {
        docs: {
            description: {
                story: 'Two segments of equal width. The selected one is a card-coloured thumb with a soft shadow and an edge, which slides to the segment that is chosen.'
            }
        }
    }
};

export const PrimaryTone: Story = {
    args: {
        label: 'View',
        options: views,
        value: 'list',
        tone: 'primary'
    },
    parameters: {
        docs: {
            description: {
                story: 'tone="primary": the selected segment is the solid primary fill, as in 8.1. Neutral is the default so the control does not compete with the screen\'s main button.'
            }
        }
    }
};

export const TextTone: Story = {
    args: {
        label: 'Period',
        options: [
            { value: 'day', label: 'Day' },
            { value: 'week', label: 'Week' },
            { value: 'month', label: 'Month' },
            { value: 'year', label: 'Year' },
            { value: 'all', label: 'All' }
        ],
        value: 'week',
        tone: 'text'
    },
    parameters: {
        docs: {
            description: {
                story: 'tone="text": no track and no thumb. The chosen label is in the headline colour with an underline that slides (transform only); faces are 44px high. Up to six options fit one row. Set --zabi-segment-thumb-edge: 2px on the neutral tone for a heavier thumb edge, and give an option a lang when its label is in another language.'
            }
        }
    }
};

export const ThreeOptionsUnanswered: Story = {
    args: {
        label: 'Are you coming on Thursday?',
        options: [
            { value: 'going', label: 'Going' },
            { value: 'maybe', label: 'Maybe' },
            { value: 'no', label: 'Can\'t' }
        ]
    },
    parameters: {
        docs: {
            description: {
                story: 'Without a value nothing is selected, and the first segment takes Tab. Once an answer is given it can be changed but not removed.'
            }
        }
    }
};

export const FourOptions: Story = {
    args: {
        label: 'Period',
        options: [
            { value: 'day', label: 'Day' },
            { value: 'week', label: 'Week' },
            { value: 'month', label: 'Month' },
            { value: 'year', label: 'This year' }
        ],
        value: 'week'
    },
    parameters: {
        docs: {
            description: {
                story: 'Four is the most a row holds. They share one row on a 320px screen; a label that does not fit wraps onto a second line.'
            }
        }
    }
};

export const WithIcons: Story = {
    args: {
        label: 'View',
        options: [
            { value: 'list', label: 'List', icon: List },
            { value: 'month', label: 'Month', icon: CalendarDays }
        ],
        value: 'month'
    },
    parameters: {
        docs: {
            description: {
                story: 'An icon sits before its label and is decorative: the label names the segment.'
            }
        }
    }
};

export const Small: Story = {
    args: {
        label: 'View',
        options: views,
        value: 'list',
        size: 'sm'
    },
    parameters: {
        docs: {
            description: {
                story: 'The control is 32, 40 or 48px tall, the same scale as Input and Button. On a touch screen sm and md grow so a segment is 44px tall.'
            }
        }
    }
};

export const Large: Story = {
    args: {
        label: 'View',
        options: views,
        value: 'list',
        size: 'lg'
    }
};

export const ContentWidth: Story = {
    args: {
        label: 'View',
        options: views,
        value: 'list',
        fullWidth: false
    },
    parameters: {
        docs: {
            description: {
                story: 'With fullWidth off the control is as wide as its labels, for a toolbar.'
            }
        }
    }
};

export const LabelsOnOneLine: Story = {
    args: {
        label: 'Length',
        options: ['5', '10', '15', '30', '60'].map((value) => ({ value, label: `${value} min` })),
        value: '10',
        wrapLabels: false
    },
    parameters: {
        docs: {
            description: {
                story: 'wrapLabels={false} keeps a number and its unit on one line. Where the labels do not all fit, the last segments go to a row below. A no-break space in the label does not do this: the label then breaks inside the word.'
            }
        }
    }
};

export const InAToolbar: Story = {
    name: 'In a toolbar',
    // The story renders its own control; args only satisfy the required props.
    args: { label: 'Period', options: views },
    render: (() => ({ Component: SegmentedToolbarStory })) as unknown as Story['render'],
    parameters: {
        docs: {
            description: {
                story: 'Beside other items in a flex row, set fullWidth={false}: with the default the control takes the whole row. Either way it keeps one row, its labels on two lines before it gets any narrower. Give the row flex-wrap: wrap, so that where the row is narrower than its items the control moves to a line of its own instead of overflowing.'
            }
        }
    }
};

export const DisabledOption: Story = {
    args: {
        label: 'Plan',
        options: [
            { value: 'free', label: 'Free' },
            { value: 'team', label: 'Team' },
            { value: 'enterprise', label: 'Enterprise', disabled: true }
        ],
        value: 'free'
    },
    parameters: {
        docs: {
            description: {
                story: 'A disabled segment cannot be chosen and the arrow keys skip it.'
            }
        }
    }
};

export const Disabled: Story = {
    args: {
        label: 'View',
        options: views,
        value: 'month',
        disabled: true
    }
};
