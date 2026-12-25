/**
 * `fit` on Heading and Text: steps the text down until it fits on one line of
 * the room it has, and wraps it at the smallest size when even that is too
 * wide. `fitAttachment(fit)` is the attachment, `fitTextClasses` the classes
 * that go on the same element (`fitInlineClasses` too when it is a `span`).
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
 *
 * `data-fitted` is on a stepped-down element (`keep` with the `::before`).
 * The others are there only while it is measured, and are classes so that the
 * app's inline styles are never touched:
 *
 * - `data-fitting`: no transitions, inside it as well. One on the size would
 *   be measured half-way.
 * - `data-fit-line`: on one line, in a box that keeps its size so nothing
 *   around it moves. `whole` lets that box grow to the text.
 * - `data-fit-static`: for a `relative` element, so a badge positioned in it
 *   is not counted as text that sticks out.
 */
export const fitTextClasses = [
    "[overflow-wrap:anywhere] [:where(&)]:whitespace-normal",
    "data-fitted:text-[length:var(--zabi-fit-size)]! data-fitted:leading-[var(--zabi-fit-leading)]!",
    "data-[fitted=keep]:before:grid data-[fitted=keep]:before:grid-cols-[minmax(0,var(--zabi-fit-keep))]",
    "data-fitting:transition-none! data-fitting:**:transition-none!",
    "data-fit-line:whitespace-nowrap! data-fit-line:overflow-hidden! data-fit-line:w-(--zabi-fit-w)! data-fit-line:h-(--zabi-fit-h)!",
    "data-[fit-line=whole]:min-w-max! data-fit-static:static!",
].join(" ");

/** An inline box has no width of its own to fit in. */
export const fitInlineClasses = "inline-block";

/** Room left at the end of a stepped-down line, against rounding (px). */
const SLACK = 1;
/** Widths closer than this are the same width (px): layout works in 1/64. */
const SAME = 0.02;
/** Tries before the smallest size is used: one is the rule, more only when part of the content does not scale. */
const TRIES = 4;
/** How often one width may come back, with no pause this long (ms), before it is a loop and not a resize. */
const REPEATS = 3;
const PAUSE = 200;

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

/** What `fit` takes besides `true`. An empty object is the same as `true`. */
export interface FitOptions {
    keepLineHeight?: boolean;
}

interface Fit {
    node: HTMLElement;
    /** The line height stays what it is at the full size, for as long as the text is on one line. */
    keepLine: boolean;
    words: MutationObserver;
    /** Has to be measured, whatever its box says. */
    stale: boolean;
    /** The content box after the last fit: a report of the same box is our own change. */
    width: number;
    height: number;
    /** The widths reported since the last pause or change from outside, and how often. */
    seen: Map<number, number>;
    seenAt: number;
    /** One last fit once the box rests, for a quick resize that looked like a loop. */
    settling: ReturnType<typeof setTimeout> | undefined;
    /** That last fit has been made: a real loop must not start again from it. */
    settled: boolean;
}

const MEASURING = ["data-fitting", "data-fit-line", "data-fit-static"];
const NAMES = ["size", "leading", "keep", "w", "h"] as const;
const fits = new Map<Element, Fit>();
let boxes: ResizeObserver | undefined;
let viewportWidth = 0;
let frame = 0;
/** The fonts in use, by name and cut: a sample of text in each, in `probeRoot`, and the width it has. */
const probes = new Map<string, { sample: HTMLElement; width: number }>();
let probeRoot: ShadowRoot | undefined;
let faces: ResizeObserver | undefined;

const px = (value: string) => Number.parseFloat(value) || 0;

/** The content box in layout pixels, which no transform touches. */
function boxOf(style: CSSStyleDeclaration) {
    const across = px(style.paddingLeft) + px(style.paddingRight) + px(style.borderLeftWidth) + px(style.borderRightWidth);
    const down = px(style.paddingTop) + px(style.paddingBottom) + px(style.borderTopWidth) + px(style.borderBottomWidth);
    const inner = style.boxSizing === "border-box" ? 1 : 0;
    return { width: px(style.width) - inner * across, height: px(style.height) - inner * down };
}

const set = (node: HTMLElement, name: (typeof NAMES)[number], value: string) => node.style.setProperty(`--zabi-fit-${name}`, value);

/**
 * Watches one font. `document.fonts` has events for a face that loads, and
 * none for one that was loaded before a script added it, or that is taken
 * away. The width of a line in that font changes in all of these. It depends
 * on nothing a fit does, so it cannot start a loop.
 *
 * The samples are outside `body` and in a closed shadow root, so a search for
 * the text, by a test for example, does not find it twice. A sample is text
 * from the page: other letters could load a part of the font nobody needs.
 */
