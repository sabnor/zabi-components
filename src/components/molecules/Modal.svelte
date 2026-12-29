<script lang="ts">
    import { withoutRemovedProps } from "../util/removed-props.js";
    import { createCloseGate } from "../util/before-close.js";
    import { topLayerOverlay } from "../util/float.js";
    import { zabiCommonStrings } from "../util/zabi-strings.js";
    import { onMount, untrack, type Snippet } from 'svelte';
    import type { HTMLAttributes } from 'svelte/elements';
    import {
        isOpenOverlay,
        saveFocus,
        restoreFocus,
        type ReturnFocusTarget,
        focusFirstElement,
        joinOverlayStack,
        recoverStrayFocus,
    } from '../util/focus-utils.js';
    import {
        followKeyboard,
        lockBodyScroll,
        registerOverlayFooter,
        registerOverlayHeader,
        trapTabKey,
        watchScrollerNeedsFocus,
    } from '../util/overlay.js';
    import { TOUCH_HIT_AREA } from '../util/touch-target.js';
    import { generateId } from "../util/ssr-safe.js";
    import { portal as portalTo } from "../util/portal.js";
    import {
        modalOpensAsSheet,
        type ModalCloseReason,
        type ModalPresentation,
    } from "../util/modal.js";
    import BottomSheet from './BottomSheet.svelte';
    import Card from '../atoms/Card.svelte';
    import CardHeader from '../atoms/CardHeader.svelte';
    import CardContent from '../atoms/CardContent.svelte';
    import CardFooter from '../atoms/CardFooter.svelte';

    import { cn } from "../util/cn.js";
    import {
        OVERLAY_CHROME,
        OVERLAY_CLOSE_GLYPH,
        OVERLAY_TITLE_2XL,
        OVERLAY_TITLE_HYPHENS,
        OVERLAY_TITLE_WRAP,
        textIsEnlarged,
    } from "../util/overlay-chrome.js";
    type Size = 'sm' | 'md' | 'lg';

    /**
     * Anything else is an attribute of the dialog panel (`aria-describedby`,
     * `aria-busy`, `data-*`, `id`), which is where it is spread.
     */
    type Props = Omit<
        HTMLAttributes<HTMLDivElement>,
        'class' | 'title' | 'role' | 'onclick' | 'onkeydown' | 'onclose' | 'children'
    > & {
        /**
         * Whether it is open. Bindable. The browser's Back leaves the page
         * with the modal open; `createBackToClose` makes it close the modal.
         */
        open?: boolean;
        title?: string;
        /**
         * Drawn in place of the title text, for markup of your own: a
         * name in `<bdi translate=no>`, say. It is still the
         * dialog's name.
         */
        titleContent?: Snippet;
        /**
         * Extra classes for the title heading, merged after the defaults, so
         * they win. As a dialog the title is larger and lighter than in a
         * sheet (`presentation`); a size and a weight given here are the same
         * in both.
         */
        titleClass?: string;
        description?: string;
        size?: Size;
        /**
         * `alertdialog` for a dialog that interrupts to ask for a response,
         * such as a confirmation. Focus handling is the same for both.
         */
        role?: 'dialog' | 'alertdialog';
        /** Render the close button even when there is no `title`. */
        showClose?: boolean;
        /** Accessible name of the close button. */
        closeLabel?: string;
        /**
         * CSS selector, looked up inside the panel, of the control that takes
         * focus when the modal opens (a search field, or the safe choice in a
         * confirmation). Without it, or with no match, the first control does.
         */
        initialFocus?: string;
        /**
         * Where focus goes when it closes, instead of back to what opened it:
         * an element, a CSS selector, or a function returning either, called
         * as it closes, once the page has been updated (so a row that was
         * added can be found). `false` leaves focus alone, for you to place.
         * A target that is missing, hidden, disabled or inert falls back to
         * the opener, then to the nearest ancestor of it that can hold focus.
         */
        returnFocus?: ReturnFocusTarget;
        /**
         * Render the overlay in `document.body`, so an ancestor with a
         * transform, filter or clipped overflow cannot trap it; pass `false`
         * to render in place. On by default from 10.0, as on Drawer,
         * BottomSheet and PhotoViewer. The theme class belongs on `<html>` or
         * `<body>`; set lower, it does not reach a portalled modal.
         */
        portal?: boolean;
        /**
         * When false, Escape, a backdrop click and the close button do not
         * close the modal (a pending confirm, say). Focus stays trapped, and
         * setting `open` yourself still closes it.
         */
        dismissible?: boolean;
        /**
         * In a sheet (`presentation`): when false, a swipe down does not close
         * it, as on BottomSheet. Escape, the backdrop and the close button
         * still do. A dialog has no swipe. On by default.
         */
        swipeToClose?: boolean;
        /**
         * Fills the screen instead of floating over it: for a long form on a
         * phone. `true` at every width; `"mobile"` below 768px only, with the
         * usual dialog from there up. The title and the close button stay at
         * the top, the footer at the bottom, both inside the safe areas, and
         * the content scrolls between them. Everything else is the same
         * dialog: focus, Escape, `dismissible`, `portal`.
         */
        fullScreen?: boolean | 'mobile';
        /**
         * How it is shown. `dialog` (the default): the dialog. `sheet`: in a
         * BottomSheet, as tall as its content, with the grip, the swipe down
         * to close (when `dismissible`), the safe areas and the keyboard
         * handling of one. `auto`: a sheet on a phone (a touch screen narrower
         * than 640px), the dialog everywhere else; the rule Select uses.
         * Decided each time it opens and kept while it is open, so turning
         * the phone or resizing the window does not swap one for the other.
         * On the server `auto` is the dialog, and a modal that was open in
         * the markup of the server stays one until it is closed. In a sheet,
         * `size` does nothing, `fullScreen` makes the sheet full height, and
         * `onclose` may report `swipe`. `portal` is the same prop, with
         * the same default, in both.
         */
        presentation?: ModalPresentation;
        /**
         * Asked before the modal closes itself, with what the user did. Return
         * `false` to keep it open, or a promise that resolves to `false`: ask
         * "Leave without saving?" and answer when the user has. Anything else,
         * nothing at all included, closes it. While a promise is pending the
         * modal stays open and other ways to close it do nothing; one that
         * rejects, or a handler that throws, keeps it open and is reported.
         * Not asked with `dismissible={false}`, which closes nothing, or when
         * you set `open` yourself: a Cancel button of your own does its own asking.
         */
        onbeforeclose?: (detail: { reason: ModalCloseReason }) => unknown;
        /** Fired when the modal closes itself, with what the user did. */
        onclose?: (detail: { reason: ModalCloseReason }) => void;
        /**
         * Hears every keydown in the modal, after the modal has handled
         * Escape. The Tab cycle is kept either way.
         */
        onkeydown?: (event: KeyboardEvent) => void;
        /** On the `role="dialog"` panel (testing, analytics). */
        "data-testid"?: string;
        /** Extra classes for the dialog panel. */
        class?: string;
        children?: Snippet;
        footer?: Snippet;
    };

    let {
        open = $bindable<Exclude<Props["open"], undefined>>(),
        title = '',
        titleContent,
        titleClass = '',
        description = '',
        size = 'md',
        role = 'dialog',
        showClose = true,
        closeLabel: closeLabelGiven,
        initialFocus,
        returnFocus: returnFocusTo,
        portal = true,
        dismissible = true,
        swipeToClose = true,
        fullScreen = false,
        presentation = 'dialog',
        class: className = "",
        onbeforeclose,
        onclose,
        onkeydown,
        "data-testid": dataTestId = undefined,
        children,
        footer,
        ...restProps
    }: Props = $props();

    // Without the names 10.0 removed. `onclick` reported a close until then;
    // it is kept off the panel, where a callback written for the close would
    // run on every click inside the dialog.
    const panelProps = $derived(withoutRemovedProps("Modal", restProps));

    /** Words many components share: a `ZabiStringsProvider` above this one may give them; else English. */
    const common = zabiCommonStrings();
    const closeLabel = $derived(closeLabelGiven ?? common().close);

    // No fallback on a bindable prop: Svelte refuses `bind:…={undefined}` on
    // one that has a fallback (`props_invalid_value`), and a page that throws
    // while it hydrates never becomes interactive. The default is applied
    // here instead: at once, for the server and the first render, and again
    // whenever a parent hands back `undefined`.
    const applyDefaults = () => {
        if (open === undefined) open = false;
    };
    applyDefaults();
    $effect.pre(applyDefaults);

    /**
     * Whether this opening is in a sheet. Decided as `open` turns true and
     * kept until it closes: a resize across the breakpoint changes nothing
     * under the hands of the user, and focus stays where it is.
     *
     * The first render is the exception. The server cannot know the screen,
     * and the browser has to render what the server sent, so `auto` is the
     * dialog there and only `sheet` is a sheet.
     */
    let asSheet = $state(false);
    let presentationChosen = false;
    /**
     * The dialog panels of Modals in the document before this component
     * rendered, when it starts open as `auto`: a panel found among them came
     * from the server.
     */
    let renderedBefore: Set<Element> | null = null;
    function choosePresentation(firstRender: boolean) {
        if (!open) {
            presentationChosen = false;
            return;
        }
        if (presentationChosen) return;
        presentationChosen = true;
        if (!firstRender) {
            asSheet = modalOpensAsSheet(presentation);
            return;
        }
        asSheet = presentation === 'sheet';
        if (presentation === 'auto' && typeof document !== 'undefined') {
            // A page that is being hydrated has the dialog the server sent
            // for this modal in it, and it is not on the stack of open
            // overlays yet. With no such dialog in the document there is no
            // server markup to match: this is a mount in the browser, and
            // `auto` is decided now, so the content mounts once. Only the
            // panels of Modals are looked at (the server renders the marker
            // too): a dialog of the app, or another component with the
            // dialog role, is never the markup of this modal.
            const panels = Array.from(document.querySelectorAll('[data-zabi-modal]'));
            if (panels.every(isOpenOverlay)) asSheet = modalOpensAsSheet(presentation);
            else renderedBefore = new Set(panels);
        }
    }
    choosePresentation(true);
    $effect.pre(() => {
        void open;
        untrack(() => choosePresentation(false));
    });
    // Only when the first render could not tell (the dialog panel of a
    // Modal that is not an open overlay was in the document: server markup).
    // Mounted open in the browser after all, `auto` is looked up now,
    // before anything is painted; the content is rendered a second time.
    // Hydrated, the panel is the one the server sent, and it stays a dialog:
    // swapping it would be a flash for the visitor who is reading it.
    onMount(() => {
        const before = renderedBefore;
        renderedBefore = null;
        if (!before || !open || asSheet) return;
        if (modalContainer && before.has(modalContainer)) return;
        if (modalOpensAsSheet(presentation)) asSheet = true;
    });

    const modalTitleId = generateId('modal-title');
    const hasTitle = $derived(!!title || !!titleContent);
    const modalDescriptionId = generateId('modal-description');

    let modalContainer = $state<HTMLDivElement>();
    let focusActive = false;
    /** Position among the open overlays; lifts a modal opened later above the earlier ones. */
    let depth = $state(0);

    const sizeClasses = $derived(
        {
            sm: 'w-full md:w-[24rem]',
            md: 'w-full md:w-[28rem]',
            lg: 'w-full md:w-[42rem]',
        }[size] || 'w-full md:w-[28rem]',
    );

    /**
     * What `fullScreen` adds to each part: `all` at every width, `mobile`
     * below `md` only. Both are written out, because a class name put
     * together at run time is one Tailwind never sees.
     *
     * The panel is as tall as the visible screen (`dvh`: the browser's own
     * bars are not counted) and the content scrolls inside it, so the header
     * and the footer stay where they are. The content keeps 120px at least:
     * when the header and the footer leave less (a long title in very large
     * text on a small screen), the panel scrolls as a whole instead, and the
     * footer is reached by scrolling rather than not at all. The gutters are
     * in px: at 320px with enlarged text, a gutter that grew with the text
     * would leave a form no room. Each is at least the safe-area inset on its
     * side.
     */
    const FULL_SCREEN = {
        backdrop: { all: 'md:p-0', mobile: '' },
        panel: {
            all: 'h-dvh max-h-none rounded-none border-0 md:w-full md:rounded-none',
            mobile: 'max-md:h-dvh max-md:max-h-none max-md:rounded-none max-md:border-0',
        },
        card: {
            all: 'flex min-h-0 flex-1 flex-col rounded-none md:rounded-none',
            mobile: 'max-md:flex max-md:min-h-0 max-md:flex-1 max-md:flex-col max-md:rounded-none',
        },
        header: {
            all: 'shrink-0 border-b border-border pt-[max(24px,calc(env(safe-area-inset-top,0px)_+_8px))] pr-[max(24px,env(safe-area-inset-right,0px))] pl-[max(24px,env(safe-area-inset-left,0px))]',
            mobile: 'max-md:shrink-0 max-md:border-b max-md:border-border max-md:pt-[max(24px,calc(env(safe-area-inset-top,0px)_+_8px))] max-md:pr-[max(24px,env(safe-area-inset-right,0px))] max-md:pl-[max(24px,env(safe-area-inset-left,0px))]',
        },
        content: {
            all: 'flex min-h-[120px] flex-col',
            mobile: 'flex flex-col max-md:min-h-[120px] md:min-h-0',
        },
        /** From `md` up, `mobile` restates the padding of the usual dialog, whose content scrolls as well. */
        scroller: {
            all: 'min-h-0 flex-1 overflow-y-auto overscroll-contain pr-[max(24px,env(safe-area-inset-right,0px))] pl-[max(24px,env(safe-area-inset-left,0px))]',
            mobile: 'min-h-0 flex-1 overflow-y-auto overscroll-contain max-md:pr-[max(24px,env(safe-area-inset-right,0px))] max-md:pl-[max(24px,env(safe-area-inset-left,0px))] md:px-[24px]',
        },
        scrollerBelowHeader: { all: 'pt-[16px]', mobile: 'max-md:pt-[16px] md:-mt-[4px] md:pt-[4px]' },
        scrollerAtTop: {
            all: 'pt-[max(24px,calc(env(safe-area-inset-top,0px)_+_8px))]',
            mobile: 'max-md:pt-[max(24px,calc(env(safe-area-inset-top,0px)_+_8px))] md:pt-[24px]',
        },
        scrollerAboveFooter: { all: 'pb-[16px]', mobile: 'max-md:pb-[16px] md:-mb-[4px] md:pb-[4px]' },
        scrollerAtBottom: {
            all: 'pb-[max(24px,calc(env(safe-area-inset-bottom,0px)_+_8px))]',
            mobile: 'max-md:pb-[max(24px,calc(env(safe-area-inset-bottom,0px)_+_8px))] md:pb-[24px]',
        },
        footer: {
            all: 'shrink-0 flex-wrap border-t border-border pr-[max(24px,env(safe-area-inset-right,0px))] pb-[max(24px,calc(env(safe-area-inset-bottom,0px)_+_8px))] pl-[max(24px,env(safe-area-inset-left,0px))] group-data-keyboard-open/overlay:pb-[24px]',
            mobile: 'max-md:shrink-0 max-md:flex-wrap max-md:border-t max-md:border-border max-md:pr-[max(24px,env(safe-area-inset-right,0px))] max-md:pb-[max(24px,calc(env(safe-area-inset-bottom,0px)_+_8px))] max-md:pl-[max(24px,env(safe-area-inset-left,0px))] max-md:group-data-keyboard-open/overlay:pb-[24px]',
        },
    } as const;

    const fullScreenMode = $derived(
        fullScreen === 'mobile' ? 'mobile' : fullScreen ? 'all' : null,
    );
    const full = (part: keyof typeof FULL_SCREEN) =>
        fullScreenMode ? FULL_SCREEN[part][fullScreenMode] : '';

    /**
     * The content, which scrolls when it is longer than there is room for.
     * With nothing in it that takes focus (a long text), the keyboard could
     * not scroll it, so it is a Tab stop itself for as long as that is true.
     */
    let scroller = $state<HTMLElement>();
    let scrollerNeedsFocus = $state(false);

    /**
     * Read as the overlay opens: with the text enlarged, a long word in the
     * title is hyphenated before it is cut (util/overlay-chrome.ts).
     */
    let enlargedText = $state(false);
    $effect(() => {
        if (open) enlargedText = textIsEnlarged();
    });

    $effect(() => {
        const box = scroller;
        if (!open || !box) {
            scrollerNeedsFocus = false;
            return;
        }
        return watchScrollerNeedsFocus(box, (needsFocus) => (scrollerNeedsFocus = needsFocus));
    });

    const gate = createCloseGate();

    /** A way out the user took. The app is asked first, when it wants to be. */
    function closeModal(reason: ModalCloseReason) {
        if (!dismissible) return;
        gate.request({
            handler: onbeforeclose,
            detail: { reason },
            panel: modalContainer,
            isOpen: () => !!open,
            close: () => finishClose(reason),
        });
    }

    function finishClose(reason: ModalCloseReason) {
        open = false;
        // With `returnFocus`, focus moves as the panel leaves (the effect
        // below), once the page has been updated: what the close handler
        // adds is there to be found.
        if (focusActive && returnFocusTo === undefined) {
            focusActive = false;
            restoreFocus(undefined, modalContainer);
        }
        onclose?.({ reason });
    }

    $effect(() => {
        const container = modalContainer;
        // In a sheet, the BottomSheet does all of this.
        if (open && container && !asSheet) {
            saveFocus(container);
            focusActive = true;
            const unlockScroll = lockBodyScroll();
            const overlay = joinOverlayStack(container);
            depth = overlay.depth;
            const t = setTimeout(() => {
                // Something inside has taken focus already (a field that
                // focuses itself as it mounts): leave it there. `initialFocus`
                // is the consumer saying where focus goes, so it still decides.
                const active = document.activeElement;
                const inside = !!active && active !== container && container.contains(active);
                if (inside && !(initialFocus && container.querySelector(initialFocus))) return;
                focusFirstElement(container, initialFocus, fullScreenMode ? undefined : scroller);
            }, 0);
            // Focus can leave the dialog without a Tab (a confirm that starts
            // loading disables the focused button); the topmost dialog takes
            // Tab and Escape back from `<body>`.
            const stopRecovery = recoverStrayFocus(container, {
                onEscape: () => closeModal('escape'),
            });
            // Where the on-screen keyboard covers the page, the overlay
            // keeps to what is left above it.
            const stopKeyboard = container.parentElement
                ? followKeyboard(container.parentElement)
                : undefined;
            // The footer, for the toast stack to stay off it. The panel holds
            // the Card, and the Card the footer: nothing in the content matches.
            const pinned = footer
                ? container.querySelector<HTMLElement>(':scope > div > footer')
                : null;
            const forgetFooter = pinned ? registerOverlayFooter(pinned) : undefined;
            // And the header, which holds the close button: toasts start below it.
            const top = container.querySelector<HTMLElement>(':scope > div > header');
            const forgetHeader = top ? registerOverlayHeader(top) : undefined;
            return () => {
                clearTimeout(t);
                stopRecovery();
                stopKeyboard?.();
                forgetFooter?.();
                forgetHeader?.();
                overlay.leave();
                gate.forget();
                unlockScroll();
                if (focusActive) {
                    focusActive = false;
                    restoreFocus(returnFocusTo, container);
                }
            };
        }
    });

    function handleBackdropClick(event: Event) {
        if (event.target === event.currentTarget) {
            closeModal('backdrop');
        }
    }

    function handleKeydown(keyboardEvent: KeyboardEvent) {
        // `defaultPrevented` means a nested dialog already handled the key:
        // it closed itself, or it is not dismissible and must keep its parent open.
        if (keyboardEvent.key === 'Escape' && !keyboardEvent.defaultPrevented) {
            keyboardEvent.preventDefault();
            closeModal('escape');
        }
        onkeydown?.(keyboardEvent);
    }
