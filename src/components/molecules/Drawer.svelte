<script lang="ts">
    import { withoutRemovedProps } from "../util/removed-props.js";
    import { asksForReducedMotion } from "../util/motion.js";
    import { createCloseGate } from "../util/before-close.js";
    import { topLayerOverlay } from "../util/float.js";
    import { zabiCommonStrings } from "../util/zabi-strings.js";
    import type { Snippet } from "svelte";
    import type { HTMLAttributes } from "svelte/elements";
    import X from "@lucide/svelte/icons/x";
    import { cn } from "../util/cn.js";
    import {
        OVERLAY_CHROME,
        OVERLAY_TITLE_2XL,
        OVERLAY_TITLE_HYPHENS,
        OVERLAY_TITLE_WRAP,
        textIsEnlarged,
    } from "../util/overlay-chrome.js";
    import {
        focusFirstElement,
        joinOverlayStack,
        recoverStrayFocus,
        restoreFocus,
        type ReturnFocusTarget,
        saveFocus,
    } from "../util/focus-utils.js";
    import {
        followKeyboard,
        lockBodyScroll,
        registerOverlayFooter,
        registerOverlayHeader,
        trapTabKey,
        watchScrollerNeedsFocus,
    } from "../util/overlay.js";
    import { TOUCH_HIT_AREA } from "../util/touch-target.js";
    import { portal as portalTo } from "../util/portal.js";
    import { generateId } from "../util/ssr-safe.js";
    import {
        resolveDrawerEdge,
        type DrawerCloseReason,
        type DrawerSide,
        type DrawerSize,
    } from "../util/drawer.js";

    /** Other attributes (`id`, `data-*`, ...) land on the `role="dialog"` panel. */
    type Props = Omit<
        HTMLAttributes<HTMLDivElement>,
        // `onclose` is also a DOM event handler; ours carries a reason instead.
        "class" | "title" | "onclose" | "onkeydown"
    > & {
        /** Whether it is open. Bindable. */
        open?: boolean;
        /** Heading of the drawer, and its accessible name. */
        title: string;
        description?: string;
        /**
         * The edge the drawer slides in from. `left` and `right` are physical;
         * `start` and `end` follow the writing direction.
         */
        side?: DrawerSide;
        /** Panel width. On a phone the panel is never wider than the screen. */
        size?: DrawerSize;
        /**
         * Render the overlay in `document.body`, so an ancestor with a
         * transform, filter or clipped overflow cannot trap it; pass `false`
         * to render in place. The theme class belongs on `<html>` or `<body>`;
         * set lower, it does not reach a portalled drawer.
         */
        portal?: boolean;
        /**
         * When false, Escape, a backdrop click and the close button do not
         * close the drawer. Focus stays trapped, and setting `open` yourself
         * still closes it.
         */
        dismissible?: boolean;
        /**
         * Asked before the drawer closes itself, with what the user did. Return
         * `false` to keep it open, or a promise that resolves to `false`: ask
         * "Leave without saving?" and answer when the user has. Anything else,
         * nothing at all included, closes it. While a promise is pending the
         * drawer stays open and other ways to close it do nothing; one that
         * rejects, or a handler that throws, keeps it open and is reported.
         * Not asked with `dismissible={false}`, which closes nothing, or when
         * you set `open` yourself: a Cancel button of your own does its own asking.
         */
        onbeforeclose?: (detail: { reason: DrawerCloseReason }) => unknown;
        /** Fired when the drawer closes itself, with what the user did. */
        onclose?: (detail: { reason: DrawerCloseReason }) => void;
        /**
         * Hears every keydown in the drawer, after the drawer has handled
         * Escape. The Tab cycle is kept either way.
         */
        onkeydown?: (event: KeyboardEvent) => void;
        /** Accessible name of the close button. */
        closeLabel?: string;
        /**
         * CSS selector, looked up inside the panel, of the control that takes
         * focus when the drawer opens (a search field, say). Without it, or
         * with no match, the first control does: the close button.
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
         * Extra classes for the dialog panel. A `pt-*` or `p-*` takes the
         * place of the room for the status bar. For a drawer as wide as the
         * screen, `[--drawer-size:100vw]` and not `w-full`, so that what is
         * inside clears the notch on both edges.
         */
        class?: string;
        children?: Snippet;
        /** Pinned to the bottom of the panel, below the scrolling content. */
        footer?: Snippet;
    };

    let {
        open = $bindable<Exclude<Props["open"], undefined>>(),
        title,
        description = "",
        side = "right",
        size = "md",
        portal = true,
        dismissible = true,
        onbeforeclose,
        onclose,
        onkeydown,
        closeLabel: closeLabelGiven,
        initialFocus,
        returnFocus: returnFocusTo,
        class: className = "",
        children,
        footer,
        ...restProps
    }: Props = $props();

    // Unknown props for the DOM, without the names 10.0 removed.
    const domProps = $derived(withoutRemovedProps("Drawer", restProps));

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

    // Used only where --duration-moderate cannot be read.
    const SLIDE_MS = 200;

    const titleId = generateId("drawer-title");
    const descriptionId = generateId("drawer-description");

    let panel = $state<HTMLDivElement>();
    let scroller = $state<HTMLDivElement>();
    let footerElement = $state<HTMLDivElement>();

    /**
     * Read as the overlay opens: with the text enlarged, a long word in the
     * title is hyphenated before it is cut (util/overlay-chrome.ts).
     */
    let enlargedText = $state(false);
    $effect(() => {
        if (open) enlargedText = textIsEnlarged();
    });
    let headerElement = $state<HTMLDivElement>();
    let focusActive = false;
    /**
     * True when the content is taller than its box and holds nothing that can
     * take focus. Only then is the scrolling box itself a Tab stop, so the
     * keyboard can scroll it; content with a control in it is reached, and
     * scrolled, through that control.
     */
    let scrollerNeedsFocus = $state(false);
    /** Position among the open overlays; lifts a drawer opened later above the earlier ones. */
    let depth = $state(0);

    const sizeClasses = $derived(
        {
            "sm": "[--drawer-size:20rem]",
            "md": "[--drawer-size:28rem]",
            "lg": "[--drawer-size:42rem]",
        }[size] ?? "[--drawer-size:28rem]",
    );

    /**
     * `100%` is the overlay, which is the viewport: the cap for phones. On a
     * phone on its side the panel is wider by the notch on its edge
     * (`--drawer-near`), so what is inside keeps its width.
     */
    const WIDTH = "w-[min(100%,calc(var(--drawer-size)+var(--drawer-near)))]";

    /** The edge the panel is attached to. The rim comes from the material. */
    const sideClasses = $derived(
        {
            "left": "left-0",
            "right": "right-0",
            "start": "start-0",
            "end": "end-0",
        }[side] ?? "right-0",
    );

    /**
     * The room for the notch on either side of the panel, `--drawer-left` and
     * `--drawer-right`: all of it on the panel's edge, and on the other side
     * only as much as the panel reaches into. The header, the scroller and the
     * footer add it to their gutters. It is not padding of the panel, where a
     * `ps-*` or `pe-*` in `class` would lose to a `pl-*` or `pr-*` of ours.
     */
    const AT_LEFT =
        "[--drawer-near:env(safe-area-inset-left,0px)] [--drawer-left:var(--drawer-near)] [--drawer-right:clamp(0px,calc(var(--drawer-near)+var(--drawer-size)+env(safe-area-inset-right,0px)-100vw),env(safe-area-inset-right,0px))]";
    const AT_RIGHT =
        "[--drawer-near:env(safe-area-inset-right,0px)] [--drawer-right:var(--drawer-near)] [--drawer-left:clamp(0px,calc(var(--drawer-near)+var(--drawer-size)+env(safe-area-inset-left,0px)-100vw),env(safe-area-inset-left,0px))]";
    const RTL_AT_LEFT =
        "[&:dir(rtl)]:[--drawer-near:env(safe-area-inset-left,0px)] [&:dir(rtl)]:[--drawer-left:var(--drawer-near)] [&:dir(rtl)]:[--drawer-right:clamp(0px,calc(var(--drawer-near)+var(--drawer-size)+env(safe-area-inset-right,0px)-100vw),env(safe-area-inset-right,0px))]";
    const RTL_AT_RIGHT =
        "[&:dir(rtl)]:[--drawer-near:env(safe-area-inset-right,0px)] [&:dir(rtl)]:[--drawer-right:var(--drawer-near)] [&:dir(rtl)]:[--drawer-left:clamp(0px,calc(var(--drawer-near)+var(--drawer-size)+env(safe-area-inset-left,0px)-100vw),env(safe-area-inset-left,0px))]";
    const insetClasses = $derived.by(() => {
        if (side === "left") return AT_LEFT;
        if (side === "start") return `${AT_LEFT} ${RTL_AT_RIGHT}`;
        if (side === "end") return `${AT_RIGHT} ${RTL_AT_LEFT}`;
        return AT_RIGHT;
    });
    const GUTTERS = "pl-[calc(24px+var(--drawer-left))] pr-[calc(24px+var(--drawer-right))]";

    const gate = createCloseGate();

    /** A way out the user took. The app is asked first, when it wants to be. */
    function close(reason: DrawerCloseReason) {
        if (!dismissible) return;
        gate.request({
            handler: onbeforeclose,
            detail: { reason },
            panel: panel,
            isOpen: () => !!open,
            close: () => finishClose(reason),
        });
    }

    function finishClose(reason: DrawerCloseReason) {
        open = false;
        // With `returnFocus`, focus moves as the panel leaves (the effect
        // below), once the page has been updated: what the close handler
        // adds is there to be found.
        if (focusActive && returnFocusTo === undefined) {
            focusActive = false;
            restoreFocus(undefined, panel);
        }
        onclose?.({ reason });
    }

    /** `200ms`, `0.2s` or `0s` to milliseconds; the fallback when it is not a time. */
    function parseDuration(value: string): number {
        const match = /^\s*(-?\d*\.?\d+)(ms|s)\s*$/.exec(value);
        if (!match) return SLIDE_MS;
        const ms = parseFloat(match[1]) * (match[2] === "s" ? 1000 : 1);
        return ms >= 0 ? ms : SLIDE_MS;
    }

    /** Slides the panel in from its edge. Skipped where motion is unwanted or unsupported. */
    function slideIn(container: HTMLElement) {
        if (typeof container.animate !== "function") return;
        if (asksForReducedMotion()) return;
        const rtl = getComputedStyle(container).direction === "rtl";
        const from = resolveDrawerEdge(side, rtl) === "left" ? "-100%" : "100%";
        // Read from the element so a theme that overrides the tokens is followed.
        const style = getComputedStyle(container);
        const duration = parseDuration(style.getPropertyValue("--duration-moderate"));
        const easing = style.getPropertyValue("--ease-out").trim() || "ease-out";
        const frames = [{ transform: `translateX(${from})` }, { transform: "translateX(0)" }];
        try {
            container.animate(frames, { duration, easing });
        } catch {
            container.animate(frames, { duration, easing: "ease-out" });
        }
    }

    $effect(() => {
        const box = scroller;
        if (!open || !box) {
            scrollerNeedsFocus = false;
            return;
        }
        return watchScrollerNeedsFocus(box, (needsFocus) => (scrollerNeedsFocus = needsFocus));
    });

    $effect(() => {
        const container = panel;
        if (open && container) {
            saveFocus(container);
            focusActive = true;
            const unlockScroll = lockBodyScroll();
            const overlay = joinOverlayStack(container);
            depth = overlay.depth;
            slideIn(container);
            const t = setTimeout(() => {
                // Something inside has taken focus already (a field that
                // focuses itself as it mounts): leave it there. `initialFocus`
                // is the consumer saying where focus goes, so it still decides.
                const active = document.activeElement;
                const inside = !!active && active !== container && container.contains(active);
                if (inside && !(initialFocus && container.querySelector(initialFocus))) return;
                focusFirstElement(container, initialFocus);
            }, 0);
            // If the focused control is disabled or removed, focus lands on
            // `<body>`; take Tab and Escape back from there.
            const stopRecovery = recoverStrayFocus(container, {
                onEscape: () => close("escape"),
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

    // For the toast stack, which stays off a pinned footer.
    $effect(() => {
        const pinned = footerElement;
        if (!open || !pinned) return;
        return registerOverlayFooter(pinned);
    });

    // And the header, with the close button, which the stack starts below.
    $effect(() => {
        const top = headerElement;
        if (!open || !top) return;
        return registerOverlayHeader(top);
    });

    function handleBackdropClick(event: Event) {
        if (event.target === event.currentTarget) close("backdrop");
    }

    function handleKeydown(event: KeyboardEvent) {
        // `defaultPrevented` means a nested dialog already handled the key.
        // Prevented here even when not dismissible, so a dialog underneath
        // does not take the Escape as its own.
        if (event.key === "Escape" && !event.defaultPrevented) {
            event.preventDefault();
            close("escape");
        }
        // The caller's handler, as in Modal: it listens, the trap on the
        // panel is separate and cannot be replaced by it.
        onkeydown?.(event);
    }
</script>

{#if open}
    <!-- svelte-ignore a11y_click_events_have_key_events -->
    <!-- `overflow-clip`, not `hidden` (as in BottomSheet): a clipped box is a
    scroll container nobody can scroll, and WebKit scrolls one to a focused
    element while the panel is still off screen. -->
    <div
        class="group/overlay fixed inset-0 z-modal overflow-clip {dismissible ? 'cursor-pointer' : 'cursor-default'} bg-overlay"
        style:z-index={depth > 0 ? `calc(var(--z-modal) + ${depth})` : undefined}
        data-overlay-depth={depth}
        use:portalTo={portal}
        use:topLayerOverlay
        onclick={handleBackdropClick}
        onkeydown={handleKeydown}
        role="presentation"
    >
        <div
            bind:this={panel}
            class={cn(
                // The glass is a layer behind the content (`::before`), not a filter on
                // the panel: a backdrop-filter would make the panel the containing
                // block of every fixed-position popover inside it.
                "material-layer-thick absolute inset-y-0 flex cursor-default flex-col",
                // Below the status bar. On the panel and not on the header, so
                // a `pt-*` an app has put in `class` for it takes its place.
                "pt-[env(safe-area-inset-top,0px)]",
                // Above the home indicator: the last row, or the footer, ends
                // where a finger can reach it. Over a keyboard that is under
                // the keyboard.
                "pb-[env(safe-area-inset-bottom,0px)] group-data-keyboard-open/overlay:pb-0",
                WIDTH,
                sizeClasses,
                sideClasses,
                insetClasses,
                className,
            )}
            role="dialog"
            aria-modal="true"
            aria-labelledby={titleId}
            aria-describedby={description ? descriptionId : undefined}
            tabindex="-1"
            data-side={side}
            {...domProps}
            onkeydown={(event) => trapTabKey(panel, event)}
        >
            <!-- Chrome: laid out in px, with a title that stops at 1.3 times its
            size (util/overlay-chrome.ts). -->
            <div
                bind:this={headerElement}
                class="flex items-start justify-between gap-4 pb-3 pt-6 {GUTTERS} {OVERLAY_CHROME}"
            >
                <div class="min-w-0 flex-1">
                    <h2
                        id={titleId}
                        class="{OVERLAY_TITLE_2XL} font-normal tracking-normal text-headline {OVERLAY_TITLE_WRAP} {enlargedText ? OVERLAY_TITLE_HYPHENS : ''}"
                    >
                        {title}
                    </h2>
                    {#if description}
                        <p id={descriptionId} class="mt-1 text-sm text-description">
                            {description}
                        </p>
                    {/if}
                </div>
                <!-- `aria-disabled`, not `disabled` or removed: the button may hold focus when `dismissible` turns false, and a disabled or missing element would drop focus out of the trap. -->
                <!-- On a touch screen the hit area grows to 44px around the
                same 32px box. The 6px it adds each way stays inside the
                header's padding and the 16px gap to the title. -->
                <button
                    type="button"
                    onclick={() => close("close-button")}
                    class="focus-ring relative flex size-8 shrink-0 items-center justify-center rounded-control text-description transition-colors motion-reduce:transition-none {TOUCH_HIT_AREA} {dismissible
                        ? 'cursor-pointer hover:bg-surface-overlay-hover hover:text-headline active:bg-surface-active'
                        : 'cursor-not-allowed opacity-50'}"
                    aria-label={closeLabel}
                    aria-disabled={dismissible ? undefined : "true"}
                >
                    <X size={20} aria-hidden="true" />
                </button>
            </div>

            <!-- `pt-1`: a scroll container clips, and the focus ring of a
            first control needs the room. -->
            <!-- svelte-ignore a11y_no_noninteractive_tabindex -->
            <div
                bind:this={scroller}
                class={cn(
                    "min-h-0 flex-1 overflow-y-auto pb-[24px] pt-[4px]",
                    GUTTERS,
                    // Inset: a ring outside the box would be cut off at
                    // the screen edge the drawer sits on.
                    scrollerNeedsFocus &&
                        "focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-focus-ring",
                )}
                tabindex={scrollerNeedsFocus ? 0 : undefined}
                role={scrollerNeedsFocus ? "group" : undefined}
                aria-labelledby={scrollerNeedsFocus ? titleId : undefined}
            >
                {@render children?.()}
            </div>

            {#if footer}
                <div
                    bind:this={footerElement}
                    class="flex shrink-0 justify-end gap-[12px] border-t border-border-overlay py-[16px] {GUTTERS}"
                >
                    {@render footer()}
                </div>
            {/if}
        </div>
    </div>
{/if}