function watchFont({ fontFamily, fontWeight, fontStyle, fontStretch }: CSSStyleDeclaration, node: HTMLElement): void {
    const key = [fontFamily, fontWeight, fontStyle, fontStretch].join("|");
    if (probes.has(key)) return;
    const text = node.textContent?.trim().slice(0, 40);
    if (!text) return;
    if (!probeRoot) {
        const host = document.createElement("div");
        host.setAttribute("aria-hidden", "true");
        host.style.cssText = "position: fixed; top: 0; left: 0; width: 0; height: 0; overflow: hidden; visibility: hidden; pointer-events: none;";
        probeRoot = host.attachShadow({ mode: "closed" });
        document.documentElement.append(host);
    }
    const sample = document.createElement("span");
    sample.style.cssText = "position: absolute; white-space: nowrap; letter-spacing: 0; word-spacing: 0; text-transform: none;";
    Object.assign(sample.style, { fontFamily, fontWeight, fontStyle, fontStretch, fontSize: "100px" });
    sample.textContent = text;
    probeRoot.append(sample);
    probes.set(key, { sample, width: -1 });
    faces ??= new ResizeObserver(onFaces);
    faces.observe(sample);
}

function onFaces(entries: ResizeObserverEntry[]): void {
    let changed = false;
    for (const { target, contentRect } of entries) {
        for (const probe of probes.values()) {
            if (probe.sample !== target || same(probe.width, contentRect.width)) continue;
            // The first report only says how wide it is.
            changed ||= probe.width >= 0;
            probe.width = contentRect.width;
        }
    }
    if (!changed) return;
    // In the next frame, as for `loadingdone`: here it would change boxes that
    // observers on the page have already been told about.
    for (const fit of fits.values()) {
        fit.stale = true;
        forget(fit);
    }
    nextFrame();
}

function clear(node: HTMLElement): void {
    node.removeAttribute("data-fitted");
    for (const name of NAMES) node.style.removeProperty(`--zabi-fit-${name}`);
}

/** Fits every element in `batch`, all writes before all reads in each step. */
function fitAll(batch: Fit[]): void {
    try {
        measure(batch);
    } finally {
        for (const { node, words } of batch) {
            for (const name of MEASURING) node.removeAttribute(name);
            words.takeRecords();
        }
    }
}

function measure(batch: Fit[]): void {
    // 1. The full size, free to wrap: how much room there is.
    for (const { node } of batch) {
        node.setAttribute("data-fitting", "");
        clear(node);
    }
    const rootSize = px(getComputedStyle(document.documentElement).fontSize) || 16;
    const fonts: Parameters<typeof watchFont>[] = [];
    const passes = batch.flatMap((fit) => {
        const style = getComputedStyle(fit.node);
        const { width: room } = boxOf(style);
        // Not shown, or no box of its own: it is reported again when it has one.
        if (!(room > 0) || !style.writingMode.startsWith("horizontal")) return [];
        fit.stale = false;
        const size = px(style.fontSize);
        const line = style.lineHeight.endsWith("px") ? px(style.lineHeight) : 0;
        fonts.push([style, fit.node]);
        return {
            fit,
            room,
            // In rem, for the same reason as the size.
            keptLine: fit.keepLine && line > 0 ? `${line / rootSize}rem` : "",
            wraps: !/nowrap|^pre$/.test(style.whiteSpace),
            floor: FIT_FLOOR_REM * rootSize,
            // Whether `::before` is free, and an empty one takes no place of its own.
            canKeep: !/flex|grid/.test(style.display) && getComputedStyle(fit.node, "::before").content === "none",
            measured: [{ size, width: 0 }],
            leading: line > 0 ? String(line / size) : style.lineHeight,
            w: style.width,
            h: style.height,
            relative: style.position === "relative",
        };
    });

    // 2. On one line, at the full size and then down until it fits. The box
    // keeps its height: a page that got shorter for a moment would lose its
    // scroll position.
    let open = passes.filter(({ measured, floor }) => measured[0].size > floor);
    for (const { fit, leading, keptLine, w, h, relative } of open) {
        fit.node.toggleAttribute("data-fit-static", relative);
        set(fit.node, "leading", keptLine || leading);
        set(fit.node, "w", w);
        set(fit.node, "h", h);
    }
    for (let tries = 0; open.length > 0; tries += 1) {
        for (const { fit, measured, room, floor } of open) {
            fit.node.setAttribute("data-fit-line", "");
            if (tries === 0) continue;
            const size = tries < TRIES ? nextFitSize(measured, room - SLACK, floor) : floor;
            measured.push({ size, width: 0 });
            // In rem, so a new text size in the browser reaches a stepped-down text as well.
            set(fit.node, "size", `${size / rootSize}rem`);
            fit.node.setAttribute("data-fitted", "");
        }
        // Nothing to check at the smallest size: it wraps there if it has to.
        // A kept line height has to know whether it does.
        const atFloor = ({ measured, floor }: (typeof open)[number]) => measured[measured.length - 1].size <= floor;
        open = open.filter((pass) => !atFloor(pass) || (pass.keptLine && pass.wraps));
        // What sticks out, in whole pixels. Where nothing does, the exact
        // width: it is less than a pixel over the box, if at all.
        const over = open.map(({ fit: { node } }) => node.scrollWidth - node.clientWidth);
        open.forEach(({ fit }, i) => over[i] > 0 || fit.node.setAttribute("data-fit-line", "whole"));
        open = open.filter(({ fit, measured, room }, i) => {
            const width = over[i] > 0 ? room + over[i] : boxOf(getComputedStyle(fit.node)).width;
            measured[measured.length - 1].width = width;
            // Kept for the parent: the width at the full size.
            if (tries === 0) set(fit.node, "keep", `${width}px`);
            return width > room + SAME;
        });
        // They wrap: small lines as far apart as large ones do not read as
        // one text, so here the line height follows after all.
        for (const { fit, leading } of open.filter(atFloor)) set(fit.node, "leading", leading);
        open = open.filter((pass) => !atFloor(pass));
    }

    // 3. Let go, and note the box this gave. The read also settles the size
    // before the transitions are back.
    for (const { fit, canKeep } of passes) {
        fit.node.removeAttribute("data-fit-line");
        if (!fit.node.hasAttribute("data-fitted")) clear(fit.node);
        else if (canKeep) fit.node.setAttribute("data-fitted", "keep");
    }
    for (const { fit } of passes) Object.assign(fit, boxOf(getComputedStyle(fit.node)));
    for (const font of fonts) watchFont(...font);
}