</script>

{#if asSheet}
    <!-- The same modal in a BottomSheet: its title, description, content and
    footer, the dialog role and name, `dismissible`, `initialFocus`,
    `returnFocus` and `onclose`. The sheet brings the grip, the swipe, the
    safe areas, the keyboard handling and the reduced motion. It is as tall
    as its content, up to the status bar; `fullScreen` makes it that tall
    whatever it holds. -->
    <BottomSheet
        bind:open
        {title}
        {titleContent}
        {titleClass}
        {description}
        {showClose}
        closeLabel={closeLabelGiven}
        {initialFocus}
        returnFocus={returnFocusTo}
        {portal}
        {dismissible}
        {swipeToClose}
        fit={!fullScreen}
        fitMax="full"
        snapPoints={["full"]}
        snap="full"
        {role}
        class={className}
        data-testid={dataTestId}
        data-modal-presentation="sheet"
        {onbeforeclose}
        onclose={({ reason }) => onclose?.({ reason })}
        onkeydown={(event) => onkeydown?.(event)}
        {footer}
        {...panelProps}
    >
        {@render children?.()}
    </BottomSheet>
{:else if open}
    <!-- svelte-ignore a11y_click_events_have_key_events -->
    <div
        class={cn(
            "group/overlay fixed inset-0 z-modal flex items-end justify-center bg-overlay p-0 md:items-center md:p-4",
            dismissible ? 'cursor-pointer' : 'cursor-default',
            full('backdrop'),
        )}
        style:z-index={depth > 0 ? `calc(var(--z-modal) + ${depth})` : undefined}
        data-overlay-depth={depth}
        use:portalTo={portal}
        use:topLayerOverlay
        onclick={handleBackdropClick}
        onkeydown={handleKeydown}
        role="presentation"
    >
        <div
            bind:this={modalContainer}
            class={cn(
                // With the keyboard up the root is what is left of the screen: never taller than that.
                "group-data-keyboard-open/overlay:max-h-full",
                // The glass is a layer behind the content, not a filter on the panel: a
                // backdrop-filter would make the panel the containing block of every
                // fixed-position popover inside it. For the same reason the panel does
                // not scroll (a scrolled layer would move with the content): the Card does.
                "material-layer-thick relative flex max-h-[90dvh] min-w-[320px] cursor-default flex-col rounded-t-overlay p-0 animate-[slideUp_var(--duration-slow)_var(--ease-out)] motion-reduce:animate-none md:animate-none md:rounded-overlay",
                sizeClasses,
                full('panel'),
                className,
            )}
            {role}
            aria-modal="true"
            aria-labelledby={hasTitle ? modalTitleId : undefined}
            aria-describedby={description ? modalDescriptionId : undefined}
            tabindex="-1"
            data-testid={dataTestId}
            data-full-screen={fullScreenMode === 'all' ? 'true' : (fullScreenMode ?? undefined)}
            onkeydown={(event) => trapTabKey(modalContainer, event)}
            {...panelProps}
            data-zabi-modal=""
        >
            <!-- The panel owns padding: Card's own p-6 would stack with the header's px-6/pt-6 and indent the title 24px past the body. -->
            <!-- And the corners: the Card fills the panel (the material's rim is
            drawn inside the panel, not as a border), so it takes the panel's
            radius, not a Card's own 12px. Below `md` the panel is a sheet with
            square bottom corners, and so is the Card. The Card is also what
            scrolls when the panel is capped, so the glass layer behind it stays put. -->
            <Card
                variant="flat"
                fullWidth={false}
                class={cn(
                    // A column: the header and the footer keep their height and
                    // the content between them scrolls, so the title, the close
                    // button and the actions stay in view. The Card itself only
                    // scrolls when the header and the footer alone are taller
                    // than the panel.
                    "bg-transparent! p-0! flex min-h-0 flex-col overflow-y-auto rounded-b-none rounded-t-overlay md:rounded-overlay",
                    full('card'),
                )}
            >
                {#if hasTitle || description || showClose}
                    <!-- Chrome: laid out in px, with a title that stops at 1.3
                    times its size (util/overlay-chrome.ts). The padding of the
                    content and the footer is px with it, so they stay in line. -->
                    <CardHeader
                        {description}
                        descriptionId={description ? modalDescriptionId : undefined}
                        class={cn("shrink-0 px-6 pt-6 pb-4", OVERLAY_CHROME, full('header'))}
                    >
                        <!-- 12px between a long title and the button: the title wraps, the button keeps its size. -->
                        <div class="flex items-center gap-[12px] {hasTitle ? 'justify-between' : 'justify-end'}">
                            {#if hasTitle}
                                <h2
                                    id={modalTitleId}
                                    class={cn(
                                        `min-w-0 ${OVERLAY_TITLE_2XL} font-normal tracking-normal text-headline ${OVERLAY_TITLE_WRAP} ${enlargedText ? OVERLAY_TITLE_HYPHENS : ''}`,
                                        titleClass,
                                    )}
                                >
                                    {#if titleContent}
                                        {@render titleContent()}
                                    {:else}
                                        {title}
                                    {/if}
                                </h2>
                            {/if}
                            {#if showClose}
                                <!-- `aria-disabled`, not `disabled` or removed: the button may hold focus when `dismissible` turns false, and a disabled or missing element would drop focus out of the trap. -->
                                <button
                                    type="button"
                                    onclick={() => closeModal('close-button')}
                                    class="focus-ring pointer-coarse:relative flex size-8 shrink-0 items-center justify-center rounded-control {OVERLAY_CLOSE_GLYPH} text-description transition-colors {TOUCH_HIT_AREA} {dismissible
                                        ? 'cursor-pointer hover:bg-surface-overlay-hover hover:text-headline active:bg-surface-active'
                                        : 'cursor-not-allowed opacity-50'}"
                                    aria-label={closeLabel}
                                    aria-disabled={dismissible ? undefined : "true"}
                                >
                                    ×
                                </button>
                            {/if}
                        </div>
                    </CardHeader>
                {/if}

                {#if children && fullScreenMode}
                    <!-- The padding is on the box that scrolls, so its scrollbar is at the edge of the screen. -->
                    <CardContent class={cn("flex-1", full('content'))}>
                        <!-- svelte-ignore a11y_no_noninteractive_tabindex -->
                        <div
                            bind:this={scroller}
                            data-modal-content
                            class={cn(
                                full('scroller'),
                                full(hasTitle || description || showClose ? 'scrollerBelowHeader' : 'scrollerAtTop'),
                                full(footer ? 'scrollerAboveFooter' : 'scrollerAtBottom'),
                                scrollerNeedsFocus &&
                                    "focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-focus-ring",
                            )}
                            tabindex={scrollerNeedsFocus ? 0 : undefined}
                            role={scrollerNeedsFocus && hasTitle ? "group" : undefined}
                            aria-labelledby={scrollerNeedsFocus && hasTitle ? modalTitleId : undefined}
                        >
                            {@render children?.()}
                        </div>
                    </CardContent>
                {:else if children}
                    <!-- What scrolls when the dialog is taller than the screen allows. A box
                    that scrolls clips, and the focus ring of a first or last control reaches
                    past it: 4px of padding at an end that meets the header or the footer,
                    taken back by the margin, keeps the ring whole and moves nothing. -->
                    <CardContent
                        {...{
                            "data-modal-body": "",
                            tabindex: scrollerNeedsFocus ? 0 : undefined,
                            role: scrollerNeedsFocus && hasTitle ? "group" : undefined,
                            "aria-labelledby": scrollerNeedsFocus && hasTitle ? modalTitleId : undefined,
                        }}
                        {@attach (node: HTMLElement) => {
                            scroller = node;
                            return () => {
                                if (scroller === node) scroller = undefined;
                            };
                        }}
                        class={cn(
                            "min-h-0 flex-1 overflow-y-auto overscroll-contain px-[24px]",
                            hasTitle || description || showClose ? "-mt-[4px] pt-[4px]" : "pt-[24px]",
                            footer ? "-mb-[4px] pb-[4px]" : "pb-[24px]",
                            // At the end of the panel the ring follows its corners.
                            !footer && "md:rounded-b-overlay",
                            scrollerNeedsFocus &&
                                "focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-focus-ring",
                        )}
                    >
                        {@render children?.()}
                    </CardContent>
                {/if}

                {#if footer}
                    <CardFooter class={cn("flex shrink-0 justify-end gap-[12px] p-[24px] pt-[16px]", full('footer'))}>
                        {@render footer?.()}
                    </CardFooter>
                {/if}
            </Card>
        </div>
    </div>
{/if}
