import type { Meta, StoryObj } from '@storybook/sveltekit';
import TopNavbar from '../../components/organisms/TopNavbar.svelte';
import Star from '@lucide/svelte/icons/star';

const meta = {
    title: 'Design System/Organisms/TopNavbar/Inline nav',
    component: TopNavbar,
    parameters: {
        docs: {
            description: {
                component:
                    'TopNavbar with its built-in link list. Pass an items array and the bar renders the links, marks the current page and collapses into a menu on small screens.'
            }
        },
        layout: 'padded'
    },
    tags: ['autodocs'],
    argTypes: {
        navVariant: {
            control: 'select',
            options: ['header', 'sidebar'],
            description: 'Layout for built-in link list'
        }
    }
} satisfies Meta<typeof TopNavbar>;

export default meta;
type Story = StoryObj<typeof meta>;

const sampleItems = [
    { label: 'Home', href: '/' },
    { label: 'About', href: '/about' },
    { label: 'Services', href: '/services' },
    { label: 'Contact', href: '/contact' }
];

const sampleItemsWithIcons = [
    { label: 'Home', href: '/', icon: Star },
    { label: 'About', href: '/about', icon: Star },
    { label: 'Services', href: '/services', icon: Star }
];

export const EmbeddedHeader: Story = {
    args: {
        embedded: true,
        'aria-label': 'Primary',
        navVariant: 'header',
        items: sampleItems,
        currentPath: '/'
    }
};

export const EmbeddedWithIcons: Story = {
    args: {
        embedded: true,
        'aria-label': 'Primary',
        navVariant: 'header',
        items: sampleItemsWithIcons,
        currentPath: '/'
    }
};

export const EmbeddedSidebar: Story = {
    args: {
        embedded: true,
        'aria-label': 'Section',
        navVariant: 'sidebar',
        items: sampleItems,
        currentPath: '/about'
    }
};

export const EmbeddedCurrentPath: Story = {
    args: {
        embedded: true,
        'aria-label': 'Primary',
        navVariant: 'header',
        items: sampleItems,
        currentPath: '/services'
    }
};

export const EmbeddedEmpty: Story = {
    args: {
        embedded: true,
        'aria-label': 'Primary',
        navVariant: 'header',
        items: [],
        currentPath: ''
    }
};
