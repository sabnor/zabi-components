<script lang="ts">
    import type { Snippet } from "svelte";
    import type { HTMLAttributes } from "svelte/elements";
    import { findScrollParent, getAppShell } from "../util/app-shell.js";
    import { cn } from "../util/cn.js";
    import { watchKeyboardHeight } from "../util/keyboard-inset.js";
    import { watchTabBars } from "../util/tab-bar-registry.js";
    import { reserveScrollPaddingBottom } from "../util/scroll-padding.js";
    import { watchShortScreen } from "../util/short-screen.js";
    import { resolveScrolledUnder, watchScrollEdge, type ScrollEdgeMode } from "../util/scroll-edge.js";

    /**
     * Keeps a form's main button on screen: at the bottom of whatever
     * scrolls, and above the on-screen keyboard when that is up.
     *
     * Put it after the form's last field. It is sticky, not fixed, so it
     * keeps its place in the flow and the last field can always be scrolled
     * clear of it. A form shorter than the screen ends where its fields end,
     * and so would the bar: make the form a column as tall as the screen
     * (`flex min-h-full flex-col`) and the bar takes the bottom of it.
     *
     * ```svelte
     * <form class="flex min-h-full flex-col" onsubmit={save}>
     *     <div class="space-y-4 p-4">
     *         <Input label="Name" bind:value={name} />
     *         …
     *     </div>
     *     <StickyActionBar>
     *         <Button type="submit" size="lg" fullWidth>Save visit</Button>
     *     </StickyActionBar>
     * </form>
     * ```
     *
     * Where the keyboard covers the bottom of the page instead of shrinking
     * it (iOS Safari, Chrome on Android), the bar rises above it. The covered
     * part is read from `window.visualViewport`, and the bar is raised by as
     * much of its own scrolling box as the keyboard covers: the keyboard's
     * full height in a box that ends at the bottom of the screen, less in
     * one that ends above a tab bar or inside a sheet. It never leaves its
     * box. In a scrolling box of its own it also takes a bottom margin, so
     * the content gains as much room to scroll as the keyboard takes, which a
     * short form needs to bring its last field above the keyboard. That room
     * stays the same while the page scrolls or the browser pans to show the
     * caret; only the bar follows. On the page itself there is no margin: the
     * browser pans to the end of the page, last field and bar included.
     * Where the page shrinks by itself, nothing is done.
     *
     * While it is mounted the bar also sets `scroll-padding-bottom` on its
     * scrolling ancestor (or the page) to its own height plus that rise, so a
     * field that takes focus is brought into view above the bar, not under
     * it. Use one bar per scrolling box: two would both stick to the same
     * edge, one on top of the other.
     *
     * In an `AppShell`, a screen with a form is a task of its own: leave the
     * tab bar out (no `footer`) and let this bar be the bottom of the screen.
     * With a tab bar it sits directly above it: the shell's footer lies over
     * the scroller, and the bar sticks to the footer's top edge, not under it.
     *
     * Without an `AppShell`, a `BottomTabBar` is fixed over the page and this
     * bar would stick to the bottom of the screen, under it. With
     * `aboveTabBar` it sticks to the tab bar's top edge instead, and follows
     * it when it hides, comes back or appears later. The page still needs
     * the padding at its end that a fixed tab bar asks for.
     *
     * The bar is flush with the page and page-coloured while the form ends
     * where the bar is; once content is under it, it turns to frosted glass
     * with a hairline above it.
     *
     * On a phone held sideways, or at a high zoom, a bar with two large
     * buttons can cover much of what is left of the screen. With
     * `shortScreen="scroll"` it then stays at the end of the form and
     * scrolls with it. `shortScreen={{ maxHeight: "30rem" }}` does the same
     * on a short screen held upright, and says how short.
     *
     * `UnsavedChangesBar` is the other bar at the bottom of a form. That one
     * appears only while there is something to save, announces itself, and
     * brings its own Save and Discard. This one is always there, holds the
     * buttons you give it, and follows the keyboard.
     */
    type Props = Omit<HTMLAttributes<HTMLDivElement>, "class" | "style"> & {
        /**
         * Accessible name. With it the bar is a group, so a screen reader
         * says what the buttons belong to; without it, it is a plain box.
         */
        label?: string;
        /**
         * When the bar shows the glass and the hairline. `auto` follows the
         * scroll position: flush at the end of the content, glass while
         * content is under it. `always` is glass all the time, `never` flush
         * all the time.
         */
        scrollEdge?: ScrollEdgeMode;
        /**
         * What the bar does on a screen that is wider than it is tall and at
         * most 30rem (480px) tall. `stick` keeps it on screen, as everywhere
         * else. `scroll` leaves it at the end of the form, to be scrolled to. On a
         * phone whose keyboard shrinks the page itself, a small screen can
         * be that shape while the user types; the bar lets go there too.
         *
         * `{ maxHeight }` is `scroll` on every screen at most that tall,
         * however wide: a CSS length such as `"30rem"`, where a rem is the
         * browser's own text size. A page that a keyboard has shrunk does not
         * count: while a text field has focus the bar does what it did
         * before, and where that cannot be told, after a turn of the phone
         * with the keyboard up or in a split screen for example, it can stick
         * until the field loses focus. It sticks as well until the page runs in the browser.
         */
        shortScreen?: "stick" | "scroll" | { maxHeight: string };
        /**
         * Stands on top of a `BottomTabBar` that is fixed over the page
         * without an `AppShell`, wherever that is at the moment, and at the
         * bottom of the screen while there is none. For a page that has such a
         * tab bar: until the page runs in the browser the bar leaves room for
         * one. A tab bar that is moved away, not rendered or hidden with
         * `visibility` counts as gone; one that is only transparent can still
         * be pressed, so it counts as there. In an `AppShell` the bar is above
         * the footer without it, and in a sheet or dialog over the tab bar it
         * does nothing.
         */
        aboveTabBar?: boolean;
        class?: string;
        /** Added after the offset and margin the bar sets while the keyboard is up. */
        style?: string;
        /** The main action, and at most one or two beside it. */
        children?: Snippet;
    };

    let {
        label,
        scrollEdge = "auto",
        shortScreen = "stick",
        aboveTabBar = false,
        class: className = "",
        style = "",
        children,
        ...restProps
    }: Props = $props();

    let host: HTMLDivElement | undefined = $state();

    /**
     * The bar is not sticking: `shortScreen` is not `stick`, on a short
     * screen. With `scroll` the class in the markup says the same to the
     * browser before this has run.
     */
    let released = $state(false);
    /** The app's own limit. Its value, so that a new object with the same one starts nothing again. */
    const shortHeight = $derived(typeof shortScreen === "object" ? shortScreen?.maxHeight : undefined);
    $effect(() => {
        if (shortHeight !== undefined) {
            const stop = watchShortScreen(shortHeight, (short) => (released = short));
            return () => {
                stop();
                released = false;
            };
        }
        if (shortScreen !== "scroll" || typeof window.matchMedia !== "function") {
            released = false;
            return;
        }
        const query = window.matchMedia("(max-height: 30rem) and (orientation: landscape)");
        const read = () => (released = query.matches);
        read();
        query.addEventListener("change", read);
        return () => query.removeEventListener("change", read);
    });

    /**
     * In a shell with a footer the footer lies over the bottom of the scroller
     * by this much: the bar sticks above it, and the box it scrolls in
     * extends under it.
     */
    const shell = getAppShell();
    const underFooter = $derived(shell?.footerOverlays === true);
    const footerHeight = $derived(shell?.footerHeight ?? 0);

    /**
     * How much of the bottom of this bar's scrolling box a fixed tab bar lies
     * over, in px. Null until measured: then the height a tab bar has.
     */
    let tabBarOverlap = $state<number | null>(null);
    const besideTabBar = $derived(aboveTabBar && shell === undefined);
    $effect(() => {
        const bar = host;
        if (!bar || !besideTabBar) {
            tabBarOverlap = null;
            return;
        }
        const container = findScrollParent(bar);
        const DIALOG = "dialog, [role='dialog'], [role='alertdialog']";
        const dialog = bar.closest(DIALOG);
        return watchTabBars((navs) => {
            const { bottom, height } = stickingBox(container);
            const room = Math.max(0, height - bar.getBoundingClientRect().height);
            let overlap = 0;
            for (const nav of navs) {
                const rect = nav.getBoundingClientRect();
                // Not drawn, or one of the two is in a dialog over the other.
                if (rect.height === 0 || getComputedStyle(nav).visibility !== "visible") continue;
                if (nav.closest(DIALOG) !== dialog) continue;
                overlap = Math.max(overlap, Math.min(bottom - rect.top, room));
            }
            tabBarOverlap = overlap;
        });
    });
    const tabBarOffset = $derived(
        tabBarOverlap === null ? "calc(64px + env(safe-area-inset-bottom, 0px))" : `${tabBarOverlap}px`,
    );

    /** Content is under the bar: from the shell if there is one, else from its own scroller. */
    let ownScrolled = $state(false);
    $effect(() => {
        if (shell || scrollEdge !== "auto" || !host) return;
        return watchScrollEdge(findScrollParent(host), (edge) => (ownScrolled = edge.bottom));
    });
    const scrolledUnder = $derived(
        // Nothing passes under a bar that is part of the content.
        !released && resolveScrolledUnder(scrollEdge, shell ? shell.scrolledBottom : ownScrolled),
    );
    /** Height of the keyboard over the page, in px. 0 on the server and where the page shrinks by itself. */
    let keyboardHeight = $state(0);
    /**
     * How far the bar is raised from the bottom of its scrolling box, in px.
     * Not the keyboard's height: only the part of this box the keyboard covers.
     */
    let lift = $state(0);
    /**
     * The bar's bottom margin in a scrolling box, in px: the most it is
     * raised by there. Not `lift`: a margin is part of what scrolls, and one
     * that shrank as the browser panned to show the caret made that shorter,
     * which moved the caret away, so the browser panned again for the next
     * character. None on the page: the browser can pan to the end of it, and
     * the room would be a blank strip under the bar there.
     */
    let extraRoom = $state(0);

    $effect(() =>
        watchKeyboardHeight((height) => {
            keyboardHeight = height;
        }),
    );

    /**
     * Where a bar in `container` (null: the page) can stick: the box's content
     * edge, inside its border and its own bottom padding.
     */
    function stickingBox(container: HTMLElement | null): { bottom: number; height: number } {
        const page = document.documentElement.clientHeight;
        if (!container) return { bottom: page, height: page };
        const padding = parseFloat(getComputedStyle(container).paddingBottom) || 0;
        return {
            bottom:
                container.getBoundingClientRect().top + container.clientTop + container.clientHeight - padding,
            height: container.clientHeight - padding,
        };
    }

    /**
     * The keyboard covers the screen from the bottom of the visual viewport
     * down. The bar has to rise by as much of its own scrolling box as lies
     * under that line: all of the keyboard's height when the box ends at the
     * bottom of the screen, less when it ends higher (above a tab bar, in a
     * sheet), nothing when it ends above the keyboard. It never leaves the
     * box: a box wholly under the keyboard keeps its bar at its own top.
     */
    $effect(() => {
        const bar = host;
        const height = keyboardHeight;
        if (!bar || height === 0 || released) {
            lift = 0;
            extraRoom = 0;
            return;
        }
        const container = findScrollParent(bar);
        let largest = 0;
        const measure = (event: Event | undefined) => {
            const viewport = window.visualViewport;
            if (!viewport) return;
            const keyboardTop = viewport.offsetTop + viewport.height;
            const box = stickingBox(container);
            const room = Math.max(0, box.height - bar.getBoundingClientRect().height);
            const covered = (from: number) => Math.round(Math.min(Math.max(box.bottom - from, 0), room));
            const raise = covered(keyboardTop);
            lift = raise;
            if (!container) return;
            // A scroll or a pan only ever adds room. Anything else sets it, by
            // the keyboard's height as if nothing were panned; but an overlay
            // that follows the keyboard has moved the box with the pan already.
            if (event?.type === "scroll") largest = Math.max(largest, raise);
            else if (container.closest("[data-keyboard-open]")) largest = raise;
            else largest = covered(document.documentElement.clientHeight - height);
            extraRoom = largest;
        };
        measure(undefined);
        // The box moves on the screen when the page scrolls or is resized.
        // Captured, so a scroll of any ancestor is heard.
        window.addEventListener("scroll", measure, { capture: true, passive: true });
        window.addEventListener("resize", measure);
        window.visualViewport?.addEventListener("resize", measure);
        window.visualViewport?.addEventListener("scroll", measure);
        // An overlay moves itself up over the keyboard, and its content with
        // it: the box then ends above the keyboard, and the bar is not raised
        // a second time. That move is heard here, whichever came first.
        const resized =
            container && typeof ResizeObserver === "function"
                ? new ResizeObserver(() => measure(undefined))
                : undefined;
        if (container) resized?.observe(container);
        return () => {
            resized?.disconnect();
            window.removeEventListener("scroll", measure, true);
            window.removeEventListener("resize", measure);
            window.visualViewport?.removeEventListener("resize", measure);
            window.visualViewport?.removeEventListener("scroll", measure);
        };
    });

    /**
     * The browser scrolls a focused field into view, to the edge of the
     * scroll container: under this bar, since it lies over that edge.
     */
    $effect(() => {
        const bar = host;
        if (!bar || released) return;
        // The bar's own offset from the bottom of the box: what the keyboard
        // lifts it by, or the footer or tab bar it sits above, whichever is more.
        const raised = Math.max(lift, footerHeight, Math.ceil(tabBarOverlap ?? 0));
        const scroller = findScrollParent(bar);
        const reservation = reserveScrollPaddingBottom(scroller ?? document.documentElement);
        const reserve = () => {
            // In a box it sticks above the box's own bottom padding (`stickingBox`).
            const padding = scroller ? parseFloat(getComputedStyle(scroller).paddingBottom) || 0 : 0;
            reservation.set(Math.ceil(bar.getBoundingClientRect().height + padding) + raised);
        };
        reserve();
        const observer =
            typeof ResizeObserver === "function" ? new ResizeObserver(reserve) : undefined;
        observer?.observe(bar);
        // Its padding can change with the bar as it was.
        if (scroller) observer?.observe(scroller);
        return () => {
            observer?.disconnect();
            reservation.release();
        };
    });

    const keyboardOpen = $derived(keyboardHeight > 0);

    /**
     * Where it sticks. On its own the box ends at the bottom and the bar is
     * lifted by `lift`. Over a footer, or a tab bar fixed over the page, it
     * sticks above that, and the keyboard lifts it only as far as it reaches
     * past it: the box extends under it, so `lift` counts from the box's
     * bottom.
     */
    const offsetStyle = $derived.by(() => {
        const overlay = besideTabBar ? "var(--actionbar-overlay)" : "var(--app-shell-footer-overlay, 0px)";
        if (!underFooter && !besideTabBar) {
            return (
                (lift > 0 ? `bottom: ${lift}px; ` : "") + (extraRoom > 0 ? `margin-bottom: ${extraRoom}px;` : "")
            );
        }
        return (
            (besideTabBar ? `--actionbar-overlay: ${tabBarOffset}; ` : "") +
            (lift > 0 ? `bottom: max(${lift}px, ${overlay});` : `bottom: ${overlay};`) +
            (extraRoom > 0 ? ` margin-bottom: max(0px, calc(${extraRoom}px - ${overlay}));` : "")
        );
    });
