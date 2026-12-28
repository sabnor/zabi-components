<script lang="ts">
    import type { Snippet } from "svelte";
    import { provideZabiPlatform, takeOutsideLinks, zabiPlatform, type ZabiPlatform } from "../util/platform.js";

    /**
     * For an app packaged for a phone: hands the library the app's own
     * functions for a vibration, the clipboard and a link to another site.
     * Put it around the app, once.
     *
     * ```svelte
     * <ZabiPlatformProvider
     *     haptic={() => Haptics.impact({ style: ImpactStyle.Light })}
     *     copy={({ text }) => Clipboard.write({ string: text })}
     *     openLink={({ url }) => Browser.open({ url })}
     * >
     *     {@render children()}
     * </ZabiPlatformProvider>
     * ```
     *
     * Each function is optional, and what is left out works as it does
     * without the provider: no vibration, the browser's clipboard, the
     * browser's links. The library has no such function of its own and
     * depends on no wrapper. A provider inside another replaces the `haptic`
     * and `copy` it gives, for what is inside it. `openLink` is for the whole
     * page, so there the outer one stays. It renders nothing of its own: no
     * element is added to the page.
     */
    interface Props {
        /**
         * Vibrates for what the person has just done; `moment` says what it
         * was. Without it nothing vibrates.
         */
        haptic?: ZabiPlatform["haptic"];
        /**
         * Puts a text on the clipboard, for CopyButton and CodeBlock. Throw or
         * reject when it could not: the button then says so. Without it, the
         * browser's clipboard.
         */
        copy?: ZabiPlatform["copy"];
        /**
         * Opens a link to another site. It gets every such link on the page
         * (`http:` or `https:`, another origin, with or without
         * `target="_blank"`), also those the library did not draw. A handler
         * of yours that calls `preventDefault()` keeps the link;
         * `stopPropagation()` or `return false` alone does not. A link in text
         * being edited, or with a frame of the page as its `target`, stays
         * the browser's. The browser no longer opens a
         * link you get, so handle a failure in the function; one that throws or
         * rejects is only warned about, in development. Where a provider
         * outside this one has it too, the outer one gets them, and of two
         * side by side the first. Without it, the browser opens links.
         */
        openLink?: ZabiPlatform["openLink"];
        children?: Snippet;
    }

    let { haptic, copy, openLink, children }: Props = $props();

    const outer = zabiPlatform();

    provideZabiPlatform({
        get haptic() {
            return haptic ?? outer.haptic;
        },
        get copy() {
            return copy ?? outer.copy;
        },
        get openLink() {
            return outer.openLink ?? openLink;
        },
    });

    // The page has one set of links, so one provider listens.
    const listens = $derived(!!openLink && !outer.openLink);
    $effect(() => {
        if (listens) return takeOutsideLinks((url) => openLink?.({ url }));
    });
</script>

{@render children?.()}