/**
 * Whether this report is one of a loop: something in the text that never
 * rests, or a parent that answers each size with another width. A narrower
 * box gets a few more tries, so it is the smaller size that is left.
 */
function circling(fit: Fit, width: number): boolean {
    const now = performance.now();
    if (now - fit.seenAt > PAUSE) forget(fit);
    fit.seenAt = now;
    const key = Math.round(width * 10);
    const times = (fit.seen.get(key) ?? 0) + 1;
    fit.seen.set(key, times);
    const stop = times > (width < fit.width - SAME ? 2 * REPEATS : REPEATS);
    if (stop && !fit.settled) {
        clearTimeout(fit.settling);
        fit.settling = setTimeout(() => {
            fit.settled = true;
            fit.seenAt = performance.now();
            fit.stale = true;
            nextFrame();
        }, PAUSE);
    }
    return stop;
}

function forget(fit: Fit): void {
    clearTimeout(fit.settling);
    fit.seen.clear();
    fit.settled = false;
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
        if (!fit.stale && circling(fit, contentRect.width)) continue;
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
        forget(fit);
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

/** A custom property in a style attribute. */
const CUSTOM_PROPERTY = /(^|;)\s*--[^:;]+:[^;]*/g;
const withoutCustom = (style: string | null) => (style ?? "").replace(CUSTOM_PROPERTY, "").replace(/[\s;]+/g, " ").trim();

/**
 * Whether a change can have given the text another width. A custom property
 * set on something inside it does not count: an animation sets one in every
 * frame, and each would be measured.
 */
function resizes({ type, target, attributeName, oldValue }: MutationRecord, node: HTMLElement): boolean {
    if (type !== "attributes" || attributeName !== "style" || target === node) return true;
    return withoutCustom(oldValue) !== withoutCustom((target as Element).getAttribute("style"));
}

/** The attachment. Nothing happens on the server or without `ResizeObserver`: the text keeps its full size. */
export const fitText = (node: HTMLElement) => attach(node, false);
const fitTextKeepLine = (node: HTMLElement) => attach(node, true);

/** The attachment for a `fit` prop: the same function for the same choice, so a new object with it in changes nothing. */
export function fitAttachment(fit: boolean | FitOptions) {
    if (!fit) return undefined;
    return typeof fit === "object" && fit.keepLineHeight ? fitTextKeepLine : fitText;
}

function attach(node: HTMLElement, keepLine: boolean): (() => void) | void {
    if (typeof ResizeObserver === "undefined") return;
    if (!boxes) {
        boxes = new ResizeObserver(onBoxes);
        viewportWidth = window.innerWidth;
        window.addEventListener("resize", onViewport);
        document.fonts?.addEventListener?.("loadingdone", refitAll);
    }
    const fit: Fit = {
        node,
        keepLine,
        words: new MutationObserver((records) => {
            if (records.some((record) => resizes(record, node))) refit([fit]);
        }),
        stale: true,
        width: 0,
        height: 0,
        seen: new Map(),
        seenAt: 0,
        settling: undefined,
        settled: false,
    };
    fits.set(node, fit);
    fit.words.observe(node, {
        attributes: true,
        attributeOldValue: true,
        attributeFilter: ["class", "style"],
        characterData: true,
        childList: true,
        subtree: true,
    });
    // Before the first paint, for all that were mounted together.
    refit([fit]);
    return () => {
        fit.words.disconnect();
        clearTimeout(fit.settling);
        boxes?.unobserve(node);
        fits.delete(node);
        clear(node);
        if (fits.size > 0) return;
        cancelAnimationFrame(frame);
        frame = 0;
        boxes?.disconnect();
        boxes = undefined;
        faces?.disconnect();
        faces = undefined;
        probeRoot?.host.remove();
        probeRoot = undefined;
        probes.clear();
        window.removeEventListener("resize", onViewport);
        document.fonts?.removeEventListener?.("loadingdone", refitAll);
    };
}
