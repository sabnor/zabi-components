import type { Meta, StoryObj } from '@storybook/sveltekit';
import MonthFieldStory from './MonthFieldStory.svelte';

const meta = {
    title: 'Design System/Atoms/MonthField',
    component: MonthFieldStory,
    parameters: {
        layout: 'padded',
        docs: {
            description: {
                component:
                    'A month and a year, without a day: when a card expires, the month a report covers. The value is always YYYY-MM, or an empty string, as an input of type month writes it. The field shows the month in words ("October 2026", written by Intl.DateTimeFormat in the locale, or in the language of the page without one) and opens a sheet with the twelve months of a year, a button to the year before and one to the year after, and Clear unless the field is required. It opens the library\'s picker in every browser, with or without a locale, because a native month input has a picker in some browsers only. A native month input is still the form control: it holds the value and submits it, out of sight once the page has run, and it is what shows on the server and without scripts. In the grid the arrows move by a month and by a row, Home and End go to the ends of the row (with Ctrl, to January and December), Page Up and Page Down move a year (ten with Shift), and Enter or Space chooses. Label, hint and error are wired as in DateField, the sizes are Input\'s (at least 44px on a touch screen), and inside a FormField the field takes its label and description from it. To show the value as text, use formatMonth from the package, as the line under each story does.'
            }
        }
    },
    tags: ['autodocs'],
    argTypes: {
        size: { control: 'inline-radio', options: ['sm', 'md', 'lg'] },
        locale: { control: 'inline-radio', options: ['en-GB', 'sv', 'de', 'fi', 'ar', ''] },
    },
} satisfies Meta<typeof MonthFieldStory>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {
    parameters: {
        docs: {
            description: {
                story: 'Bound to a value. Press the field and choose a month: the value under it stays YYYY-MM, and the text follows.'
            }
        }
    }
};

export const Empty: Story = {
    args: {
        startValue: '',
        placeholder: 'Choose a month',
        required: true,
    },
    parameters: {
        docs: {
            description: {
                story: 'Empty and required: the placeholder in its own colour, the mark on the label, and no Clear in the sheet.'
            }
        }
    }
};

export const Open: Story = {
    args: {
        openOnMount: true,
    },
    parameters: {
        docs: {
            description: {
                story: 'The sheet, open: the year with a button each way, and four rows of three months. The chosen month is filled; the month it is now has a ring.'
            }
        }
    }
};

export const Swedish: Story = {
    args: {
        locale: 'sv',
        label: 'Månad',
        openOnMount: true,
    },
    parameters: {
        docs: {
            description: {
                story: 'locale="sv": the field reads "oktober 2026" and the grid has the Swedish short names. The names come from Intl; the words the field adds (Clear, Previous year) come from strings or a ZabiStringsProvider.'
            }
        }
    }
};

export const WithLimits: Story = {
    args: {
        min: '2026-03',
        max: '2027-02',
        hint: 'From March 2026 to February 2027.',
        openOnMount: true,
    },
    parameters: {
        docs: {
            description: {
                story: 'min and max: the months outside are struck through and say unavailable, and the year buttons stop where no month can be chosen.'
            }
        }
    }
};

export const OpensAtAYear: Story = {
    args: {
        startValue: '',
        label: 'Started',
        openAt: '2019-06',
        openOnMount: true,
    },
    parameters: {
        docs: {
            description: {
                story: 'openAt says which year an empty field opens in. Nothing is chosen by it.'
            }
        }
    }
};

export const WithError: Story = {
    args: {
        startValue: '',
        error: 'Choose the month the card expires.',
        hint: 'Printed on the front of the card.',
    },
};

export const InFormField: Story = {
    args: {
        inFormField: true,
        label: 'Start month',
        hint: 'The first month you were employed.',
        required: true,
    },
};

export const ShortFormat: Story = {
    args: {
        format: { month: 'short', year: '2-digit' },
    },
    parameters: {
        docs: {
            description: {
                story: 'format takes the options of Intl.DateTimeFormat: here "Oct 26".'
            }
        }
    }
};

export const RightToLeft: Story = {
    args: {
        locale: 'ar',
        label: 'الشهر',
        rtl: true,
        openOnMount: true,
    },
    parameters: {
        docs: {
            description: {
                story: 'Arabic, right to left: the grid runs from the right, and Left goes to the next month.'
            }
        }
    }
};

export const Small: Story = { args: { size: 'sm' } };
export const Large: Story = { args: { size: 'lg' } };
export const ReadOnly: Story = { args: { readonly: true } };
export const Disabled: Story = { args: { disabled: true } };
