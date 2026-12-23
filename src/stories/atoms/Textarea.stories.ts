import type { Meta, StoryObj } from '@storybook/sveltekit';
import Textarea from '../../components/atoms/Textarea.svelte';

const meta = {
    title: 'Design System/Atoms/Textarea',
    component: Textarea,
    parameters: {
        docs: {
            description: {
                component:
                    'Multi-line field with label, semantic variants, and validation message slot.'
            }
        },
        layout: 'centered'
    },
    tags: ['autodocs'],
    argTypes: {}
} satisfies Meta<typeof Textarea>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {
    args: {
        label: 'Textarea Label',
        placeholder: 'Enter your message...'
    }
};

export const WithValue: Story = {
    args: {
        label: 'Textarea with Value',
        value: 'This is some sample text content.'
    }
};

export const Disabled: Story = {
    args: {
        label: 'Disabled Textarea',
        placeholder: 'This textarea is disabled',
        disabled: true
    }
};

export const WithRows: Story = {
    args: {
        label: 'Textarea with Custom Rows',
        placeholder: 'This textarea has 5 rows',
        rows: 5
    }
};

export const Small: Story = {
    args: {
        label: 'Small textarea',
        placeholder: 'Padding and text as on a small Input',
        size: 'sm',
        rows: 2
    }
};

export const Large: Story = {
    args: {
        label: 'Large textarea',
        placeholder: 'Padding and text as on a large Input',
        size: 'lg',
        rows: 2
    }
};

export const Autogrow: Story = {
    args: {
        label: 'Note',
        placeholder: 'Grows from two rows to six, then scrolls',
        rows: 2,
        maxRows: 6,
        autogrow: true
    },
    parameters: {
        docs: {
            description: {
                story: 'autogrow lets the field follow its content between rows and maxRows. It has no resize grip. Without autogrow the grip is the browser\'s vertical one with a mouse and absent on a touch screen; resize="vertical" or "none" sets it for both.'
            }
        }
    }
};

export const Success: Story = {
    args: {
        label: 'Success Textarea',
        placeholder: 'This textarea has success styling',
        variant: 'success',
        message: 'This field looks good!'
    }
};

export const Warning: Story = {
    args: {
        label: 'Warning Textarea',
        placeholder: 'This textarea has warning styling',
        variant: 'warning',
        message: 'Please review this field'
    }
};

export const Error: Story = {
    args: {
        label: 'Error Textarea',
        placeholder: 'This textarea has error styling',
        variant: 'error',
        message: 'This field is required'
    }
};