/**
 * `fit` on Heading and Text: steps the text down until it fits on one line of
 * the room it has, and wraps it at the smallest size when even that is too
 * wide. `fitText` is the attachment, `fitTextClasses` the classes that go on
 * the same element (`fitInlineClasses` too when it is a `span`).
 *
 * How the room stays independent of the size chosen, so that a fit can never
 * change what it was based on:
 *
 * - The text can break anywhere, so it never widens a flex or grid parent.
 * - A stepped-down element keeps asking for the width of the full-size text.
 *   An empty, zero-height `::before` does that: a grid with one column of
 *   `minmax(0, <full width>)` is that wide where there is room and nothing
 *   where there is not.
 *
 * All elements share one ResizeObserver and one animation frame. Both run
 * before paint, so the full size is not painted in between, and both handle
 * every waiting element at once: the number of layouts does not grow with the
 * number of elements.
 */

/** The smallest size, in rem: `xs`, the smallest step of the type scale. */
export const FIT_FLOOR_REM = 0.75;

/**
 * `whitespace-normal` undoes a `nowrap` from a parent. It has no specificity,
 * so `truncate` on the element itself still cuts at the smallest size.
 */
export const fitTextClasses =
    "[overflow-wrap:anywhere] [:where(&)]:whitespace-normal data-fitted:text-[length:var(--zabi-fit-size)]! data-fitted:leading-[var(--zabi-fit-leading)]! data-fitted:before:grid data-fitted:before:grid-cols-[minmax(0,var(--zabi-fit-width))]";

/** An inline box has no width of its own to fit in. */
export const fitInlineClasses = "inline-block";

/** Room left at the end of a stepped-down line, against rounding (px). */
const SLACK = 0.5;
/** Widths closer than this are the same width (px): layout works in 1/64. */
const SAME = 0.02;
/** Tries before the smallest size is used: one is the rule, more only when part of the content does not scale. */
const TRIES = 4;

/**
 * The next size to try, from the widths measured so far (newest last). With
 * one measurement the width is taken to be proportional to the size; with two
 * the part that does not scale (an icon, a padding) is known as well.
 */
export function nextFitSize(measured: readonly { size: number; width: number }[], room: number, floor: number): number {
    const last = measured[measured.length - 1];
    const before = measured[measured.length - 2];
    let size = (last.size * room) / last.width;
    if (before) {
        const slope = (before.width - last.width) / (before.size - last.size);
        size = slope > 0 ? last.size - (last.width - room) / slope : floor;
    }
    // Down to a hundredth of a pixel, so the rounding never adds width.
    return Math.max(floor, Math.floor(size * 100) / 100);
}

interface Fit {
    node: HTMLElement;
    words: MutationObserver;
    /** Has to be measured, whatever its box says. */
    stale: boolean;
    /** The content box after the last fit: a report of the same box is our own change. */
    width: number;
    height: number;
}

interface Pass {
    fit: Fit;
    restore: (() => void)[];
    room: number;
    /** Border box over content box, across. */
    edges: number;
    /** Border box height, for telling a scale from a rotation. */
    tall: number;
    leading: string;
    rootSize: number;
    floor: number;
    fullWidth: number;
    measured: { size: number; width: number }[];
    /** px, or undefined for the full size. */
    size: number | undefined;
    done: boolean;
}

const fits = new Map<Element, Fit>();
let boxes: ResizeObserver | undefined;
let viewportWidth = 0;
let frame = 0;

const px = (value: string) => Number.parseFloat(value) || 0;

/** The content box in layout pixels, which no transform touches, and what is around it. */
function boxOf(style: CSSStyleDeclaration) {
    const across = px(style.paddingLeft) + px(style.paddingRight) + px(style.borderLeftWidth) + px(style.borderRightWidth);
    const down = px(style.paddingTop) + px(style.paddingBottom) + px(style.borderTopWidth) + px(style.borderBottomWidth);
    const inner = style.boxSizing === "border-box" ? 1 : 0;
    return { width: px(style.width) - inner * across, height: px(style.height) - inner * down, across, down };
}

/** Sets a style over everything else and gives back the one that was there. */
function hold(node: HTMLElement, name: string, value: string): () => void {
    const before = node.style.getPropertyValue(name);
    const priority = node.style.getPropertyPriority(name);
    node.style.setProperty(name, value, "important");
    return () => {
        if (before) node.style.setProperty(name, before, priority);
        else node.style.removeProperty(name);
    };
}

