<script lang="ts">
    import ArrowRight from "@lucide/svelte/icons/arrow-right";
    import Check from "@lucide/svelte/icons/check";
    import { tick, untrack, type Component, type Snippet } from "svelte";
    import type { HTMLAttributes } from "svelte/elements";
    import { INNER_RING } from "../util/inner-ring.js";
    import ListItemLeading from "./ListItemLeading.svelte";

    export interface ListItemData {
        id: string;
        label: string;
        description?: string;
        href?: string;
        icon?: Component<{ size?: number; class?: string }>;
        /** Leading image; wins over `icon` when both are set. */
        avatar?: string;
        /** `avatar` alt text; `""` if decorative. */
        avatarAlt?: string;
        /**
         * Leading picture drawn in the round, in place of an address: an
         * inline SVG. Wins over `avatar` and `icon`. Decorative unless
         * `avatarAlt` is set, which then names it.
         */
        avatarPicture?: Snippet;
        target?: "_self" | "_blank" | "_parent" | "_top";
        rel?: string;
        disabled?: boolean;
        /**
         * Cannot be used now, and says why: a press does nothing (no
         * `onclick`, no link followed), but the row keeps focus and stays a
         * Tab stop, as `aria-disabled`, so a keyboard and a screen reader
         * reach it. Give the reason in `description`, which is not dimmed.
         * Use `disabled` for a row nobody has to find; it wins over this. A
         * row with nothing to press is only drawn that way.
         */
        unavailable?: boolean;
    }

    /**
     * Other attributes (`id`, `data-*`, `aria-*`, event handlers) land on the
     * row's link, button or plain box, not on the box around it that `actions`
     * makes. Not `class`: it would replace the row's own.
     */
    interface Props extends Omit<HTMLAttributes<HTMLElement>, "class" | "children" | "onclick"> {
        item: ListItemData;
        selected?: boolean;
        /**
         * Shape of the leading image or picture: `circle` (default), `square`
         * (no rounding, and the image is fitted whole, never cropped: album
         * art) or `rounded` (the control radius, image covers the box).
         */
        leadingShape?: "circle" | "square" | "rounded";
        /**
         * Selected state of a button row (`onclick`, no `href`): sets
         * `aria-pressed`, fills the row and adds a check mark and a bolder
         * label, so it does not rely on colour alone. Ignored on links and
         * plain rows.
         */
        pressed?: boolean;
        /** Makes the description an `aria-live="polite"` region, for text that changes after the row is shown. */
        descriptionLive?: boolean;
        /** The arrow at the end of a row that can be pressed. A row with nothing to do never has one. */
        showArrow?: boolean;
        /**
         * No padding at the sides and square corners, so the row's text starts
         * and ends where the text of the page does, and the divider next to it
         * is as wide. Height and states stay; the hover and selected fills end
         * at the text too, and the row's focus ring is drawn inside it. For a
         * list straight on the page, not inside a `list-group`, whose border
         * the text would touch.
         */
        flush?: boolean;
        /**
         * Drawn in place of the text of `item.label`, in its place and style,
         * for markup of your own: a name in `<bdi translate="no">`, a
         * `<mark>` around what a search found, an icon with a text for a
         * screen reader. The text in it is part of the row's accessible name,
         * as the label is. `item.label` is then not drawn, and still needed:
         * it is the row in plain text, for code that gets the item, such as
         * `onclick`. Use inline
         * elements such as `span`. It is inside the link or button of a row
         * that can be pressed, so no link and no control: those go in `actions`.
         */
        labelContent?: Snippet;
        /**
         * The same for `item.description`, drawn under the label, also when
         * the item has no description: a part in bold, a `<time>`, a Badge.
         * It is inside the link or button too. With `descriptionLive` a
         * change in it is read out.
         */
        descriptionContent?: Snippet;
        /**
         * Shown before the chevron when `showArrow` is true. It is drawn inside
         * the link or button of a row that can be pressed, so it is for text,
         * a badge or an icon. A control goes in `actions`.
         */
        trailing?: Snippet;
        /**
         * Controls of the row that are not the row itself: a switch, a second
         * button, a menu. They are drawn at the end, beside the link or
         * button and not inside it, so a row that opens and also has a switch
         * is valid HTML and each control is a Tab stop of its own, after the
         * row. Each control needs a name that says which row it belongs to.
         */
        actions?: Snippet;
        /**
         * Called when the row is pressed. A row with neither this nor
         * `item.href` has nothing to do: it is plain content, not a button.
         */
        onclick?: (item: ListItemData, event: MouseEvent) => void;
    }

    let {
        item,
        selected = false,
        leadingShape = "circle",
        pressed,
        descriptionLive = false,
        showArrow = true,
        flush = false,
        labelContent,
        descriptionContent,
        trailing,
        actions,
        onclick,
        ...restProps
    }: Props = $props();

    /**
     * A row is a link with `item.href`, a button with `onclick`, and otherwise
     * plain content: it used to be a focusable button with a pointer cursor
     * and an arrow, and nothing happened when it was pressed.
     */
    const interactive = $derived(!!item.href || !!onclick);

    /** `unavailable`, without `disabled`: it cannot be pressed, and is still where focus is (see Button). */
    const isHeld = $derived(!!item.unavailable && !item.disabled);

    /**
     * A held link has no `href`, so it is a Tab stop only by `tabindex`. The
     * browser takes focus from an element the moment it stops being
     * focusable, so the `tabindex` goes on before the `href` comes off (their
     * order in the markup) and stays one update after it is back.
     */
    let keepsTabStop = $state(false);
    $effect.pre(() => {
        if (isHeld) {
            keepsTabStop = true;
        } else if (untrack(() => keepsTabStop)) {
            void tick().then(() => (keepsTabStop = false));
        }
    });

    /** Dimmed on a held row: the parts one by one, so the description, with the reason, stays readable. */
    const dimmed = $derived(isHeld ? "opacity-50" : "");

    const isPressed = $derived(!!onclick && !item.href && pressed === true);
    const leadingClass = $derived(
        leadingShape === "square" ? "rounded-none" : leadingShape === "rounded" ? "rounded-control" : "rounded-full",
    );
    const imageFit = $derived(leadingShape === "square" ? "object-contain" : "object-cover");

    /** The shell of a row: its box, its corner and its edge. */
    const shell = $derived(
        // The container radius, or the one a `.list-group` shell around the list
        // hands down so the row is concentric with it (see app.css).
        // The 1px border is kept so the row's height and text do not move, but
        // it is transparent: rows are told apart by the divider between them
        // (app.css), and a bordered row inside a bordered shell was two
        // outlines. `--zabi-list-row-border-color` puts the 8.1 edge back.
        // A flush row has that border above and below only: at the sides it
        // would move the text 1px in.
        `flex w-full items-center ${
            flush ? "rounded-none border-y" : "rounded-[var(--zabi-list-row-radius,var(--radius-container))] border"
        } transition-colors duration-(--duration-base)`,
    );
    /** What is inside the shell: the leading picture, the text, the trailing content. */
    const content = $derived(`group flex items-center gap-3 ${flush ? "py-3" : "px-4 py-3 pr-5"} text-left`);
    /**
     * The keyboard's ring. A flush row may fill a box that clips what is
     * outside it, so its ring is drawn just inside, at every side alike.
     */
    const FLUSH_RING = `focus-ring ${INNER_RING}`;
    /**
     * A shadow inside the row is painted under what is in the row, so a
     * picture at its start covered that side of the ring. The same ring is
     * drawn once more on a layer over the content.
     */
    const RING_OVER_PICTURE =
        "relative focus-visible:after:pointer-events-none focus-visible:after:absolute focus-visible:after:inset-0 focus-visible:after:rounded-[inherit] focus-visible:after:shadow-[inset_0_0_0_2px_var(--zabi-focus-ring-color)] focus-visible:after:content-['']";
    const ring = $derived.by(() => {
        if (!flush) return "focus-ring";
        return item.avatarPicture || item.avatar || item.icon ? `${FLUSH_RING} ${RING_OVER_PICTURE}` : FLUSH_RING;
    });
    const EDGE = "border-[color:var(--zabi-list-row-border-color,transparent)]";
    const CHOSEN = "bg-action-primary-subtle border-action-primary";

    const itemClasses = $derived.by(() => {
        const baseClasses = `${shell} ${content}`;
        if (!interactive) {
            const tone = selected ? CHOSEN : EDGE;
            return `${baseClasses} ${tone} ${item.disabled ? "opacity-50" : ""}`.trim();
        }
        const cursorClasses = item.disabled
            ? "cursor-not-allowed opacity-50"
            : isHeld
              ? "cursor-not-allowed"
              : "cursor-pointer";
        // A selected row keeps its fill under keyboard focus, which the focus
        // ring already shows; the hover tint is for rows with no fill. The two
        // never share an element, and neither does the selected border with
        // `border-border`: beside each other the second of each pair lost.
        //
        // Hover is for a pointer that can hover (the hand-written rule is
        // gated on it, so the tint does not stay on after a tap); the pressed
        // fill is for every pointer, and is what a finger sees.
        const stateClasses = selected || isPressed
            ? isHeld
                ? CHOSEN
                : `${CHOSEN} active:bg-action-primary-subtle-active`
            : item.disabled || isHeld
              ? EDGE
              : `${EDGE} hover:bg-surface-hover focus-visible:bg-surface-hover active:bg-surface-active`;
        return `${ring} ${baseClasses} ${cursorClasses} ${stateClasses}`.trim();
    });

    /**
     * With `actions` the shell is a box of its own that holds the link or
     * button and, beside it, the actions. The box has the corner, the edge
     * and the selected fill; the link or button fills the rest of it and has
     * the hover and pressed tints, so a pointer over a switch does not light
     * the row up as if a press there would open it.
     */
    const shellClasses = $derived(
        `${shell} ${flush ? "gap-2" : "gap-2 pe-4"} ${selected || isPressed ? CHOSEN : EDGE}`,
    );
    const pressableClasses = $derived.by(() => {
        const base = `${content} min-w-0 flex-1 self-stretch rounded-[inherit] transition-colors duration-(--duration-base)`;
        if (!interactive) return `${base} ${item.disabled ? "opacity-50" : ""}`.trim();
        const cursorClasses = item.disabled
            ? "cursor-not-allowed opacity-50"
            : isHeld
              ? "cursor-not-allowed"
              : "cursor-pointer";
        const stateClasses = selected || isPressed
            ? isHeld
                ? ""
                : "active:bg-action-primary-subtle-active"
            : item.disabled || isHeld
              ? ""
              : "hover:bg-surface-hover focus-visible:bg-surface-hover active:bg-surface-active";
        return `${ring} ${base} ${cursorClasses} ${stateClasses}`.trim();
    });

    const ariaCurrent = $derived(item.href && selected ? "page" : undefined);

    const rel = $derived.by(() => {
        if (item.rel) {
            return item.rel;
        }
        if (item.target === "_blank") {
            return "noopener noreferrer";
        }
        return undefined;
    });

    const handleItemClick = (event: MouseEvent): void => {
        if (item.disabled) {
            event.preventDefault();
            return;
        }
        // Not `disabled`, so the press reaches it: it ends here.
        if (isHeld) {
            event.preventDefault();
            event.stopPropagation();
            return;
        }
        onclick?.(item, event);
    };
