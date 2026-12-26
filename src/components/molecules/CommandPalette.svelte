<script lang="ts" generics="T extends CommandPaletteItem = CommandPaletteItem">
    import Search from "@lucide/svelte/icons/search";
    import X from "@lucide/svelte/icons/x";
    import { tick, untrack } from "svelte";
    import type { HTMLAttributes } from "svelte/elements";
    import IconButton from "../atoms/IconButton.svelte";
    import Input from "../atoms/Input.svelte";
    import { cn } from "../util/cn.js";
    import { isDevBuild } from "../util/app-shell.js";
    import {
        COMMAND_PALETTE_ANNOUNCE_DELAY,
        commandPaletteMatches,
        DEFAULT_COMMAND_PALETTE_STRINGS,
        groupCommands,
        isApplePlatform,
        isComposingKey,
        isTextEntry,
        parseShortcut,
        repeatedCommandIds,
        shortcutHasModifier,
        shortcutMatches,
        type CommandPaletteCloseReason,
        type CommandPaletteItem,
        type CommandPaletteSelectDetail,
        type CommandPaletteStrings,
    } from "../util/command-palette.js";
    import { topOverlayPanel, type ReturnFocusTarget } from "../util/focus-utils.js";
    import { watchKeyboardInset } from "../util/keyboard-inset.js";
    import type { ModalPresentation } from "../util/modal.js";
    import { generateId } from "../util/ssr-safe.js";
    import { zabiCommonStrings, zabiStringsFor } from "../util/zabi-strings.js";
    import Modal from "./Modal.svelte";

    /**
     * A dialog with a search field over a list of commands: the user types to
     * narrow the list, moves through it with the arrow keys and runs a
     * command with Enter or a press.
     *
     * ```svelte
     * <CommandPalette bind:open {items} shortcut="mod+k" onselect={({ item }) => run(item)} />
     * ```
     *
     * It is a Modal, and the overlay, the focus trap, the scroll lock, the
     * portal and the return of focus are the Modal's. The field is a
     * combobox that keeps focus; the list is a listbox, and the command the
     * arrow keys are on is named to a screen reader through
     * `aria-activedescendant`.
     *
     * Other attributes (`id`, `data-*`, ...) land on the `role="dialog"` panel.
     */
    type Props = Omit<
        HTMLAttributes<HTMLDivElement>,
        // `onselect` and `onclose` are also native events; ours replace them.
        "class" | "title" | "role" | "children" | "onselect" | "onclose" | "onclick" | "onkeydown"
    > & {
        /** The commands, in the order they are listed. */
        items: T[];
        /** Whether it is open. Bindable. */
        open?: boolean;
        /**
         * The text in the search field. Bindable: read it to load commands
         * for what is typed. It is cleared when the palette closes.
         */
        query?: string;
        /**
         * Decides whether a command is listed for the text in the field,
         * which it is given as typed. The default looks for the text, without
         * the spaces around it, as a part of the label or of a keyword,
         * ignoring case and accents; a minor release may make it match more.
         * Pass a function of your own for matching that has to stay as it
         * is, and `() => true` when `items` is already the answer to `query`.
         */
        filter?: (item: T, query: string) => boolean;
        /**
         * Set while commands are being loaded: the palette says so under the
         * list, and does not say that nothing was found. A screen reader
         * hears it only when it lasts: the live region speaks once the list
         * has been still for half a second.
         *
         * While it is set, no command is the active one: what is listed is
         * the answer to an earlier text, so Enter and the arrow keys do
         * nothing and the field has no `aria-activedescendant`. A press on a
         * command still runs it. When it is cleared, the first command that
         * can be run becomes the active one.
         */
        loading?: boolean;
        /**
         * A key that opens the palette from anywhere on the page, and closes
         * it again: modifiers and one key joined with `+`, as in `mod+k`.
         * The modifiers are `mod` (Command on an Apple device, Control
         * elsewhere), `ctrl`, `meta`, `alt` and `shift`, and no other name.
         * The key is the character it types, or `space`; `+` alone or last
         * (`ctrl++`) is the plus key. A letter or a digit is also matched by
         * its place on the keyboard where the layout types something else
         * there. A shortcut without Control, Command or Alt (`/`) is left
         * alone while focus is in a text field, and none is taken while
         * another modal overlay is open. None by default; set it back to
         * `undefined` to take it away.
         */
        shortcut?: string;
        /**
         * How it is shown, as on Modal: `auto` (the default) is a sheet on a
         * phone and the dialog everywhere else; `dialog` and `sheet` are
         * always that.
         */
        presentation?: ModalPresentation;
        /** Render it in `document.body`, as on Modal. On by default. */
        portal?: boolean;
        /** Where focus goes when it closes, as on Modal. Without it, back to what had focus when it opened. */
        returnFocus?: ReturnFocusTarget;
        /** Every word the palette says by itself. */
        strings?: Partial<CommandPaletteStrings>;
        /** Called with the command the user ran, after the command's own `onselect`. The palette then closes. */
        onselect?: (detail: CommandPaletteSelectDetail<T>) => void;
        /**
         * Called when the palette closes itself for another reason than a
         * command: Escape, the backdrop, the close button, a swipe down on
         * the sheet, or the shortcut.
         */
        onclose?: (detail: { reason: CommandPaletteCloseReason }) => void;
        /** Extra classes for the dialog panel. */
        class?: string;
    };

    let {
        items,
        open = $bindable<Exclude<Props["open"], undefined>>(),
        query = $bindable<Exclude<Props["query"], undefined>>(),
        filter,
        loading = false,
        shortcut,
        presentation = "auto",
        portal = true,
        returnFocus,
        strings,
        onselect,
        onclose,
        class: className = "",
        ...restProps
    }: Props = $props();

    // No fallback on a bindable prop (see Modal): applied here instead.
    const applyDefaults = () => {
        if (open === undefined) open = false;
        if (query === undefined) query = "";
    };
    applyDefaults();
    $effect.pre(applyDefaults);

    const provided = zabiStringsFor("commandPalette");
    const words = $derived({ ...DEFAULT_COMMAND_PALETTE_STRINGS, ...provided(), ...strings });
    const common = zabiCommonStrings();

    /** Two rows of 44px: the least the list is given over a keyboard. */
    const MIN_LIST_ROOM = 88;

    const baseId = generateId("command-palette");
    const listId = `${baseId}-listbox`;
    const optionId = (index: number) => `${baseId}-option-${index}`;
    const groupId = (index: number) => `${baseId}-group-${index}`;

    const matches = $derived(filter ?? commandPaletteMatches);
    const sections = $derived(groupCommands(items.filter((item) => matches(item, query))));
    /** The listed commands in the order they are drawn, which is the order the arrow keys take. */
    const listed = $derived(sections.flatMap((section) => section.items));
    const positions = $derived(new Map(listed.map((item, index) => [item.id, index])));
    const runnable = $derived(listed.filter((item) => !item.disabled));

    /**
     * The command the user moved to. The active command is that one while it
     * is listed and can be run, and the first that can be run otherwise: the
     * top match after every key typed. While `loading` is set there is none:
     * the list is the answer to an earlier text, and Enter pressed right
     * after typing would run its first row.
     */
    let chosenId = $state<string>();
    const activeItem = $derived(loading ? undefined : (runnable.find((item) => item.id === chosenId) ?? runnable[0]));
    const activeIndex = $derived(activeItem ? (positions.get(activeItem.id) ?? -1) : -1);

    const status = $derived(
        loading ? words.loading : listed.length === 0 ? words.empty : words.results(listed.length),
    );

    /**
     * What the live region holds: `status`, once it has stayed the same for
     * `COMMAND_PALETTE_ANNOUNCE_DELAY`. Said after every key, a screen reader
     * reads counts the user has typed past, and "Loading" and a count in
     * turn while the app loads commands for each key.
     */
    let announcement = $state("");
    $effect(() => {
        if (!open) {
            announcement = "";
            return;
        }
        const settled = status;
        const timer = setTimeout(() => {
            announcement = settled;
        }, COMMAND_PALETTE_ANNOUNCE_DELAY);
        return () => clearTimeout(timer);
    });

    /** The palette's own content while it is open: how it knows its overlay from another. */
    let content = $state<HTMLElement | null>();

    // Two commands with one `id` are one row to the list. Said once per set of commands.
    $effect(() => {
        if (!isDevBuild()) return;
        const repeated = repeatedCommandIds(items);
        if (repeated.length === 0) return;
        console.warn(
            `[zabi-components] CommandPalette: more than one command has the id ${repeated.map((id) => JSON.stringify(id)).join(", ")}. Give each command its own \`id\`.`,
        );
    });

    // What was moved to belongs to the list before: the answer starts from its top.
    $effect.pre(() => {
        if (loading) untrack(() => (chosenId = undefined));
    });

    /**
     * Room for the list while an on-screen keyboard covers part of the
     * screen, in px. The list has one height so that the field does not move
     * as the list is narrowed; on a small phone with the keyboard up that
     * height is more than the sheet has left, and the sheet would scroll
     * around a list that scrolls. So the list gets what is left, and not
     * less than two rows.
     */
    let listBox = $state<HTMLElement | null>();
    let room = $state<number>();
    $effect(() => {
        const box = listBox;
        if (!open || !box) return;
        const stop = watchKeyboardInset((inset) => {
            const panel = box.closest<HTMLElement>('[role="dialog"]');
            const scroller = content?.parentElement;
            const root = panel?.parentElement;
            if (inset === 0 || !panel || !scroller || !root) {
                room = undefined;
                return;
            }
            // The overlay has already been moved clear of the keyboard: its box is the screen that is left.
            const rootStyle = getComputedStyle(root);
            const screen = root.clientHeight - parseFloat(rootStyle.paddingTop) - parseFloat(rootStyle.paddingBottom);
            // Everything of the panel that is not the list, whether or not the panel is cut short now.
            const around = panel.offsetHeight - scroller.clientHeight + (scroller.scrollHeight - box.offsetHeight);
            room = Math.max(MIN_LIST_ROOM, Math.floor(screen - around));
        });
        return () => {
            stop();
            room = undefined;
        };
    });

    // The text is the user's for one opening: closed, the palette forgets it.
    let wasOpen = untrack(() => open);
    $effect.pre(() => {
        const isOpen = open;
        untrack(() => {
            if (wasOpen && !isOpen) {
                if (query !== "") query = "";
                chosenId = undefined;
            }
            wasOpen = isOpen;
        });
    });

    $effect(() => {
        const keys = shortcut;
        if (!keys) return;
        if (!parseShortcut(keys)) {
            if (isDevBuild()) {
                console.warn(
                    `[zabi-components] CommandPalette: the shortcut ${JSON.stringify(keys)} cannot be read, so no key opens the palette. Write modifiers and one key joined with +, as in "mod+k": the modifiers are mod, ctrl, meta, alt and shift.`,
                );
            }
            return;
        }
        const apple = isApplePlatform();
        const takenInText = shortcutHasModifier(keys);
        const handle = (event: KeyboardEvent) => {
            if (event.defaultPrevented || event.repeat || isComposingKey(event)) return;
            if (!shortcutMatches(event, keys, apple)) return;
            if (!takenInText && isTextEntry(event.target)) return;
            // Another modal overlay is on top: of the page, or of the palette. The key is not ours.
            const top = topOverlayPanel();
            if (top && !(content && top.contains(content))) return;
            event.preventDefault();
            if (open) {
                open = false;
                onclose?.({ reason: "shortcut" });
            } else {
                open = true;
            }
        };
        window.addEventListener("keydown", handle);
        return () => window.removeEventListener("keydown", handle);
    });

    function handleInput(event: Event) {
        query = (event.target as HTMLInputElement).value;
        chosenId = undefined;
    }

    async function moveTo(item: T | undefined) {
        if (!item) return;
        chosenId = item.id;
        await tick();
        const index = positions.get(item.id);
        // jsdom has no scrollIntoView.
        if (index !== undefined) document.getElementById(optionId(index))?.scrollIntoView?.({ block: "nearest" });
    }

    function step(by: 1 | -1) {
        const count = runnable.length;
        if (count === 0 || loading) return;
        const from = activeItem ? runnable.indexOf(activeItem) : -1;
        void moveTo(runnable[(from + by + count) % count]);
    }

    function handleFieldKeydown(event: KeyboardEvent) {
        if (event.defaultPrevented || isComposingKey(event)) return;
        // With a modifier the key is the text field's: Shift+Home selects to the start of the text.
        if (event.shiftKey || event.ctrlKey || event.metaKey || event.altKey) return;
        if (event.key === "ArrowDown") {
            event.preventDefault();
            step(1);
        } else if (event.key === "ArrowUp") {
            event.preventDefault();
            step(-1);
        } else if (event.key === "Home") {
            if (runnable.length === 0 || loading) return;
            event.preventDefault();
            void moveTo(runnable[0]);
        } else if (event.key === "End") {
            if (runnable.length === 0 || loading) return;
            event.preventDefault();
            void moveTo(runnable[runnable.length - 1]);
        } else if (event.key === "Enter") {
            if (activeIndex < 0) return;
            event.preventDefault();
            // A press on the element itself, so a link is followed as a link.
            document.getElementById(optionId(activeIndex))?.click();
        }
    }

    /**
     * Escape with a text in the field clears the text and keeps the palette
     * open; the Modal sees the key as handled. With no text it is the
     * Modal's, which closes. An Escape that belongs to an input method
     * (it cancels the text being composed) does neither: it is marked as
     * handled, so the Modal or the sheet around the palette leaves it too.
     */
    function handleKeydown(event: KeyboardEvent) {
        if (event.key !== "Escape" || event.defaultPrevented) return;
        if (isComposingKey(event)) {
            event.preventDefault();
            return;
        }
        if (query === "") return;
        event.preventDefault();
        query = "";
        chosenId = undefined;
    }

    function run(item: T, event: Event) {
        if (item.disabled) {
            event.preventDefault();
            return;
        }
        item.onselect?.({ item });
        onselect?.({ item });
        open = false;
    }

    /** The pointer over a command makes it the active one. Not while loading: there is none then. */
    function point(item: T) {
        if (!loading && !item.disabled && chosenId !== item.id) chosenId = item.id;
    }

    function closeFromButton() {
        open = false;
        onclose?.({ reason: "close-button" });
    }