/** The width of the text on its one line, in layout pixels. */
function lineWidth({ fit: { node }, room, edges, tall }: Pass): number {
    const outer = node.getBoundingClientRect();
    const scale = outer.width / (room + edges);
    // A dialog that is scaling in is measured through its scale.
    if (scale > 0.01 && Math.abs(outer.height / tall - scale) < 0.01) {
        const range = document.createRange();
        range.selectNodeContents(node);
        const width = range.getBoundingClientRect().width;
        return Math.abs(scale - 1) < 0.0002 ? width : width / scale;
    }
    // Rotated, or scaled to nothing: whole pixels are what there is.
    const over = node.scrollWidth - node.clientWidth;
    return over > 0 ? room + over + SLACK : room;
}

function clear(node: HTMLElement): void {
    node.removeAttribute("data-fitted");
    for (const name of ["size", "leading", "width"]) node.style.removeProperty(`--zabi-fit-${name}`);
}

function apply(pass: Pass): void {
    const { node } = pass.fit;
    if (pass.size === undefined) return;
    // In rem, so a new text size in the browser reaches a stepped-down text as well.
    node.style.setProperty("--zabi-fit-size", `${pass.size / pass.rootSize}rem`);
    node.style.setProperty("--zabi-fit-leading", pass.leading);
    node.style.setProperty("--zabi-fit-width", `${pass.fullWidth}px`);
    node.setAttribute("data-fitted", "");
}

/** Fits every element in `batch`, all writes before all reads in each step. */
function fitAll(batch: Fit[]): void {
    // 1. The full size, free to wrap: how much room there is.
    const holds = batch.map(({ node }) => {
        // A transition on the size would be measured half-way.
        const restore = hold(node, "transition", "none");
        clear(node);
        return restore;
    });
    const rootSize = px(getComputedStyle(document.documentElement).fontSize) || 16;
    const passes: Pass[] = [];
    for (const fit of batch) {
        const style = getComputedStyle(fit.node);
        const box = boxOf(style);
        // Not shown, or no box of its own: it is reported again when it has one.
        if (!(box.width > 0) || !style.writingMode.startsWith("horizontal")) continue;
        const full = px(style.fontSize);
        const pass: Pass = {
            fit,
            restore: [],
            room: box.width,
            edges: box.across,
            tall: box.height + box.down,
            leading: style.lineHeight.endsWith("px") ? String(px(style.lineHeight) / full) : style.lineHeight,
            rootSize,
            floor: FIT_FLOOR_REM * rootSize,
            fullWidth: 0,
            measured: [{ size: full, width: 0 }],
            size: undefined,
            done: full <= FIT_FLOOR_REM * rootSize,
        };
        fit.stale = false;
        passes.push(pass);
    }

    // 2. On one line, in a box that keeps its size so nothing around it moves
    // (a page that got shorter for a moment would lose its scroll position).
    let open = passes.filter((pass) => !pass.done);
    const frozen = open.map((pass) => {
        const { width, height } = getComputedStyle(pass.fit.node);
        return { pass, width, height };
    });
    for (const { pass, width, height } of frozen) {
        const { node } = pass.fit;
        pass.restore.push(
            hold(node, "white-space", "nowrap"),
            hold(node, "overflow", "hidden"),
            hold(node, "width", width),
            hold(node, "height", height),
        );
    }
    for (const pass of open) {
        pass.fullWidth = pass.measured[0].width = lineWidth(pass);
        pass.done = pass.fullWidth <= pass.room + SAME;
    }

    // 3. Down until it fits.
    open = open.filter((pass) => !pass.done);
    for (let tries = 1; open.length > 0; tries += 1) {
        for (const pass of open) {
            pass.size = tries < TRIES ? nextFitSize(pass.measured, pass.room - SLACK, pass.floor) : pass.floor;
            apply(pass);
        }
        // Nothing to check at the smallest size: it wraps there if it has to.
        open = open.filter((pass) => pass.size! > pass.floor);
        for (const pass of open) {
            const width = lineWidth(pass);
            pass.measured.push({ size: pass.size!, width });
            pass.done = width <= pass.room - SLACK / 2;
        }
        open = open.filter((pass) => !pass.done);
    }

    // 4. Let go, and note the box this gave.
    for (const { restore } of passes) for (const undo of restore) undo();
    for (const { fit } of passes) {
        const box = boxOf(getComputedStyle(fit.node));
        fit.width = box.width;
        fit.height = box.height;
    }
    // Only now: the read above settled the size, so there is nothing to animate.
    for (const undo of holds) undo();
    for (const { words } of batch) words.takeRecords();
}

