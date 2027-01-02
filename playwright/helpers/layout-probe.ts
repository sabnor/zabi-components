import type { Page } from "@playwright/test";

/**
 * The layout probe: what is wrong with how a component lays itself out in
 * the width it has, beyond "it does not overflow". Run in the page over one
 * root element (a `[data-stress]` section of /chaos-lab/layout-stress).
 *
 * - `stranded`: an item starts a new line although the line before it had
 *   room for it. In a single flex row the browser never does that, so this
 *   catches a wrapping container nested in a wrapping row: once its own
 *   items wrap it takes the whole width, and the sibling after it gets a
 *   line of its own however much room its last line has (the MultiSelect
 *   chips and text field). Also catches grid-free rows where a `basis-full`
 *   or a wide `min-width` forces a lonely line.
 * - `lonely-empty`: a line that holds only an empty, growing item (a text
 *   field with nothing typed) when the line before had room for it. When
 *   the line before had no room it is reported as `unavoidable` and is
 *   not a failure.
 * - `overflow`: an element whose content is wider than it is and that does
 *   not scroll (clipped or spilling), or a visible element that reaches
 *   outside the root.
 * - `clipped-text`: text cut with an ellipsis, a line clamp or hidden
 *   overflow, where no `title` (on it or an ancestor in the root) gives the
 *   full text to a sighted reader.
 * - `squeezed`: a box under half the container width, too narrow for the
 *   longest word of its own text, so the word breaks inside or spills
 *   (Stepper labels at 600px, a bulk bar's message beside its actions).
 *
 * Every element a finding names gets `data-layout-flag`, so a screenshot
 * can outline it.
 */
export interface LayoutFinding {
    kind: "stranded" | "lonely-empty" | "unavoidable" | "overflow" | "clipped-text" | "squeezed";
    path: string;
    detail: string;
}

