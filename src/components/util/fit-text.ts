import { isDevBuild } from "./app-shell.js";
import { watchLateFonts } from "./late-fonts.js";

/**
 * `fit` on Heading and Text: steps the text down until it fits on one line of
 * the room it has, or on `lines` of them, and wraps it at the smallest size
 * when even that is too wide. `fitAttachment(fit)` is the attachment,
 * `fitClasses(fit)` the classes that go on the same element
 * (`fitInlineClasses` too when it is a `span`).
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

/** The smallest size without a `min`, in rem: `xs`, the smallest step of the type scale. */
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

/**
 * With `lines`, only while they are counted (`data-fit-lines`): a box that
 * keeps its size, as on one line, with the text free to wrap in it. A word
 * wider than the box sticks out instead of being broken. The line height is
 * far more than the box is tall then, and everything inside takes it over, so
 * the height of the content says how many lines there are, whatever stands on
 * them.
 */
const fitLinesClasses = [
    "data-fit-lines:overflow-hidden! data-fit-lines:w-(--zabi-fit-w)! data-fit-lines:h-(--zabi-fit-h)! data-fit-lines:flex-none!",
    "data-fit-lines:items-start! data-fit-lines:content-start! data-fit-lines:[overflow-wrap:normal]!",
    "data-fit-lines:**:leading-[inherit]!",
].join(" ");

/** The classes for a `fit` prop. */
export function fitClasses(fit: boolean | FitOptions): string {
    if (!fit) return "";
    return typeof fit === "object" && lineCount(fit.lines) > 1 ? `${fitTextClasses} ${fitLinesClasses}` : fitTextClasses;
}

/** An inline box has no width of its own to fit in. */
export const fitInlineClasses = "inline-block";

/** Room left at the end of a stepped-down line, against rounding (px). */
const SLACK = 1;
/** Widths closer than this are the same width (px): layout works in 1/64. */
const SAME = 0.02;
/** Tries before the smallest size is used: one is the rule, more only when part of the content does not scale. */
const TRIES = 4;
/** How close to the largest size that fits a search among several lines ends, as a share of it. */
const CLOSE = 0.005;
/** Tries before such a search takes the best size it has: about nine is the rule. */
const LINE_TRIES = 20;
/** A line height while lines are counted, in sizes of the text: more than twice what an icon on the line is tall. */
const TALL = 10;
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

/** Down to a hundredth of a pixel, so the rounding never adds width. */
const rounded = (size: number) => Math.floor(size * 100) / 100;

/**
 * Looks for the largest size at which the text takes at most `lines` lines and
 * no word sticks out, from its `width` on one line at its own `size`. Measure
 * `next` and `report` it until `next` is 0; then `size` is the answer, and
 * `whole` says whether the text fits there. It is not whole only at `floor`.
 *
 * Which words end a line changes with the size, so no sum gives the answer: it
 * halves the range between the size that fits on one line, and the size at
 * which the lines would be filled to the end.
 */
export function lineSearch({ size, width, room, lines, floor }: { size: number; width: number; room: number; lines: number; floor: number }) {
    // The space at the end of a line takes no room: a third of the size is more than most have.
    const text = width - ((lines - 1) * size) / 3;
    let low = Math.max(floor, rounded((size * room) / width));
    let high = text > lines * room ? Math.max(low, rounded((size * lines * room) / text)) : size;
    let tries = 0;
    const search = {
        next: high,
        size: floor,
        whole: false,
        /** Whether the text took few enough lines at `next`, and how far (px) its widest word stuck out. */
        report(few: boolean, over: number): void {
            const fits = few && over <= 0;
            const tried = search.next;
            tries += 1;
            if (fits) {
                Object.assign(search, { size: tried, whole: true });
                low = tried;
                // The top of the range fits, so there is nothing above to try.
                if (tried >= high) low = high;
            } else {
                high = tried;
                // The word itself says how small it has to be: at most this.
                const word = over > 0 ? rounded((tried * room) / (room + over + 0.5)) : 0;
                if (word > low) {
                    high = word;
                    search.next = tries < LINE_TRIES ? word : 0;
                    return;
                }
                if (tried <= low) low = floor;
            }
            if (tries >= LINE_TRIES || (!fits && tried <= floor)) search.next = 0;
            else if (high - low > high * CLOSE) search.next = rounded((low + high) / 2);
            else search.next = search.whole ? 0 : low;
        },
    };
    return search;
}

/** What `fit` takes besides `true`. An empty object is the same as `true`. */
export interface FitOptions {
    min?: string;
    lines?: number;
    keepLineHeight?: boolean;
}