const same = (a: number, b: number) => Math.abs(a - b) <= SAME;

/** Fits what waits, ahead of the layout of the coming frame. */
function flush(): void {
    frame = 0;
    const waiting = [...fits.values()].filter((fit) => fit.stale);
    if (waiting.length > 0) fitAll(waiting);
}

function nextFrame(): void {
    frame ||= requestAnimationFrame(flush);
}

function onBoxes(entries: ResizeObserverEntry[]): void {
    const now = new Map<Fit, DOMRectReadOnly>();
    for (const { target, contentRect } of entries) {
        const fit = fits.get(target);
        if (!fit || (!fit.stale && same(contentRect.width, fit.width) && same(contentRect.height, fit.height))) continue;
        if (!fit.stale && contentRect.width >= fit.width - SAME && contentRect.height <= fit.height + SAME) {
            // More room only: the line is still whole, so it can wait a frame.
            fit.stale = true;
            nextFrame();
            continue;
        }
        now.set(fit, contentRect);
    }
    if (now.size === 0) return;
    fitAll([...now.keys()]);
    // A box that changes in its own callback is a "ResizeObserver loop" error
    // on the window. Look again in the next frame instead, before it paints.
    // An observer on a parent can still give one: waiting a frame would avoid
    // it, but paint the text wrapped in between.
    for (const [fit, rect] of now) {
        if (same(rect.width, fit.width) && same(rect.height, fit.height)) continue;
        boxes?.disconnect();
        requestAnimationFrame(() => {
            for (const node of fits.keys()) boxes?.observe(node);
        });
        return;
    }
}

/**
 * Has them fitted before the next paint. The animation frame comes ahead of
 * every ResizeObserver, so an observer on a parent sees the final height. When
 * this frame's callbacks have already run, the fresh observation, which is
 * always reported, does it instead.
 */
function refit(which: Iterable<Fit>): void {
    for (const fit of which) {
        fit.stale = true;
        boxes?.unobserve(fit.node);
        boxes?.observe(fit.node);
    }
    nextFrame();
}

const refitAll = () => refit(fits.values());

/** The full size can follow the viewport (`fluid`, `sm:`) in a box that does not. */
function onViewport(): void {
    // A phone's address bar changes the height only.
    if (window.innerWidth === viewportWidth) return;
    viewportWidth = window.innerWidth;
    refitAll();
}

/** The attachment. Nothing happens on the server or without `ResizeObserver`: the text keeps its full size. */
export function fitText(node: HTMLElement): (() => void) | void {
    if (typeof ResizeObserver === "undefined") return;
    if (!boxes) {
        boxes = new ResizeObserver(onBoxes);
        viewportWidth = window.innerWidth;
        window.addEventListener("resize", onViewport);
        document.fonts?.addEventListener?.("loadingdone", refitAll);
    }
    const fit: Fit = {
        node,
        words: new MutationObserver(() => refit([fit])),
        stale: true,
        width: 0,
        height: 0,
    };
    fits.set(node, fit);
    fit.words.observe(node, {
        attributes: true,
        attributeFilter: ["class", "style"],
        characterData: true,
        childList: true,
        subtree: true,
    });
    // Before the first paint, for all that were mounted together.
    refit([fit]);
    if (document.fonts?.status === "loading") {
        void document.fonts.ready.then(() => {
            if (fits.get(node) === fit) refit([fit]);
        });
    }

    return () => {
        fit.words.disconnect();
        boxes?.unobserve(node);
        fits.delete(node);
        clear(node);
        if (fits.size > 0) return;
        cancelAnimationFrame(frame);
        frame = 0;
        boxes?.disconnect();
        boxes = undefined;
        window.removeEventListener("resize", onViewport);
        document.fonts?.removeEventListener?.("loadingdone", refitAll);
    };
}
