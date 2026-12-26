<script lang="ts">
    import { onMount, untrack } from "svelte";
    import type { HTMLAttributes } from "svelte/elements";
    import Wifi from "@lucide/svelte/icons/wifi";
    import WifiOff from "@lucide/svelte/icons/wifi-off";
    import { announce } from "../util/announce.js";
    import { cn } from "../util/cn.js";
    import {
        CONNECTION_DELAY,
        CONNECTION_RESTORED_FOR,
        DEFAULT_CONNECTION_STATUS_STRINGS,
        type ConnectionStatusStrings,
    } from "../util/connection-status.js";
    import { mergeStrings } from "../util/ready-made-strings.js";
    import { zabiStringsFor } from "../util/zabi-strings.js";

    /**
     * A line at the top of the screen that says the connection is lost, and
     * for a few seconds that it is back. Put one in the root layout, and only
     * one: two lie on each other and are both read out:
     *
     * ```svelte
     * <ConnectionStatus />
     * ```
     *
     * Without `online` it goes by the browser (`navigator.onLine`), which
     * knows whether there is a network and not whether it works. An app that
     * knows more says so, from the state of its realtime channel for example:
     *
     * ```svelte
     * <ConnectionStatus online={channel.joined} />
     * ```
     *
     * A drop shorter than `delay` is not told, and neither is the return from
     * it. Time the page spends in the background does not count, so a phone
     * that is unlocked gets the same time to reconnect; a return in the
     * background is told when the page is seen again.
     *
     * Each of the two is read out politely with `announce`, once, also while
     * a dialog is open; the line itself is not a live region. It is drawn
     * under an open dialog or sheet.
     *
     * The line lies over the page, moves nothing, and lets every press
     * through to what is under it. While a control under it has focus it is
     * drawn below that control. It keeps clear of the notch and of an
     * `AppShell`'s top bar. Under a sticky bar of your own, or an `AppBar` or
     * `TopNavbar` outside a shell, say how tall the bar is, without the safe
     * area and in the bar's own unit (`h-14` is `3.5rem`, which grows with
     * the text), with `--connection-status-top-offset` on it or any ancestor:
     *
     * ```svelte
     * <ConnectionStatus style="--connection-status-top-offset: 3.5rem" />
     * ```
     *
     * The server renders nothing: it cannot know.
     *
     * Other attributes (`id`, `data-*`, `style`, ...) land on the line's
     * `<div>`, which is in the page only while it says something.
     */
    type Props = Omit<HTMLAttributes<HTMLDivElement>, "class" | "children"> & {
        /**
         * Whether there is a connection, as the app knows it. What is given
         * here is the whole answer: the browser is not asked. Without it (or
         * with `undefined`), the browser's own state.
         */
        online?: boolean;
        /** How long the connection has to be gone before it is told, in milliseconds. `Infinity` never tells. */
        delay?: number;
        /** Overrides for the built-in strings: `lost` and `restored`. */
        strings?: Partial<ConnectionStatusStrings>;
        /** Extra classes for the line. */
        class?: string;
    };

    /** The longest single timer of a wait, in milliseconds. */
    const STEP = 250;
    /** Kept free around a control that has focus, in px: its ring, and a gap. */
    const FOCUS_ROOM = 8;

    let { online, delay = CONNECTION_DELAY, strings, class: className = "", ...restProps }: Props = $props();

    /** The app-wide words for this component, from a `ZabiStringsProvider` above it, if there is one. */
    const provided = zabiStringsFor("connectionStatus");
    const text = $derived(mergeStrings(DEFAULT_CONNECTION_STATUS_STRINGS, provided(), strings));

    /** True until the browser has been asked, so the server and the first render agree. */
    let browserOnline = $state(true);
    let pageVisible = $state(true);
    const connected = $derived(online ?? browserOnline);

    /** What the line says now; `null` is no line. */
    let shown = $state<"lost" | "restored" | null>(null);

    onMount(() => {
        const update = () => {
            browserOnline = navigator.onLine;
            pageVisible = document.visibilityState !== "hidden";
        };
        update();
        window.addEventListener("online", update);
        window.addEventListener("offline", update);
        document.addEventListener("visibilitychange", update);
        return () => {
            window.removeEventListener("online", update);
            window.removeEventListener("offline", update);
            document.removeEventListener("visibilitychange", update);
        };
    });

    function tell(what: "lost" | "restored") {
        shown = what;
        announce(text[what]);
    }

    /**
     * Calls `then` after `ms` of the page running, and returns what stops it.
     * In short steps: a page that stood still (a phone asleep, a busy script)
     * wakes to one overdue step and not to an overdue wait. It also takes a
     * wait longer than one timer can hold.
     */
    function after(ms: number, then: () => void): () => void {
        if (ms === Infinity) return () => {};
        let timer: ReturnType<typeof setTimeout>;
        const step = (left: number) => {
            const part = Math.min(Math.max(left, 0), STEP);
            timer = setTimeout(() => (left > part ? step(left - part) : then()), part);
        };
        step(ms);
        return () => clearTimeout(timer);
    }

    $effect(() => {
        if (connected) {
            // Only a loss that was told has a return to tell, and to a page that is seen.
            if (pageVisible) untrack(() => shown === "lost" && tell("restored"));
            return;
        }
        // Gone again while the line still says it is back: that is no longer true.
        untrack(() => shown === "restored" && (shown = null));
        if (!pageVisible || untrack(() => shown) === "lost") return;
        return after(delay, () => tell("lost"));
    });

    // Apart from the effect above: a short drop must not leave the line standing.
    $effect(() => {
        if (shown !== "restored" || !pageVisible) return;
        return after(CONNECTION_RESTORED_FOR, () => (shown = null));
    });

    let element = $state<HTMLDivElement>();
    /** How far down the line is moved, in px, to leave the control that has focus in sight. */
    let shift = $state(0);

    /** Below the control that has focus, if the line would lie on it from where it rests. */
    function place() {
        const focused = document.activeElement;
        let next = 0;
        if (element && focused && focused !== document.body) {
            const line = element.getBoundingClientRect();
            const control = focused.getBoundingClientRect();
            const top = line.top - shift;
            const covers =
                control.width > 0 &&
                control.height > 0 &&
                // Most of a tall text field stays in sight beside the line.
                control.height <= 2 * line.height &&
                control.top - FOCUS_ROOM < top + line.height &&
                control.bottom + FOCUS_ROOM > top &&
                control.left - FOCUS_ROOM < line.right &&
                control.right + FOCUS_ROOM > line.left;
            const below = control.bottom + FOCUS_ROOM;
            // Something too tall to go below is not hidden by a line either.
            if (covers && below + line.height <= window.innerHeight) next = below - top;
        }
        shift = next;
    }

    $effect(() => {
        if (!element) return;
        // The text decides how tall the line is.
        void text[shown ?? "lost"];
        untrack(place);
        let frame = 0;
        const later = () => {
            frame ||= requestAnimationFrame(() => {
                frame = 0;
                place();
            });
        };
        document.addEventListener("focusin", later);
        document.addEventListener("focusout", later);
        document.addEventListener("scroll", later, { capture: true, passive: true });
        window.addEventListener("resize", later);
        return () => {
            cancelAnimationFrame(frame);
            document.removeEventListener("focusin", later);
            document.removeEventListener("focusout", later);
            document.removeEventListener("scroll", later, { capture: true });
            window.removeEventListener("resize", later);
        };
    });
</script>

{#if shown}
    <div
        {...restProps}
        class={cn(
            "pointer-events-none fixed z-fixed mx-auto flex w-fit items-center gap-2 rounded-container border px-3 py-2 text-sm font-medium text-headline shadow-lg",
            "top-[calc(max(var(--app-shell-top-inset,0px),env(safe-area-inset-top,0px))_+_var(--connection-status-top-offset,0px)_+_8px)]",
            "right-[calc(env(safe-area-inset-right,0px)_+_16px)] left-[calc(env(safe-area-inset-left,0px)_+_16px)]",
            "transition-opacity duration-(--duration-base) motion-reduce:transition-none starting:opacity-0",
            shown === "lost" ? "border-warning-border bg-warning-subtle" : "border-success-border bg-success-subtle",
            className,
        )}
        style:translate={shift ? `0 ${shift}px` : undefined}
        data-status={shown}
        bind:this={element}
    >
        {#if shown === "lost"}
            <WifiOff size={16} class="shrink-0 text-warning-text" aria-hidden="true" />
        {:else}
            <Wifi size={16} class="shrink-0 text-success-text" aria-hidden="true" />
        {/if}
        <span class="min-w-0 [overflow-wrap:anywhere]">{text[shown]}</span>
    </div>
{/if}