</script>

<!-- Nothing here takes focus by itself, and the bar never moves focus. -->
<div
    bind:this={host}
    role={label ? "group" : undefined}
    aria-label={label}
    data-keyboard-open={keyboardOpen ? "true" : undefined}
    data-bar-edge="bottom"
    data-scrolled-under={String(scrolledUnder)}
    class={cn(
        // `mt-auto`: in a column taller than its fields, the bar goes to the bottom.
        "material-bar sticky bottom-0 z-sticky mt-auto flex flex-wrap items-center justify-end gap-[8px] pt-3",
        "pl-[max(1rem,env(safe-area-inset-left))] pr-[max(1rem,env(safe-area-inset-right))]",
        // `relative`, not `static`: the bar's fill is a `::before` placed in it,
        // and would cover the page without it. A relative box moves by
        // `bottom`, which is set inline over a shell's footer.
        shortScreen === "scroll" &&
            "[@media(max-height:30rem)_and_(orientation:landscape)]:relative [@media(max-height:30rem)_and_(orientation:landscape)]:bottom-auto!",
        shortHeight !== undefined && released && "relative bottom-auto!",
        // The home indicator is under the keyboard while that is up, and under
        // the footer, which already clears it, when there is one. Above a tab
        // bar of the page only what that leaves of it counts: all of it once
        // the tab bar has gone.
        keyboardOpen || underFooter
            ? "pb-3"
            : besideTabBar
              ? "pb-[max(0.75rem,calc(env(safe-area-inset-bottom)-var(--actionbar-overlay)))]"
              : "pb-[max(0.75rem,env(safe-area-inset-bottom))]",
        className,
    )}
    style="{offsetStyle} {style}"
    {...restProps}
>
    {@render children?.()}
</div>