</script>

{#snippet rowContent()}
    {#if item.avatarPicture}
        <ListItemLeading class={isHeld ? `${leadingClass} ${dimmed}` : leadingClass}>
            <span
                class="flex size-full items-center justify-center"
                role={item.avatarAlt ? "img" : undefined}
                aria-label={item.avatarAlt || undefined}
                aria-hidden={item.avatarAlt ? undefined : "true"}
            >
                {@render item.avatarPicture()}
            </span>
        </ListItemLeading>
    {:else if item.avatar}
        <ListItemLeading class={isHeld ? `${leadingClass} ${dimmed}` : leadingClass}>
            <img
                src={item.avatar}
                alt={item.avatarAlt ?? ""}
                class="block size-full min-h-0 min-w-0 {imageFit}"
                loading="lazy"
                decoding="async"
            />
        </ListItemLeading>
    {:else if item.icon}
        <ListItemLeading class={dimmed}>
            <span aria-hidden="true">
                <item.icon size={16} />
            </span>
        </ListItemLeading>
    {/if}
    <span class="min-w-0 flex-1">
        <span
            class="block text-sm text-headline {isHeld
                ? 'opacity-50 forced-colors:opacity-100 forced-colors:text-[color:GrayText]! '
                : ''}{isPressed ? 'font-semibold' : 'font-medium'}">{#if labelContent}{@render labelContent()}{:else}{item.label}{/if}</span
        >
        {#if descriptionContent || item.description || descriptionLive}
            <span
                class="mt-0.5 block text-sm text-description"
                aria-live={descriptionLive ? "polite" : undefined}
                >{#if descriptionContent}{@render descriptionContent()}{:else}{item.description}{/if}</span
            >
        {/if}
    </span>
    {#if trailing}
        <span class={`flex shrink-0 items-center gap-2 text-sm text-description ${dimmed}`.trim()}>
            {@render trailing()}
        </span>
    {/if}
    {#if isPressed}
        <Check size={16} class={`shrink-0 text-headline ${dimmed}`.trim()} aria-hidden="true" data-pressed-mark />
    {/if}
    {#if showArrow && interactive}
        <!-- On a flush row it stays where it is: a step to the side would take
        it past the text of the page, and past a page with no margin. -->
        <ArrowRight
            size={16}
            class={flush || isHeld
                ? `shrink-0 text-description ${dimmed}`.trim()
                : "shrink-0 text-description transition-transform duration-(--duration-base) group-hover:translate-x-1 group-focus-visible:translate-x-1"}
            aria-hidden="true"
        />
    {/if}
{/snippet}

{#snippet row(classes: string, mark: boolean)}
    {#if item.href}
        <!-- A held link has no address, keeps its role and is a Tab stop by
        `tabindex`, which is written before `href` is taken away. -->
        <a
            tabindex={item.disabled ? -1 : isHeld || keepsTabStop ? 0 : undefined}
            href={isHeld ? undefined : item.href}
            role={isHeld ? "link" : undefined}
            target={item.target}
            {rel}
            aria-current={ariaCurrent}
            aria-disabled={item.disabled || isHeld ? "true" : undefined}
            class={classes}
            data-selected={mark && selected ? "true" : undefined}
            data-flush={mark && flush ? "" : undefined}
            onclick={handleItemClick}
            {...restProps}
        >
            {@render rowContent()}
        </a>
    {:else if onclick}
        <button
            type="button"
            class={classes}
            data-selected={mark && selected ? "true" : undefined}
            data-flush={mark && flush ? "" : undefined}
            disabled={item.disabled}
            aria-disabled={isHeld ? "true" : undefined}
            aria-pressed={pressed === undefined ? undefined : pressed}
            data-pressed={isPressed ? "true" : undefined}
            onclick={handleItemClick}
            {...restProps}
        >
            {@render rowContent()}
        </button>
    {:else}
        <!-- A plain row has no role, so `aria-disabled` on it would say nothing
        to anyone: a disabled one is only drawn dimmed. There is nothing in it to
        press, enabled or not. -->
        <div
            class={classes}
            data-selected={mark && selected ? "true" : undefined}
            data-flush={mark && flush ? "" : undefined}
            {...restProps}
        >
            {@render rowContent()}
        </div>
    {/if}
{/snippet}

{#if actions}
    <!-- The actions are beside the link or button, never inside it: a button
    in a button, or in a link, is invalid HTML, and a browser and a screen
    reader each make something different of it. In the document the row
    comes first and its actions after it, which is also the Tab order. -->
    <div
        class={shellClasses}
        data-list-row
        data-selected={selected ? "true" : undefined}
        data-flush={flush ? "" : undefined}
    >
        {@render row(pressableClasses, false)}
        <span class="flex shrink-0 items-center gap-2 text-sm text-description" data-list-row-actions>
            {@render actions()}
        </span>
    </div>
{:else}
    {@render row(itemClasses, true)}
{/if}
