import type { Meta, StoryObj } from '@storybook/sveltekit';
import FileUpload from '../../components/molecules/FileUpload.svelte';

const meta = {
    title: 'Design System/Molecules/FileUpload',
    component: FileUpload,
    parameters: {
        docs: {
            description: {
                component:
                    'A file chooser and drop area for any file type. With name or required it is a form field that keeps the accepted files; otherwise they only go to onfiles. For pictures, use ImageUpload.'
            }
        }
    },
    tags: ['autodocs'],
} satisfies Meta<typeof FileUpload>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {
    args: { label: 'SIE file', accept: '.se,.si', maxSize: 10 * 1024 * 1024, hint: 'SE or SI, up to 10 MB' }
};

export const FormField: Story = {
    args: { label: 'Receipts', name: 'receipts', accept: '.pdf', multiple: true, maxFiles: 2, required: true, hint: 'Up to 2 PDF files' }
};

export const WithError: Story = {
    args: { label: 'SIE file', accept: '.se', error: "This file can't be read. Export it again and choose the new file." }
};

export const Disabled: Story = {
    args: { label: 'SIE file', disabled: true }
};

export const Swedish: Story = {
    args: {
        label: 'SIE-fil',
        accept: '.se',
        maxSize: 1.5 * 1024 * 1024,
        // Sizes in the messages follow the locale: "1,5 MB".
        locale: 'sv',
        strings: {
            prompt: 'Välj en fil eller släpp den här',
            rejectedType: (names, accept) => `${names.join(', ')} kan inte användas. Tillåtna filtyper: ${accept}.`
        }
    }
};