/** What was already warned about, so each is reported once per page load. */
const reported = new Set<string>();

function warnOnce(name: "min" | "lines", takes: string, given: unknown, instead: string): void {
    const text = `[zabi-components] Heading and Text: \`fit.${name}\` takes ${takes}, and was given "${given}": ${instead}.`;
    if (!isDevBuild() || reported.has(text)) return;
    reported.add(text);
    console.warn(text);
}

/** `lines` as a whole number from 1, which is also what stands in for anything else. */
function lineCount(lines: number | undefined): number {
    if (lines === undefined) return 1;
    if (Number.isInteger(lines) && lines > 0) return lines;
    warnOnce("lines", "a whole number from 1", lines, "the text is fitted on one line");
    return 1;
}

/**
 * Whether the browser can read a `min`, from its value with every `var()`
 * filled in. `outline-offset` takes a length and no number, percentage or
 * keyword of its own; `font-size` takes no negative one.
 */
function isLength(value: string): boolean {
    if (typeof CSS === "undefined" || typeof CSS.supports !== "function") return value !== "";
    return CSS.supports("outline-offset", value) && CSS.supports("font-size", value);
}

interface Fit {
    node: HTMLElement;
    /** The line height stays what it is at the full size, for as long as the text is on one line. */
    keepLine: boolean;
    /** The app's smallest size, a CSS length, or empty. */
    min: string;
    /** The most lines the text may take before it gets smaller. */
    lines: number;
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

const MEASURING = ["data-fitting", "data-fit-line", "data-fit-lines", "data-fit-static"];
const NAMES = ["size", "leading", "keep", "w", "h"] as const;
const fits = new Map<Element, Fit>();
let boxes: ResizeObserver | undefined;
let stopFonts: (() => void) | undefined;
let viewportWidth = 0;
let frame = 0;

const px = (value: string) => Number.parseFloat(value) || 0;

/** The content box in layout pixels, which no transform touches. */
function boxOf(style: CSSStyleDeclaration) {
    const across = px(style.paddingLeft) + px(style.paddingRight) + px(style.borderLeftWidth) + px(style.borderRightWidth);
    const down = px(style.paddingTop) + px(style.paddingBottom) + px(style.borderTopWidth) + px(style.borderBottomWidth);
    const inner = style.boxSizing === "border-box" ? 1 : 0;
    return { width: px(style.width) - inner * across, height: px(style.height) - inner * down };
}

const set = (node: HTMLElement, name: (typeof NAMES)[number], value: string) => node.style.setProperty(`--zabi-fit-${name}`, value);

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
    const passes = batch.flatMap((fit) => {
        const style = getComputedStyle(fit.node);
        const { width: room } = boxOf(style);
        // Not shown, or no box of its own: it is reported again when it has one.
        if (!(room > 0) || !style.writingMode.startsWith("horizontal")) return [];
        fit.stale = false;
        const size = px(style.fontSize);
        const line = style.lineHeight.endsWith("px") ? px(style.lineHeight) : 0;
        return {
            fit,
            room,
            // In rem, for the same reason as the size.
            keptLine: fit.keepLine && line > 0 ? `${line / rootSize}rem` : "",
            wraps: !/nowrap|^pre$/.test(style.whiteSpace),
            // Text that cannot wrap has one line, whatever is asked for.
            lines: /nowrap|^pre$/.test(style.whiteSpace) ? 1 : fit.lines,
            floor: FIT_FLOOR_REM * rootSize,
            // Whether `::before` is free, and an empty one takes no place of its own.
            canKeep: !/flex|grid/.test(style.display) && getComputedStyle(fit.node, "::before").content === "none",
            measured: [{ size, width: 0 }],
            leading: style.lineHeight.endsWith("px") ? String(line / size) : style.lineHeight,
            w: style.width,
            h: style.height,
            relative: style.position === "relative",
        };
    });

    readFloors(passes.filter(({ fit }) => fit.min));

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
        if (tries === 0 && open.some(({ lines }) => lines > 1)) {
            fitLines(open.filter(({ lines }) => lines > 1), rootSize);
            open = open.filter(({ lines }) => lines === 1);
        }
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
}

/**
 * The smallest size of each that has one of its own, in pixels: whatever the
 * length is in, the browser works it out as the element's text size.
 */
