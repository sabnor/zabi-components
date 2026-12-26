/**
 * What an app packaged for a phone does its own way: a vibration, the
 * clipboard, a link to another site.
 *
 * In a web view some of these are missing or behave differently from a
 * browser, and the app has a native function in its place. The library does
 * not know which wrapper that is: the app hands the functions to
 * `<ZabiPlatformProvider>`, and what is not handed over stays the browser's.
 *
 * It is Svelte context, as the words of `ZabiStringsProvider` are: it belongs
 * to the request being rendered, and an overlay rendered in `<body>` reads the
 * provider it was written under.
 */
import { getContext, setContext } from "svelte";

/**
 * What the person has just done:
 *
 * - `selection`: chose another segment of a SegmentedControl.
 * - `toggle`: turned a Toggle on or off.
 * - `swipe-action`: pressed one of the actions of a SwipeableListItem.
 * - `pull-to-refresh`: pulled a PullToRefresh so far that letting go
 *   refreshes. Once in a pull.
 * - `destructive-confirm`: pressed the confirm button of a ConfirmDialog with
 *   `variant="danger"`.
 *
 * A minor release may add one, so give a value you do not know no vibration.
 */
export type ZabiHapticMoment = "selection" | "toggle" | "swipe-action" | "pull-to-refresh" | "destructive-confirm";

/** The functions an app may hand over. Each takes one object, so a later version can say more in it. */
export interface ZabiPlatform {
    /**
     * Vibrates for `moment`. Not called for a change your own code makes. The
     * component does not wait for it, and one that fails is ignored.
     */
    haptic?: (detail: { moment: ZabiHapticMoment }) => void | Promise<void>;
    /** Puts `text` on the clipboard. Throw or reject when it could not: the button then says so. */
    copy?: (detail: { text: string }) => void | Promise<void>;
    /** Opens the full address of a page on another site, in place of the browser. */
    openLink?: (detail: { url: string }) => void | Promise<void>;
}

const KEY = Symbol("zabi-platform");
const NONE: ZabiPlatform = {};

/**
 * The functions of the providers above this component. Call it while the
 * component initialises, and read from what it returns when a function is
 * needed, so a change is followed.
 */
export function zabiPlatform(): Readonly<ZabiPlatform> {
    return getContext<ZabiPlatform | undefined>(KEY) ?? NONE;
}

/** For `ZabiPlatformProvider`: makes `platform` what everything below reads. */
export function provideZabiPlatform(platform: Readonly<ZabiPlatform>): void {
    setContext(KEY, platform);
}

/** Vibrates, where the app gave a function for it. Never in the way of what the press does. */
export function playHaptic(platform: Readonly<ZabiPlatform>, moment: ZabiHapticMoment): void {
    const failed = (error: unknown) => {
        if (import.meta.env?.DEV) console.warn("[zabi-components] The `haptic` function of ZabiPlatformProvider failed.", error);
    };
    try {
        void Promise.resolve(platform.haptic?.({ moment })).catch(failed);
    } catch (error) {
        failed(error);
    }
}

/** The link to another site this click would open in this page or a new window, if it is one. */
function outsideLink(event: MouseEvent): HTMLAnchorElement | null {
    if (event.button || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return null;
    const link = event.target instanceof Element ? event.target.closest("a[href]") : null;
    if (!(link instanceof HTMLAnchorElement) || link.hasAttribute("download")) return null;
    // `mailto:` and `tel:` are the system's to open, and a file made in the page (`blob:`) is not another site.
    return /^https?:$/.test(link.protocol) && link.origin !== location.origin ? link : null;
}

/**
 * Hands every press of a link to another site to `open`: those the library
 * draws, those of the app and those in rendered text. Returns what stops it.
 *
 * The press is taken at the very end, so a handler of the app that prevents
 * it is obeyed, also in a dialog in `<body>`, whose handlers Svelte runs last.
 * SvelteKit's router comes before that. It takes a link to another site for a
 * page that is about to go away, and from then on does not ask
 * `beforeNavigate`, so a guard for unsaved changes would be skipped once. It
 * leaves a link for a new window alone, and that is what the link says it is
 * for as long as the press lasts.
 */
export function takeOutsideLinks(open: (url: string) => void): () => void {
    function onCapture(event: MouseEvent) {
        const link = outsideLink(event);
        if (!link) return;
        const url = link.href;
        const target = link.getAttribute("target");
        link.target = "_blank";
        function restore() {
            clearTimeout(timer);
            window.removeEventListener("click", onEnd);
            if (target === null) link!.removeAttribute("target");
            else link!.target = target;
        }
        function onEnd(ending: MouseEvent) {
            if (ending !== event) return;
            restore();
            if (event.defaultPrevented) return;
            event.preventDefault();
            open(url);
        }
        window.addEventListener("click", onEnd);
        // The press never got to the end: something stopped it on the way.
        const timer = setTimeout(restore, 0);
    }
    window.addEventListener("click", onCapture, true);
    return () => window.removeEventListener("click", onCapture, true);
}