export function probeLayout(root: Element): LayoutFinding[] {
    const findings: LayoutFinding[] = [];
    const TOL = 1;

    function path(el: Element): string {
        const parts: string[] = [];
        let node: Element | null = el;
        while (node && node !== root && parts.length < 5) {
            let part = node.tagName.toLowerCase();
            const data = [...node.attributes].find((a) => a.name.startsWith("data-") && a.name !== "data-layout-flag");
            if (data) part += `[${data.name}]`;
            else if (typeof node.className === "string" && node.className.trim()) {
                part += "." + node.className.trim().split(/\s+/).slice(0, 3).join(".");
            }
            parts.unshift(part);
            node = node.parentElement;
        }
        return parts.join(" > ");
    }

    function flag(el: Element, kind: LayoutFinding["kind"], detail: string) {
        el.setAttribute("data-layout-flag", kind);
        findings.push({ kind, path: path(el), detail });
    }

    function visible(el: Element): boolean {
        const style = getComputedStyle(el);
        if (style.display === "none" || style.visibility === "hidden") return false;
        const rect = el.getBoundingClientRect();
        if (rect.width <= 1 || rect.height <= 1) return false;
        // Visually hidden text (sr-only) is read, not seen.
        if (style.position === "absolute" && style.clipPath !== "none" && rect.width <= 2) return false;
        if (style.clip && style.clip !== "auto") return false;
        return true;
    }

    /** In-flow layout children, looking through `display: contents`. */
    function items(container: Element): HTMLElement[] {
        const out: HTMLElement[] = [];
        for (const child of container.children) {
            const style = getComputedStyle(child);
            if (style.display === "contents") {
                out.push(...items(child));
                continue;
            }
            if (style.display === "none" || style.position === "absolute" || style.position === "fixed") continue;
            if (!visible(child)) continue;
            out.push(child as HTMLElement);
        }
        return out;
    }

    function px(value: string): number {
        const n = parseFloat(value);
        return Number.isFinite(n) ? n : 0;
    }

    function marginInline(el: Element): number {
        const style = getComputedStyle(el);
        return px(style.marginLeft) + px(style.marginRight);
    }

    /** Measures the element with some styles forced, then puts its own `style` back. */
    function measure(el: HTMLElement, forced: Record<string, string>): number {
        const saved = el.getAttribute("style");
        for (const [name, value] of Object.entries(forced)) el.style.setProperty(name, value, "important");
        const width = el.getBoundingClientRect().width;
        if (saved === null) el.removeAttribute("style");
        else el.setAttribute("style", saved);
        return width;
    }

    /**
     * The width the item asks for on a line: its hypothetical main size, as
     * the flex algorithm uses it to break lines. A zero basis (`flex-1`) asks
     * for its min-width; an auto basis for its content, unless the item was
     * not shrunk, when the width it has is the answer.
     */
    function needed(el: HTMLElement, lineWidth: number): number {
        const style = getComputedStyle(el);
        const basis = style.flexBasis;
        const current = el.getBoundingClientRect().width;
        let width: number;
        if (basis.endsWith("px") && px(basis) > 0) width = Math.max(px(basis), px(style.minWidth));
        else if (basis !== "auto" && basis !== "content" && px(basis) === 0) {
            const min = px(style.minWidth);
            width = min > 0 ? min : measure(el, { flex: "none", width: "min-content" });
        } else if (px(style.flexGrow) === 0 && current < lineWidth - TOL) width = current;
        else width = measure(el, { flex: "none", width: "max-content", "max-width": "none" });
        return width + marginInline(el);
    }

    function lines(list: HTMLElement[]): HTMLElement[][] {
        const out: HTMLElement[][] = [];
        let bottom = -Infinity;
        for (const item of list) {
            const rect = item.getBoundingClientRect();
            if (out.length === 0 || rect.top >= bottom - 2) {
                out.push([item]);
                bottom = rect.bottom;
            } else {
                out[out.length - 1].push(item);
                bottom = Math.max(bottom, rect.bottom);
            }
        }
        return out;
    }

    function isWrapRow(el: Element): boolean {
        const style = getComputedStyle(el);
        return (
            (style.display === "flex" || style.display === "inline-flex") &&
            style.flexWrap === "wrap" &&
            style.flexDirection === "row"
        );
    }

    /** Inline-end edge of the content box, in the writing direction of the container. */
    function contentEdges(el: Element): { start: number; end: number; rtl: boolean } {
        const style = getComputedStyle(el);
        const rect = el.getBoundingClientRect();
        const rtl = style.direction === "rtl";
        const left = rect.left + px(style.borderLeftWidth) + px(style.paddingLeft);
        const right = rect.right - px(style.borderRightWidth) - px(style.paddingRight);
        return rtl ? { start: right, end: left, rtl } : { start: left, end: right, rtl };
    }

    /** Room left at the end of the last line inside a wrapping item, counted to the end of `outer`. */
    function trailingRoom(item: HTMLElement, outerEnd: number, rtl: boolean): number {
        if (!isWrapRow(item)) return 0;
        const inner = lines(items(item));
        if (inner.length < 2) return 0;
        const last = inner[inner.length - 1];
        const lastRect = last[last.length - 1].getBoundingClientRect();
        return rtl ? lastRect.left - outerEnd : outerEnd - lastRect.right;
    }

    function empty(el: HTMLElement): boolean {
        if (el instanceof HTMLInputElement || el instanceof HTMLTextAreaElement) return el.value.trim() === "";
        if (el.querySelector("input, textarea, select, img, svg, button, a")) return false;
        return (el.textContent ?? "").trim().length === 0;
    }

    const all = [root, ...root.querySelectorAll("*")];

    for (const container of all) {
        if (!isWrapRow(container) || !visible(container)) continue;
        const style = getComputedStyle(container);
        const gap = px(style.columnGap);
        const { end, rtl } = contentEdges(container);
        const rect = container.getBoundingClientRect();
        const contentWidth = Math.abs(end - contentEdges(container).start);
        const rows = lines(items(container));
        for (let i = 1; i < rows.length; i++) {
            const prev = rows[i - 1];
            const first = rows[i][0];
            const need = needed(first, contentWidth);
            // Room on the line before: the container width less what its items need at their smallest.
            const used = prev.reduce((sum, item) => {
                const grows = px(getComputedStyle(item).flexGrow) > 0;
                return sum + (grows ? needed(item, contentWidth) : item.getBoundingClientRect().width + marginInline(item));
            }, 0);
            const room = contentWidth - used - gap * prev.length;
            // Room the eye sees: the end of the last line inside the last item, when that item wraps itself.
            const last = prev[prev.length - 1];
            const inner = trailingRoom(last, end, rtl) - gap;
            const best = Math.max(room, inner);
            const alone = rows[i].length === 1;
            const lonelyEmpty = alone && px(getComputedStyle(first).flexGrow) > 0 && empty(first);
            if (need <= best - TOL) {
                const why =
                    inner >= room
                        ? `the wrapping item before it (${path(last)}) ends its last line with ${Math.round(inner)}px free`
                        : `the line before has ${Math.round(room)}px free`;
                flag(
                    first,
                    lonelyEmpty ? "lonely-empty" : "stranded",
                    `starts line ${i + 1} of ${rows.length} in a ${Math.round(rect.width)}px row needing ${Math.round(need)}px; ${why}`,
                );
            } else if (lonelyEmpty) {
                flag(
                    first,
                    "unavoidable",
                    `empty growing item alone on line ${i + 1}; it needs ${Math.round(need)}px and the line before has ${Math.round(best)}px`,
                );
            }
        }
    }

    const rootRect = root.getBoundingClientRect();
    const overflowing: Element[] = [];
    for (const el of all) {
        if (!visible(el)) continue;
        const style = getComputedStyle(el);
        const rect = el.getBoundingClientRect();
        const ellipsis = style.textOverflow === "ellipsis";
        const clamp = style.webkitLineClamp !== "none" && style.webkitLineClamp !== "" && style.webkitLineClamp !== undefined;
        const hides = ["hidden", "clip"].includes(style.overflowX);
        const scrolls = ["auto", "scroll"].includes(style.overflowX);
        const wide = el.scrollWidth > el.clientWidth + TOL;
        const tall = el.scrollHeight > el.clientHeight + TOL;
        const text = (el.textContent ?? "").trim();
        if ((ellipsis || hides) && wide && text && !el.querySelector("input, textarea, select")) {
            const titled = el.closest("[title]");
            const titleText = titled && root.contains(titled) ? titled.getAttribute("title") ?? "" : "";
            if (!titleText.includes(text.slice(0, 20))) {
                flag(el, "clipped-text", `"${text.slice(0, 60)}" cut to ${Math.round(rect.width)}px of ${el.scrollWidth}px, no title`);
            }
            continue;
        }
        if (clamp && tall && text) {
            const titled = el.closest("[title]");
            if (!titled || !root.contains(titled)) {
                flag(el, "clipped-text", `"${text.slice(0, 60)}" clamped to ${style.webkitLineClamp} lines, no title`);
            }
            continue;
        }
        if (el instanceof SVGElement || el instanceof HTMLInputElement) continue;
        // Content spilling out of a box that does not scroll. A few px past a
        // visible edge is optical alignment (a negative margin on an icon
        // button), not lost content; past a hidden edge, any amount is cut.
        // An inline box has no client width: Firefox gives it a scroll width all the same, Chromium 0.
        const spill = style.display === "inline" ? 0 : el.scrollWidth - el.clientWidth;
        if (!scrolls && (hides ? spill > TOL : spill > 4)) {
            overflowing.push(el);
            continue;
        }
        if (rect.right > rootRect.right + TOL || rect.left < rootRect.left - TOL) {
            // Reaches outside the root, unless an ancestor inside the root scrolls or clips it.
            let scroller: Element | null = el.parentElement;
            let held = false;
            while (scroller && scroller !== root) {
                if (["auto", "scroll", "hidden", "clip"].includes(getComputedStyle(scroller).overflowX)) held = true;
                scroller = scroller.parentElement;
            }
            if (!held) overflowing.push(el);
        }
    }
    // Report the innermost elements: an ancestor that overflows only because a child does adds nothing.
    for (const el of overflowing) {
        if (overflowing.some((other) => other !== el && el.contains(other))) continue;
        const rect = el.getBoundingClientRect();
        const spill = el.scrollWidth - el.clientWidth;
        const scrolls = ["auto", "scroll"].includes(getComputedStyle(el).overflowX);
        flag(
            el,
            "overflow",
            !scrolls && spill > TOL
                ? `content ${el.scrollWidth}px in a ${el.clientWidth}px box`
                : `reaches ${Math.round(rect.left - rootRect.left)}..${Math.round(rect.right - rootRect.left)}px of a ${Math.round(rootRect.width)}px container`,
        );
    }

    // Text squeezed by its siblings until a word no longer fits on a line:
    // it breaks inside the word ("Uppg / ifter") or spills. Only where the
    // box is under half the container: a word wider than a phone is the
    // word's fault, and `overflow` already reports a spill.
    const canvas = document.createElement("canvas").getContext("2d")!;
    for (const el of all) {
        if (el.hasAttribute("data-layout-flag") || !visible(el) || el instanceof SVGElement) continue;
        const own = [...el.childNodes]
            .filter((node) => node.nodeType === Node.TEXT_NODE)
            .map((node) => node.textContent ?? "")
            .join(" ")
            .trim();
        if (!own) continue;
        const style = getComputedStyle(el);
        // An inline box has no width of its own to squeeze; its block does.
        if (style.display === "inline" || style.whiteSpace === "nowrap" || style.whiteSpace === "pre") continue;
        canvas.font = `${style.fontStyle} ${style.fontWeight} ${style.fontSize} ${style.fontFamily}`;
        const words = own.split(/\s+/);
        const longest = words.reduce((best, word) => (canvas.measureText(word).width > canvas.measureText(best).width ? word : best), "");
        const wordWidth = canvas.measureText(longest).width;
        const box = el.clientWidth - px(style.paddingLeft) - px(style.paddingRight);
        if (wordWidth > box + TOL && box < rootRect.width / 2) {
            flag(el, "squeezed", `"${longest}" is ${Math.round(wordWidth)}px wide in a ${Math.round(box)}px box: it breaks inside the word or spills`);
        }
    }
    return findings;
}

/** Findings that fail a test: `unavoidable` is information. */
export function failures(findings: LayoutFinding[]): LayoutFinding[] {
    return findings.filter((finding) => finding.kind !== "unavoidable");
}

/** Runs the probe over one `[data-stress]` fixture. */
export async function probeFixture(page: Page, id: string): Promise<LayoutFinding[]> {
    const section = page.locator(`[data-stress="${id}"]`);
    await section.evaluate((el) => el.querySelectorAll("[data-layout-flag]").forEach((node) => node.removeAttribute("data-layout-flag")));
    return section.evaluate(probeLayout);
}

export const STRESS_WIDTHS = [280, 320, 390, 430, 600, 768, 1280] as const;
