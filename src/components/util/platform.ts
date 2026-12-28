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
     * Vibrates for `moment`. Not called for a change your own code makes, nor
     * for a segment picked before the page hydrated. The component does not
     * wait for it, and one that fails is only warned about, in development.
     */
    haptic?: (detail: { moment: ZabiHapticMoment }) => void | Promise<void>;
    /** Puts `text` on the clipboard. Throw or reject when it could not: the button then says so. */
    copy?: (detail: { text: string }) => void | Promise<void>;
    /**
     * Opens the full address of a page on another site, in place of the
     * browser, which no longer opens it: when yours fails, the link does
     * nothing. So handle that in the function: open the page another way, or
     * tell the person. One that throws or rejects is only warned about, in
     * development.
     *
     * A handler that calls `preventDefault()` keeps the link, and nothing
     * else does: not `stopPropagation()`, nor `return false` in an inline
     * `onclick`. Those still count as a press of the link.
     */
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

/** Calls a function of the app. One that throws or rejects is said in development, and is never in the way of the press. */
function callApp(name: keyof ZabiPlatform, call: () => void | Promise<void>): void {
    const failed = (error: unknown) => {
        if (import.meta.env?.DEV) console.warn(`[zabi-components] The \`${name}\` function of ZabiPlatformProvider failed.`, error);
    };
    try {
        void Promise.resolve(call()).catch(failed);
    } catch (error) {
        failed(error);
    }
}

/** Vibrates, where the app gave a function for it. Never in the way of what the press does. */
export function playHaptic(platform: Readonly<ZabiPlatform>, moment: ZabiHapticMoment): void {
    callApp("haptic", () => platform.haptic?.({ moment }));
}

type Link = HTMLAnchorElement | SVGAElement;

const XLINK = "http://www.w3.org/1999/xlink";
const isLink = (node: EventTarget): node is Link =>
    node instanceof Element && node.localName === "a" && (node.hasAttribute("href") || node.hasAttributeNS(XLINK, "href"));

/** A press there places the caret: a browser opens no link in text that is being edited. */
function isEdited(link: Link): boolean {
    const host = link.closest("[contenteditable]");
    return !!host && host.getAttribute("contenteditable")?.toLowerCase() !== "false";
}

/** The link's `target` (or the one `<base>` gives) is a frame in the page, which shows the other site there. */
function opensInFrame(link: Link): boolean {
    const target = link.getAttribute("target") || document.querySelector("base[target]")?.getAttribute("target");
    return !!target && [...document.querySelectorAll("iframe")].some((frame) => frame.name === target);
}

/** The link to another site this click would open in this page or a new window, if it is one. */
function outsideLink(event: MouseEvent): { link: Link; url: string } | null {
    if (event.defaultPrevented || !event.cancelable) return null;
    if (event.button || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return null;
    // The path, not `closest`: it goes on into an open shadow root and out of it.
    const link = event.composedPath().find(isLink);
    if (!link || link.hasAttribute("download") || isEdited(link) || opensInFrame(link)) return null;
    const href = link.getAttribute("href") ?? link.getAttributeNS(XLINK, "href") ?? "";
    let url: URL;
    try {
        url = new URL(href, link.baseURI);
    } catch {
        return null;
    }
    // `mailto:` and `tel:` are the system's to open, and a file made in the page (`blob:`) is not another site.
    return /^https?:$/.test(url.protocol) && url.origin !== location.origin ? { link, url: url.href } : null;
}

/** The functions of the providers that are listening, the first one first. One listener serves them all. */
const openers: ((url: string) => void | Promise<void>)[] = [];

/**
 * Takes the press from the browser at its start and decides at its end.
 *
 * At its end, because a handler of the app that prevents the press is obeyed,
 * also one in a dialog in `<body>`, whose handlers Svelte runs last. At its
 * start, because a handler may stop it on the way: nothing here runs after
 * that before the browser opens the link. So the browser is told no at once,
 * and until the end the event answers the app's handlers as if it had not
 * been: `defaultPrevented` is what they made of it.
 *
 * SvelteKit's router comes before the end too. It takes a link to another
 * site for a page that is about to go away, and from then on does not ask
 * `beforeNavigate`, so a guard for unsaved changes would be skipped once. It
 * leaves a link for a new window alone, and that is what the link says it is
 * for as long as the press lasts.
 */
function takePress(event: MouseEvent): void {
    const found = outsideLink(event);
    if (!found) return;
    const { link, url } = found;

    let refused = false;
    event.preventDefault();
    Object.defineProperties(event, {
        defaultPrevented: { configurable: true, get: () => refused },
        preventDefault: { configurable: true, value: () => void (refused = true) },
        returnValue: { configurable: true, get: () => !refused, set: (value) => void (refused ||= !value) },
    });
    const target = link.getAttribute("target");
    link.setAttribute("target", "_blank");

    function end() {
        clearTimeout(timer);
        window.removeEventListener("click", atWindow);
        for (const name of ["defaultPrevented", "preventDefault", "returnValue"]) Reflect.deleteProperty(event, name);
        if (target === null) link.removeAttribute("target");
        else link.setAttribute("target", target);
        const open = openers[0];
        if (!refused && open) callApp("openLink", () => open(url));
    }
    const atWindow = (ending: MouseEvent) => {
        if (ending === event) end();
    };
    window.addEventListener("click", atWindow);
    // Something stopped it on the way: the press is over once its handlers have run.
    const timer = setTimeout(end);
}

/**
 * Hands every press of a link to another site to `open`: those the library
 * draws, those of the app and those in rendered text. Returns what stops it.
 */
export function takeOutsideLinks(open: (url: string) => void | Promise<void>): () => void {
    if (openers.push(open) === 1) window.addEventListener("click", takePress, true);
    return () => {
        openers.splice(openers.indexOf(open), 1);
        if (openers.length === 0) window.removeEventListener("click", takePress, true);
    };
}
