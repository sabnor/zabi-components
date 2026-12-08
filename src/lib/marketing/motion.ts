/**
 * The script half of the site's motion (the rest is motion.css).
 *
 * Everything here is optional: the pages are complete without it. It adds
 * pointer depth on the hero, a reveal fallback for browsers without
 * scroll-driven animations, and the page-to-page cross-fade.
 */

const REDUCED = "(prefers-reduced-motion: reduce)";

export function prefersReducedMotion(): boolean {
    return typeof matchMedia === "function" && matchMedia(REDUCED).matches;
}

export function supportsScrollTimelines(): boolean {
    return typeof CSS !== "undefined" && CSS.supports("animation-timeline: view()");
}

/**
 * Pointer depth: writes the pointer's position over the node, as `--px` and
 * `--py` from -1 to 1, for `.m-pointer` children to read. Mouse and pen
 * only; a finger that scrolls past is not pointing at anything.
 *
 * The node's box is read once per `pointerenter`, never while moving, and the
 * two properties are written at most once a frame.
 */
export function pointerDepth(node: HTMLElement) {
    if (prefersReducedMotion()) return {};

    let rect: DOMRect | undefined;
    let frame = 0;
    let x = 0;
    let y = 0;

    function write() {
        frame = 0;
        node.style.setProperty("--px", x.toFixed(3));
        node.style.setProperty("--py", y.toFixed(3));
    }

    function enter(event: PointerEvent) {
        if (event.pointerType === "touch") return;
        rect = node.getBoundingClientRect();
    }

    function move(event: PointerEvent) {
        if (event.pointerType === "touch" || !rect) return;
        x = Math.max(-1, Math.min(1, ((event.clientX - rect.left) / rect.width) * 2 - 1));
        y = Math.max(-1, Math.min(1, ((event.clientY - rect.top) / rect.height) * 2 - 1));
        if (!frame) frame = requestAnimationFrame(write);
    }

    function leave() {
        rect = undefined;
        x = 0;
        y = 0;
        if (!frame) frame = requestAnimationFrame(write);
    }

    node.addEventListener("pointerenter", enter);
    node.addEventListener("pointermove", move, { passive: true });
    node.addEventListener("pointerleave", leave);

    return {
        destroy() {
            if (frame) cancelAnimationFrame(frame);
            node.removeEventListener("pointerenter", enter);
            node.removeEventListener("pointermove", move);
            node.removeEventListener("pointerleave", leave);
        },
    };
}

/**
 * Reveal fallback. Where `animation-timeline` is missing, the `.m-reveal`
 * blocks that are still below the fold are hidden (`m-pending`) and shown as
 * they arrive. Blocks on screen, or already scrolled past, are never touched,
 * so nothing flashes.
 *
 * Positions come from the observer's own first report: no layout is read
 * here. Call it again after a navigation; blocks already seen are skipped.
 * Returns the function that stops it.
 */
export function installRevealFallback(root: ParentNode = document): () => void {
    if (
        typeof IntersectionObserver === "undefined" ||
        prefersReducedMotion() ||
        supportsScrollTimelines()
    ) {
        return () => {};
    }

    document.documentElement.classList.add("m-io");

    const observer = new IntersectionObserver(
        (entries) => {
            for (const entry of entries) {
                const node = entry.target as HTMLElement;
                if (entry.isIntersecting) {
                    node.classList.remove("m-pending");
                    observer.unobserve(node);
                } else if (!node.dataset.mSeen) {
                    // First report: below the fold waits; above it stays as it is.
                    const below = entry.boundingClientRect.top >= (entry.rootBounds?.bottom ?? 0);
                    if (below) node.classList.add("m-pending");
                    else observer.unobserve(node);
                }
                node.dataset.mSeen = "true";
            }
        },
        { rootMargin: "0px 0px -8% 0px" },
    );

    for (const node of root.querySelectorAll<HTMLElement>(".m-reveal")) {
        if (!node.dataset.mSeen) observer.observe(node);
    }

    return () => {
        observer.disconnect();
        for (const node of root.querySelectorAll<HTMLElement>(".m-pending")) {
            node.classList.remove("m-pending");
        }
    };
}

/** Pages that get the cross-fade: the site, not the QA labs. */
function isSitePage(pathname: string): boolean {
    return !pathname.startsWith("/chaos-lab") && !pathname.startsWith("/phone-lab");
}

function isComponentPage(pathname: string): boolean {
    return /^\/components\/[^/]+/.test(pathname);
}

/**
 * Whether a navigation gets a view transition. Not between two component
 * pages: the catalog keeps its sidebar and scroll position there, and
 * stepping through components should be immediate.
 */
export function shouldCrossFade(from: URL | undefined, to: URL | undefined): boolean {
    if (!from || !to) return false;
    if (from.pathname === to.pathname) return false;
    if (!isSitePage(from.pathname) || !isSitePage(to.pathname)) return false;
    if (isComponentPage(from.pathname) && isComponentPage(to.pathname)) return false;
    if (typeof document === "undefined" || !("startViewTransition" in document)) return false;
    return !prefersReducedMotion();
}