</script>

{#snippet optionContent(item: T, isActive: boolean)}
    {@const Icon = item.icon}
    <!-- With forced colours the active row is the system's Highlight, and what is on it has to be
    HighlightText: the icon and the hint have a colour of their own, so they say it themselves.
    A disabled row is GrayText, the system's colour for what cannot be used. Important, because the
    role classes (`text-headline`, `text-description`) are outside the layers and would win.
    The label has what room the hint leaves and wraps; the hint has at most two fifths of the row,
    wraps between words (and inside one that is longer than its line) and ends at the row's end. -->
    {@const quiet = cn(
        !item.disabled && "text-description",
        item.disabled && "forced-colors:text-[color:GrayText]!",
        isActive && "forced-colors:text-[color:HighlightText]!",
    )}
    {#if Icon}
        <span class={cn("shrink-0", quiet)} aria-hidden="true" data-command-icon>
            <Icon size={16} />
        </span>
    {/if}
    <span class="min-w-0 flex-1 break-words" data-command-label>{item.label}</span>
    {#if item.hint}
        <span class={cn("[max-inline-size:40%] shrink-0 text-end text-xs [overflow-wrap:anywhere]", quiet)} data-command-hint>{item.hint}</span>
    {/if}
{/snippet}

{#snippet option(item: T)}
    {@const index = positions.get(item.id) ?? 0}
    {@const isActive = index === activeIndex}
    {@const classes = cn(
        "flex min-h-10 items-center gap-3 rounded-control px-3 py-2 text-start text-sm no-underline pointer-coarse:min-h-11",
        item.disabled
            ? "cursor-not-allowed text-action-disabled-text forced-colors:text-[color:GrayText]!"
            : "cursor-pointer text-body",
        // `forced-color-adjust-none`: with forced colours Chromium paints a box of the page's colour
        // behind text, which covered the fill behind the label and the hint. The row opts out, as the
        // checked segment of SegmentedControl and the chosen day of Calendar do, and so everything on
        // it names a system colour itself.
        isActive &&
            "bg-surface-active text-headline forced-color-adjust-none forced-colors:bg-[Highlight] forced-colors:text-[color:HighlightText]!",
    )}
    <!-- Focus stays in the field: the option is pressed, never focused, and the keys are the field's.
    One branch per tag: a dynamic element is taken out and put back when the page hydrates. -->
    {#if item.href}
        <!-- svelte-ignore a11y_click_events_have_key_events -->
        <a
            id={optionId(index)}
            role="option"
            href={item.disabled ? undefined : item.href}
            tabindex={-1}
            aria-selected={isActive}
            aria-disabled={item.disabled ? "true" : undefined}
            class={classes}
            onclick={(event: MouseEvent) => run(item, event)}
            onpointermove={() => point(item)}
        >
            {@render optionContent(item, isActive)}
        </a>
    {:else}
        <!-- svelte-ignore a11y_click_events_have_key_events, a11y_interactive_supports_focus -->
        <div
            id={optionId(index)}
            role="option"
            aria-selected={isActive}
            aria-disabled={item.disabled ? "true" : undefined}
            class={classes}
            onclick={(event: MouseEvent) => run(item, event)}
            onpointermove={() => point(item)}
        >
            {@render optionContent(item, isActive)}
        </div>
    {/if}
{/snippet}

<Modal
    bind:open
    title=""
    showClose={false}
    size="lg"
    {presentation}
    {portal}
    {returnFocus}
    initialFocus="[data-command-palette-input]"
    aria-label={words.label}
    class={className}
    onclose={({ reason }) => onclose?.({ reason })}
    {...restProps}
    onbeforeclose={undefined}
>
    <!-- svelte-ignore a11y_no_static_element_interactions -->
    <div class="flex flex-col gap-3" data-command-palette bind:this={content} onkeydown={handleKeydown}>
        <div class="flex items-center gap-2">
            <div class="min-w-0 flex-1">
                <Input
                    value={query}
                    size="lg"
                    placeholder={words.placeholder}
                    aria-label={words.searchLabel}
                    autocomplete="off"
                    autocapitalize="off"
                    autocorrect="off"
                    spellcheck={false}
                    enterkeyhint="go"
                    role="combobox"
                    aria-autocomplete="list"
                    aria-expanded={listed.length > 0}
                    aria-controls={listed.length > 0 ? listId : undefined}
                    aria-activedescendant={activeIndex >= 0 ? optionId(activeIndex) : undefined}
                    data-command-palette-input
                    oninput={handleInput}
                    onkeydown={handleFieldKeydown}
                >
                    {#snippet leading()}
                        <Search size={18} class="text-description" aria-hidden="true" />
                    {/snippet}
                </Input>
            </div>
            <IconButton size="md" variant="ghost" label={common().close} onclick={closeFromButton}>
                <X size={20} aria-hidden="true" />
            </IconButton>
        </div>
        <!-- One height whatever is listed, so the field does not move as the list is narrowed;
        less only while a keyboard leaves no room for it (`room`). A press in it does not take
        focus from the field. -->
        <!-- svelte-ignore a11y_no_static_element_interactions -->
        <div
            bind:this={listBox}
            class="flex h-[min(22rem,45dvh)] flex-col"
            style:max-height={room === undefined ? undefined : `${room}px`}
            onmousedown={(event) => event.preventDefault()}
        >
            {#if listed.length > 0}
                <div
                    id={listId}
                    role="listbox"
                    aria-label={words.listLabel}
                    aria-busy={loading ? "true" : undefined}
                    class="min-h-0 flex-1 overflow-y-auto overscroll-contain"
                >
                    {#each sections as section, sectionIndex (section.group ?? "")}
                        {#if section.group}
                            <div role="group" aria-labelledby={groupId(sectionIndex)} class="pt-2 first:pt-0">
                                <div
                                    id={groupId(sectionIndex)}
                                    role="presentation"
                                    class="px-3 py-1 text-xs font-medium text-description"
                                >
                                    {section.group}
                                </div>
                                {#each section.items as item (item.id)}
                                    {@render option(item)}
                                {/each}
                            </div>
                        {:else}
                            {#each section.items as item (item.id)}
                                {@render option(item)}
                            {/each}
                        {/if}
                    {/each}
                </div>
            {/if}
            {#if loading || listed.length === 0}
                <div
                    class={cn(
                        "shrink-0 px-3 py-2 text-sm text-description",
                        listed.length === 0 && "flex flex-1 items-center justify-center text-center",
                    )}
                    data-command-palette-status
                >
                    {loading ? words.loading : words.empty}
                </div>
            {/if}
        </div>
        <span class="sr-only" aria-live="polite" data-command-palette-live>{announcement}</span>
    </div>
</Modal>
