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
     * for a few seconds that it is back. Put one in the root layout:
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
     * that is unlocked gets the same time to reconnect.
     *
     * Each of the two is read out politely with `announce`, once, also while
     * a dialog is open; the line itself is not a live region. It is drawn
     * under an open dialog or sheet.
     *
     * The line lies over the page, moves nothing, and lets every press
     * through to what is under it. It keeps clear of the notch and of an
     * `AppShell`'s top bar. Under a sticky bar of your own, or an `AppBar` or
     * `TopNavbar` outside a shell, say how tall the bar is, without the safe
     * area, with `--connection-status-top-offset` on it or any ancestor:
     *
     * ```svelte
     * <ConnectionStatus style="--connection-status-top-offset: 56px" />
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
        /** How long the connection has to be gone before it is told, in milliseconds. */
        delay?: number;
        /** Overrides for the built-in strings: `lost` and `restored`. */
        strings?: Partial<ConnectionStatusStrings>;
        /** Extra classes for the line. */
        class?: string;
    };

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

    $effect(() => {
        if (connected) {
            // Only a loss that was told has a return to tell.
            untrack(() => shown === "lost" && tell("restored"));
            return;
        }
        // Gone again while the line still says it is back: that is no longer true.
        untrack(() => shown === "restored" && (shown = null));
        if (!pageVisible || untrack(() => shown) === "lost") return;
        const timer = setTimeout(() => tell("lost"), delay);
        return () => clearTimeout(timer);
    });

    // Apart from the effect above: a short drop must not leave the line standing.
    $effect(() => {
        if (shown !== "restored") return;
        const timer = setTimeout(() => (shown = null), CONNECTION_RESTORED_FOR);
        return () => clearTimeout(timer);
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
        data-status={shown}
    >
        {#if shown === "lost"}
            <WifiOff size={16} class="shrink-0 text-warning-text" aria-hidden="true" />
        {:else}
            <Wifi size={16} class="shrink-0 text-success-text" aria-hidden="true" />
        {/if}
        <span class="min-w-0 [overflow-wrap:anywhere]">{text[shown]}</span>
    </div>
{/if}
