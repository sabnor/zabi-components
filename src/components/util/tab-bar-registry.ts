/**
 * The tab bars that are fixed over the page without an `AppShell`, for what
 * has to stay above them. In a shell nobody asks here: the shell knows its
 * own footer.
 *
 * `BottomTabBar` registers its `<nav>` when it mounts. A bar that watches is
 * told whenever one comes, goes or moves, so the order they mount in does
 * not matter. While nothing watches, nothing is observed.
 */

const mounted = new Set<HTMLElement>();
const watchers = new Set<() => void>();

const tell = () => watchers.forEach((watcher) => watcher());

/** Adds a fixed tab bar. The returned function takes it out again. */
export function registerTabBar(nav: HTMLElement): () => void {
    mounted.add(nav);
    tell();
    return () => {
        mounted.delete(nav);
        tell();
    };
}

/**
 * An animation that ends is running on the element or on what it is in. One
 * that follows a scroll says `running` for as long as it is there, at rest
 * too; what it moves is read on the scroll.
 */
function isMoving(element: HTMLElement): boolean {
    for (let node: HTMLElement | null = element; node; node = node.parentElement) {
        const running = node.getAnimations?.().some(
            (animation) =>
                animation.playState === "running" &&
                animation.timeline === document.timeline &&
                Number.isFinite(animation.effect?.getComputedTiming().endTime),
        );
        if (running) return true;
    }
    return false;
}

/**
 * Calls `onMove` with the tab bars now, and again whenever one may have
 * moved on the screen: on every frame while a transition or an animation
 * carries it. Call it in the browser; the returned function stops it.
 */
export function watchTabBars(onMove: (navs: readonly HTMLElement[]) => void): () => void {
    let frame = 0;
    /** An attribute has changed since the last frame, and was followed at once. */
    let answered = false;
    const read = () => onMove([...mounted]);

    /** Now, for two more frames (what a change starts is not running yet), and until it has come to rest. */
    const follow = () => {
        cancelAnimationFrame(frame);
        let settling = 2;
        const step = () => {
            read();
            settling -= 1;
            if (settling >= 0 || [...mounted].some(isMoving)) frame = requestAnimationFrame(onframe);
        };
        const onframe = () => {
            answered = false;
            step();
        };
        step();
    };

    // What a watcher does with a read can change an attribute observed here (the page's
    // scroll-padding). In WebKit a bar in a transition has moved a little by the time that is
    // reported, so following each at once went round until the transition had ended, and the page
    // stood still for as long. The second in a frame waits for the next one.
    const onAttribute = () => {
        if (!answered) {
            answered = true;
            follow();
            return;
        }
        cancelAnimationFrame(frame);
        frame = requestAnimationFrame(() => {
            answered = false;
            follow();
        });
    };

    // A bar hides by a class or a style, on itself or on what it is in, or at a
    // breakpoint. A size observer hears the last, and not a transform.
    const sizes = typeof ResizeObserver === "function" ? new ResizeObserver(follow) : undefined;
    const attributes = new MutationObserver(onAttribute);
    const watcher = () => {
        sizes?.disconnect();
        attributes.disconnect();
        for (const nav of mounted) {
            sizes?.observe(nav);
            for (let node: HTMLElement | null = nav; node; node = node.parentElement) {
                attributes.observe(node, { attributes: true });
            }
        }
        follow();
    };
    // Whatever else sets one moving, a rule that follows a sibling or a scroll.
    const onTransition = (event: Event) => {
        const target = event.target;
        if (target instanceof Node && [...mounted].some((nav) => target.contains(nav))) follow();
    };

    watchers.add(watcher);
    watcher();
    document.addEventListener("transitionrun", onTransition);
    window.addEventListener("scroll", read, { capture: true, passive: true });
    window.addEventListener("resize", read);
    window.visualViewport?.addEventListener("resize", read);
    return () => {
        watchers.delete(watcher);
        cancelAnimationFrame(frame);
        sizes?.disconnect();
        attributes.disconnect();
        document.removeEventListener("transitionrun", onTransition);
        window.removeEventListener("scroll", read, true);
        window.removeEventListener("resize", read);
        window.visualViewport?.removeEventListener("resize", read);
    };
}
