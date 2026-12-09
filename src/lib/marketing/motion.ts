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
 * The node's box is read once when the pointer starts moving over it, and
 * again only after the page has scrolled (the scroll listener reads nothing:
 * it marks the box as out of date). The two properties are written at most
 * once a frame.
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

    function forget() {
        rect = undefined;
    }

    function move(event: PointerEvent) {
        if (event.pointerType === "touch") return;
        rect ??= node.getBoundingClientRect();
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

    node.addEventListener("pointermove", move, { passive: true });
    node.addEventListener("pointerleave", leave);
    window.addEventListener("scroll", forget, { passive: true });
    window.addEventListener("resize", forget, { passive: true });

    return {
        destroy() {
            if (frame) cancelAnimationFrame(frame);
            node.removeEventListener("pointermove", move);
            node.removeEventListener("pointerleave", leave);
            window.removeEventListener("scroll", forget);
            window.removeEventListener("resize", forget);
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

    // No margin: the root is the screen itself, so "below the fold" below
    // means exactly that, and a block is released with its first visible pixel.
    const observer = new IntersectionObserver((entries) => {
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
    });

    for (const node of root.querySelectorAll<HTMLElement>(".m-reveal")) {
        if (!node.dataset.mSeen) observer.observe(node);
    }

    // Whatever takes keyboard focus is shown at once, whether or not the
    // observer has reported it yet.
    function showFocused(event: Event) {
        let node = event.target instanceof Element ? event.target.closest(".m-pending") : null;
        while (node) {
            node.classList.remove("m-pending");
            node = node.parentElement?.closest(".m-pending") ?? null;
        }
    }
    document.addEventListener("focusin", showFocused);

    return () => {
        observer.disconnect();
        document.removeEventListener("focusin", showFocused);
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
