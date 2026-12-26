<script lang="ts">
    import { withoutRemovedProps } from "../util/removed-props.js";
    import { createCloseGate } from "../util/before-close.js";
    import { topLayerOverlay } from "../util/float.js";
    import { zabiCommonStrings } from "../util/zabi-strings.js";
    import type { Snippet } from 'svelte';
    import {
        focusFirstElement,
        joinOverlayStack,
        recoverStrayFocus,
        restoreFocus,
        type ReturnFocusTarget,
        saveFocus,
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
    import { cn } from "../util/cn.js";
    import {
        OVERLAY_CHROME,
        OVERLAY_CLOSE_GLYPH,
        OVERLAY_TITLE_2XL,
        OVERLAY_TITLE_HYPHENS,
        OVERLAY_TITLE_WRAP,
        textIsEnlarged,
    } from "../util/overlay-chrome.js";
    import { attachSheetDrag, FLICK_VELOCITY } from "../util/sheet-drag.js";
    import type { SlideUpCloseReason } from "../util/slide-up.js";

    interface Props {
        /** Extra classes for the host element. */
        class?: string;
        /** Whether it is open. Bindable. */
        open?: boolean;
        title?: string;
        /** Accessible name of the close button. */
        closeLabel?: string;
        /**
         * CSS selector, looked up inside the sheet, of the control that takes
         * focus when it opens. Without it, or with no match, the first control does.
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
         * to render in place. On by default from 10.0, as on Modal, Drawer,
         * BottomSheet and PhotoViewer. The theme class belongs on `<html>` or
         * `<body>`; set lower, it does not reach a portalled sheet.
         */
        portal?: boolean;
        /**
         * Adds a grip at the top and lets a swipe down close the sheet. The
         * grip drags from anywhere; a swipe on the content closes only when
         * the content is at its top, and scrolls it otherwise. The close
         * button, the backdrop and Escape stay, so nothing depends on the
         * gesture.
         */
        swipeToClose?: boolean;
        /**
         * Asked before the sheet closes itself, with what the user did. Return
         * `false` to keep it open, or a promise that resolves to `false`: ask
         * "Leave without saving?" and answer when the user has. Anything else,
         * nothing at all included, closes it. While a promise is pending the
         * sheet stays open and other ways to close it do nothing; one that
         * rejects, or a handler that throws, keeps it open and is reported.
         * Not asked when you set `open` yourself: a Cancel button of your own
         * does its own asking.
         */
        onbeforeclose?: (detail: { reason: SlideUpCloseReason }) => unknown;
        /** Fired when the sheet closes itself, with what the user did. */
        onclose?: (detail: { reason: SlideUpCloseReason }) => void;
        /**
         * Hears every keydown in the sheet, after the sheet has handled
         * Escape. The Tab cycle is kept either way.
         */
        onkeydown?: (event: KeyboardEvent) => void;
        children?: Snippet;
        /**
         * Pinned to the bottom of the sheet, below the content, which then
         * scrolls on its own: for the buttons of a form. It stays above the
         * on-screen keyboard, and toasts keep off it. Without it the sheet is
         * as it always was: one box that scrolls as a whole.
         */
        footer?: Snippet;
    }

    let {
        class: className = "",
        open = $bindable<Exclude<Props["open"], undefined>>(),
        title = '',
        closeLabel: closeLabelGiven,
        initialFocus,
        returnFocus: returnFocusTo,
        portal = true,
        swipeToClose = false,
        onbeforeclose,
        onclose,
        onkeydown,
        children,
        footer,
        ...restProps
    }: Props = $props();

    // Unknown props for the DOM, without the names 10.0 removed. `onclick`
    // reported a close until then; it is kept off the panel, where a callback
    // written for the close would run on every click inside the sheet.
    const domProps = $derived(withoutRemovedProps("SlideUp", restProps));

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

    const slideTitleId = generateId('slideup-title');

    let slideUpContainer = $state<HTMLDivElement>();
    let grip = $state<HTMLDivElement>();
    let headerElement = $state<HTMLDivElement>();
    let footerElement = $state<HTMLDivElement>();

    /**
     * Read as the overlay opens: with the text enlarged, a long word in the
     * title is hyphenated before it is cut (util/overlay-chrome.ts).
     */
    let enlargedText = $state(false);
    $effect(() => {
        if (open) enlargedText = textIsEnlarged();
    });
    /** With a footer: the content, which is then what scrolls. */
    let scroller = $state<HTMLDivElement>();
    /**
     * With nothing in it that takes focus (a long text), the keyboard could not
     * scroll it, so it is a Tab stop itself for as long as that is true. Without
     * a footer the sheet scrolls as a whole, from any control in it.
     */
    let scrollerNeedsFocus = $state(false);
    $effect(() => {
        const box = scroller;
        if (!open || !box) {
            scrollerNeedsFocus = false;
            return;
        }
        return watchScrollerNeedsFocus(box, (needsFocus) => (scrollerNeedsFocus = needsFocus));
    });
    /** How far a swipe has pulled the sheet down, in px. */
    let dragOffset = $state(0);
    let dragging = $state(false);
    let focusActive = false;
    /** Position among the open overlays; lifts a sheet opened later above the earlier ones. */
    let depth = $state(0);

    const gate = createCloseGate();

    /** A way out the user took. The app is asked first, when it wants to be. */
    function closeSlideUp(reason: SlideUpCloseReason) {
        gate.request({
            handler: onbeforeclose,
            detail: { reason },
            panel: slideUpContainer,
            isOpen: () => !!open,
            close: () => finishClose(reason),
        });
    }

    function finishClose(reason: SlideUpCloseReason) {
        open = false;
        // With `returnFocus`, focus moves as the panel leaves (the effect
        // below), once the page has been updated: what the close handler
        // adds is there to be found.
        if (focusActive && returnFocusTo === undefined) {
            focusActive = false;
            restoreFocus(undefined, slideUpContainer);
        }
        onclose?.({ reason });
    }

    $effect(() => {
        const container = slideUpContainer;
        if (open && container) {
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
                focusFirstElement(container, initialFocus, scroller);
            }, 0);
            // If the focused control is disabled or removed, focus lands on
            // `<body>`; take Tab and Escape back from there.
            const stopRecovery = recoverStrayFocus(container, {
                onEscape: () => closeSlideUp('escape'),
            });
            // Where the on-screen keyboard covers the page, the overlay
            // keeps to what is left above it.
            const stopKeyboard = container.parentElement
                ? followKeyboard(container.parentElement)
                : undefined;
            return () => {
                clearTimeout(t);
                stopRecovery();
                stopKeyboard?.();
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

    // For the toast stack: it starts below the header, which holds the close
    // button, and stays off a pinned footer.
    $effect(() => {
        const top = headerElement;
        if (!open || !top) return;
        return registerOverlayHeader(top);
    });
    $effect(() => {
        const pinned = footerElement;
        if (!open || !pinned) return;
        return registerOverlayFooter(pinned);
    });

    $effect(() => {
        const container = slideUpContainer;
        const zone = grip;
        // With a footer the content scrolls, not the panel.
        const scrolls = footer ? scroller : container;
        if (!open || !swipeToClose || !container || !zone || !scrolls) return;
        const settle = () => {
            dragging = false;
            dragOffset = 0;
        };
        const stop = attachSheetDrag(
            // Without a footer the panel is its own scrolling box.
            { handleZone: zone, scroller: scrolls },
            {
                onStart: () => (dragging = true),
                // Down only: there is nowhere for it to go upwards.
                onMove: (distance) => (dragOffset = Math.max(0, distance)),
                onEnd(distance, velocity) {
                    const far = distance > container.getBoundingClientRect().height * 0.3;
                    settle();
                    if (distance > 0 && (far || velocity >= FLICK_VELOCITY)) closeSlideUp('swipe');
                },
                onCancel: settle,
            },
        );
        return () => {
            stop();
            settle();
        };
    });

    function handleBackdropClick(event: Event) {
        if (event.target === event.currentTarget) {
            closeSlideUp('backdrop');
        }
    }

    function handleKeydown(event: KeyboardEvent) {
        if (event.key === 'Escape' && !event.defaultPrevented) {
            event.preventDefault();
            closeSlideUp('escape');
        }
        onkeydown?.(event);
    }
</script>

{#if open}
    <!-- svelte-ignore a11y_click_events_have_key_events -->
    <div
        class="group/overlay fixed inset-0 z-modal cursor-pointer bg-overlay"
        use:portalTo={portal}
        use:topLayerOverlay
        style:z-index={depth > 0 ? `calc(var(--z-modal) + ${depth})` : undefined}
        data-overlay-depth={depth}
        onclick={handleBackdropClick}
        onkeydown={handleKeydown}
        role="presentation"
    >
        <div
            bind:this={slideUpContainer}
            class={cn(
                "group-data-keyboard-open/overlay:max-h-full",
                "absolute bottom-0 left-0 right-0 z-modal flex max-h-[90dvh] cursor-default flex-col overflow-y-auto rounded-t-overlay border-t border-border-overlay bg-surface-overlay shadow-lg animate-[slideUp_var(--duration-slow)_var(--ease-out)] motion-reduce:animate-none",
                // With a footer the content scrolls between the header and it.
                footer && "overflow-y-hidden",
                // Back to rest after a swipe that did not close it.
                swipeToClose &&
                    "overscroll-contain transition-transform duration-(--duration-moderate) ease-out motion-reduce:transition-none",
                className,
            )}
            style:transform={dragOffset > 0 ? `translateY(${dragOffset}px)` : undefined}
            style:transition={dragging ? "none" : undefined}
            data-dragging={dragging ? "true" : undefined}
            role="dialog"
            aria-modal="true"
            aria-labelledby={title ? slideTitleId : undefined}
            tabindex="-1"
            onkeydown={(event) => trapTabKey(slideUpContainer, event)}
            {...domProps}
        >
            {#if swipeToClose}
                <!-- Decorative: it adds a gesture, and the close button is the
                control. It stays at the top while the content scrolls.
                `touch-none`: otherwise the browser takes a touch here for
                itself. The bar is drawn in the text colour where colours are
                forced, since a background is dropped there. -->
                <div
                    bind:this={grip}
                    data-sheet-grip
                    aria-hidden="true"
                    class="sticky top-0 z-10 flex h-[28px] shrink-0 cursor-grab touch-none items-start justify-center bg-surface-overlay pt-[10px] active:cursor-grabbing {OVERLAY_CHROME}"
                >
                    <span
                        class="block h-1 w-9 rounded-pill bg-current text-description forced-colors:bg-[CanvasText]"
                    ></span>
                </div>
            {/if}
            {#if title}
                <!-- Chrome: laid out in px, with a title that stops at 1.3
                times its size (util/overlay-chrome.ts). 12px between a long
                title and the button: the title wraps, the button keeps its size. -->
                <div
                    bind:this={headerElement}
                    class="flex shrink-0 items-center justify-between gap-[12px] px-6 pb-4 {OVERLAY_CHROME} {swipeToClose
                        ? 'pt-2'
                        : 'pt-6'}"
                >
                    <h2
                        id={slideTitleId}
                        class="min-w-0 {OVERLAY_TITLE_2XL} font-normal tracking-normal text-headline {OVERLAY_TITLE_WRAP} {enlargedText ? OVERLAY_TITLE_HYPHENS : ''}"
                    >
                        {title}
                    </h2>
                    <button
                        type="button"
                        onclick={() => closeSlideUp('close-button')}
                        class="focus-ring pointer-coarse:relative flex h-8 w-8 shrink-0 cursor-pointer items-center justify-center rounded-full {OVERLAY_CLOSE_GLYPH} text-description transition-colors hover:bg-surface-overlay-hover hover:text-headline active:bg-surface-active {TOUCH_HIT_AREA}"
                        aria-label={closeLabel}
                    >
                        ×
                    </button>
                </div>
            {/if}

            {#if footer}
                <!-- `pt-1`: a scroll container clips, and the focus ring of a
                first control needs the room. -->
                <!-- svelte-ignore a11y_no_noninteractive_tabindex -->
                <div
                    bind:this={scroller}
                    data-slide-up-content
                    class={cn(
                        "min-h-0 flex-1 overflow-y-auto overscroll-contain px-[24px] pt-[4px] pb-[16px]",
                        scrollerNeedsFocus &&
                            "focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-focus-ring",
                    )}
                    tabindex={scrollerNeedsFocus ? 0 : undefined}
                    role={scrollerNeedsFocus && title ? "group" : undefined}
                    aria-labelledby={scrollerNeedsFocus && title ? slideTitleId : undefined}
                >
                    {@render children?.()}
                </div>
                <!-- Clear of the home indicator on a phone; over the keyboard
                that is under the keyboard, and 16px is enough. -->
                <div
                    bind:this={footerElement}
                    data-slide-up-footer
                    class="flex shrink-0 flex-wrap justify-end gap-[8px] border-t border-border-overlay px-[24px] pt-[16px] pb-[calc(16px+env(safe-area-inset-bottom,0px))] group-data-keyboard-open/overlay:pb-[16px]"
                >
                    {@render footer()}
                </div>
            {:else}
                <!-- Clear of the home indicator on a phone. -->
                <div class="flex-1 px-[24px] pb-[calc(1.5rem+env(safe-area-inset-bottom,0px))]">
                    {@render children?.()}
                </div>
            {/if}
        </div>
    </div>
{/if}