function readFloors(passes: { fit: Fit; floor: number }[]): void {
    for (const { fit } of passes) {
        set(fit.node, "size", fit.min);
        fit.node.setAttribute("data-fitted", "");
    }
    for (const pass of passes) {
        const { node, min } = pass.fit;
        const style = getComputedStyle(node);
        const floor = isLength(style.getPropertyValue("--zabi-fit-size").trim()) ? px(style.fontSize) : 0;
        // At no size at all there is no text.
        if (floor > 0) pass.floor = floor;
        else warnOnce("min", 'a CSS length above 0 such as "1rem"', min, `${FIT_FLOOR_REM}rem is used`);
    }
    for (const { fit } of passes) clear(fit.node);
}

interface LinesPass {
    fit: Fit;
    room: number;
    floor: number;
    lines: number;
    measured: { size: number; width: number }[];
    leading: string;
    keptLine: string;
    w: string;
    h: string;
}

/** Fits every text that may take more than one line and is too wide for one: one layout for all in each step. */
function fitLines(passes: LinesPass[], rootSize: number): void {
    const searches = passes.map((pass) => {
        const { node } = pass.fit;
        const [{ size, width }] = pass.measured;
        // Never less than the box is tall: content that is lower than its box cannot be measured.
        const tall = Math.ceil(Math.max(TALL * size, 2 * px(pass.h)));
        node.removeAttribute("data-fit-line");
        node.setAttribute("data-fit-lines", "");
        node.setAttribute("data-fitted", "");
        // Narrower than the room by the slack, which also covers the whole pixels words are measured in.
        set(node, "w", `calc(${pass.w} - ${SLACK}px)`);
        set(node, "leading", `${tall}px`);
        return { pass, node, tall, search: lineSearch({ size, width, room: pass.room - SLACK, lines: pass.lines, floor: pass.floor }) };
    });
    for (let open = searches; open.length > 0; open = open.filter(({ search }) => search.next > 0)) {
        for (const { node, search } of open) set(node, "size", `${search.next / rootSize}rem`);
        const now = open.map(({ node, tall }) => ({ lines: Math.round(node.scrollHeight / tall), over: node.scrollWidth - node.clientWidth }));
        open.forEach(({ pass, search }, i) => search.report(now[i].lines <= pass.lines, now[i].over));
    }
    for (const { pass, node, search } of searches) {
        node.removeAttribute("data-fit-lines");
        set(node, "size", `${search.size / rootSize}rem`);
        // As on one line: lines of small text as far apart as large ones only where the app's number of lines holds.
        set(node, "leading", (search.whole && pass.keptLine) || pass.leading);
        // The full size it is.
        if (search.size >= pass.measured[0].size) node.removeAttribute("data-fitted");
    }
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
export const fitText = (node: HTMLElement) => attach(node, false, "", 1);
const fitTextKeepLine = (node: HTMLElement) => attach(node, true, "", 1);

/** The attachments for the choices with a `min` or `lines`, and how many texts use each. */
const attachments = new Map<string, { attachment: typeof fitText; users: number }>();
/** From this many on, the ones no text uses are dropped: an app that computes its `min` would fill the map without end. */
const MOST_UNUSED = 100;

/** The attachment for a `fit` prop: the same function for the same choice, so a new object with it in changes nothing. */
export function fitAttachment(fit: boolean | FitOptions) {
    if (!fit) return undefined;
    if (typeof fit !== "object") return fitText;
    const keepLine = Boolean(fit.keepLineHeight);
    const lines = lineCount(fit.lines);
    const min = fit.min === undefined ? "" : String(fit.min).trim();
    if (!min && lines === 1) return keepLine ? fitTextKeepLine : fitText;
    const key = `${keepLine} ${lines} ${min}`;
    const known = attachments.get(key);
    if (known) return known.attachment;
    if (attachments.size >= MOST_UNUSED) {
        for (const [other, { users }] of attachments) if (users === 0) attachments.delete(other);
    }
    const entry = {
        users: 0,
        attachment: (node: HTMLElement) => {
            const stop = attach(node, keepLine, min, lines);
            if (!stop) return;
            entry.users += 1;
            // It may have been dropped between the render and now.
            if (!attachments.has(key)) attachments.set(key, entry);
            return () => {
                entry.users -= 1;
                stop();
            };
        },
    };
    attachments.set(key, entry);
    return entry.attachment;
}

function attach(node: HTMLElement, keepLine: boolean, min: string, lines: number): (() => void) | void {
    if (typeof ResizeObserver === "undefined") return;
    if (!boxes) {
        boxes = new ResizeObserver(onBoxes);
        viewportWidth = window.innerWidth;
        window.addEventListener("resize", onViewport);
        stopFonts = watchLateFonts(refitAll);
    }
    const fit: Fit = {
        node,
        keepLine,
        min,
        lines,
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
        window.removeEventListener("resize", onViewport);
        stopFonts?.();
        stopFonts = undefined;
    };
}
