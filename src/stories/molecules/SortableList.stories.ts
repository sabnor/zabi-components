import type { Meta, StoryObj } from '@storybook/sveltekit';
import SortableListStory from './SortableListStory.svelte';

const meta = {
    title: 'Design System/Molecules/SortableList',
    component: SortableListStory,
    parameters: {
        layout: 'padded',
        docs: {
            description: {
                component:
                    'A list whose order the user can change. It owns the ordering only: the drag handle, the move buttons, the keyboard model and the announcements. You render each row with the item snippet. On the handle, Arrow Up and Arrow Down move the item one place and Home and End move it to the start or the end; every move is announced in a polite live region. Dragging works with mouse and touch, and Escape cancels a drag.'
            }
        }
    },
    tags: ['autodocs'],
} satisfies Meta<typeof SortableListStory>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {
    render: (args) => ({
        Component: SortableListStory,
        props: args,
    }),
    parameters: {
        docs: {
            description: {
                story: 'Drag the handle, focus it and press the arrow keys, or use the move buttons. The buttons at the two ends are disabled.'
            }
        }
    }
};

export const CardsWithHandleInHeader: Story = {
    args: {
        cards: true,
    },
    render: (args) => ({
        Component: SortableListStory,
        props: args,
    }),
    parameters: {
        docs: {
            description: {
                story: 'With controls="manual" the list renders only your snippet, and the snippet places row.handle and row.moveButtons itself. Use it when the handle belongs inside a card header. Put them beside a header toggle, never inside another button.'
            }
        }
    }
};

export const HandleOnly: Story = {
    args: {
        cards: true,
        showMoveButtons: false,
    },
    render: (args) => ({
        Component: SortableListStory,
        props: args,
    }),
    parameters: {
        docs: {
            description: {
                story: 'A dense header can leave the move buttons out. The arrow keys on the handle still reorder, so the list stays usable without a pointer.'
            }
        }
    }
};

export const DisabledItem: Story = {
    args: {
        lockLast: true,
    },
    render: (args) => ({
        Component: SortableListStory,
        props: args,
    }),
    parameters: {
        docs: {
            description: {
                story: 'isItemDisabled turns off one item\'s own controls. Other items can still be moved past it, so use it for an item the user may not move, not for a fixed position.'
            }
        }
    }
};

export const Disabled: Story = {
    args: {
        disabled: true,
    },
    render: (args) => ({
        Component: SortableListStory,
        props: args,
    }),
    parameters: {
        docs: {
            description: {
                story: 'Disable the whole list for a reader who may not reorder. For a save in flight, return its promise from onreorder or set unavailable instead: the list then waits without dropping focus.'
            }
        }
    }
};

export const Unavailable: Story = {
    args: {
        unavailable: true,
    },
    render: (args) => ({
        Component: SortableListStory,
        props: args,
    }),
    parameters: {
        docs: {
            description: {
                story: 'unavailable holds the whole list for a moment, for example while the app saves. The handles and move buttons are aria-disabled: they keep focus and stay Tab stops, and no move starts. A drag that is under way is cancelled.'
            }
        }
    }
};

export const LargeControls: Story = {
    args: {
        controlSize: 'lg',
    },
    render: (args) => ({
        Component: SortableListStory,
        props: args,
    }),
    parameters: {
        docs: {
            description: {
                story: 'controlSize sets the handle and the move buttons to 32, 40 or 48px, the scale of Button and IconButton. On a touch screen sm and md are 44px.'
            }
        }
    }
};

export const Translated: Story = {
    args: {
        translated: true,
    },
    render: (args) => ({
        Component: SortableListStory,
        props: args,
    }),
    parameters: {
        docs: {
            description: {
                story: 'Every built-in string comes from the strings prop: the handle name and its description, the move button names, and the announcements for a move, a refused move, a cancelled drag and a key pressed at either end. Pass only the ones you translate.'
            }
        }
    }
};

export const WaitsForAnswer: Story = {
    args: {
        answer: 'accept',
    },
    render: (args) => ({
        Component: SortableListStory,
        props: args,
    }),
    parameters: {
        docs: {
            description: {
                story: 'onreorder returns a promise. The row moves at once and is busy until the promise settles, and the list takes no other move meanwhile. The move is announced when it is accepted. The button in each row calls row.moveTo(0).'
            }
        }
    }
};

export const RefusedMove: Story = {
    args: {
        answer: 'refuse',
    },
    render: (args) => ({
        Component: SortableListStory,
        props: args,
    }),
    parameters: {
        docs: {
            description: {
                story: 'The promise resolves to false, so the previous order comes back, focus stays in the row and the live region says that the move was not saved. A rejected promise does the same.'
            }
        }
    }
};
