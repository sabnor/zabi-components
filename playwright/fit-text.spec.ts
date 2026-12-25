import { expect, test, type Page } from "@playwright/test";

import { gotoHydrated } from "./helpers/hydration";

/**
 * `fit` on Heading and Text, on src/routes/chaos-lab/fit-text: the text steps
 * down until it is on one line, follows what it depends on, and wraps at the
 * smallest size instead of being cut or sticking out.
 */
const LAB = "/chaos-lab/fit-text";
const FLOOR = 12;

/** What the text looks like now: its size, its lines, and whether it is inside its box. */
async function look(page: Page, id: string) {
    return page.getByTestId(id).evaluate((node) => {
        const range = document.createRange();
        range.selectNodeContents(node);
        const tops = new Set([...range.getClientRects()].filter((r) => r.width > 0).map((r) => Math.round(r.bottom)));
        const text = range.getBoundingClientRect();
        const box = (node.closest("[data-box]") as HTMLElement).getBoundingClientRect();
        return {
            size: Number.parseFloat(getComputedStyle(node).fontSize),
            lines: tops.size,
            inside: text.left >= box.left - 0.1 && text.right <= box.right + 0.1,
            fill: text.width / node.getBoundingClientRect().width,
            fitted: node.hasAttribute("data-fitted"),
        };
    });
}

async function setBox(page: Page, name: string, width: number) {
    await page.locator(`[data-box="${name}"]`).evaluate((node: HTMLElement, w) => (node.style.inlineSize = `${w}px`), width);
    await frames(page);
}

/** Three frames: enough for a change to be measured and its echo reported. */
const frames = (page: Page) =>
    page.evaluate(async () => {
        for (let i = 0; i < 3; i += 1) await new Promise((done) => requestAnimationFrame(done));
    });

/** Collects errors, the "ResizeObserver loop" one among them. */
function errorsOf(page: Page): string[] {
    const errors: string[] = [];
    page.on("pageerror", (error) => errors.push(error.message));
    page.on("console", (message) => {
        if (message.type() === "error" || /hydrat/i.test(message.text())) errors.push(message.text());
    });
    return errors;
}

let errors: string[];
test.beforeEach(async ({ page }) => {
    errors = errorsOf(page);
    await page.addInitScript(() => {
        window.addEventListener("error", (event) => console.error(event.message));
    });
    await gotoHydrated(page, LAB);
    await page.evaluate(() => document.fonts.ready);
    await frames(page);
});
/**
 * The browser's notice that a box changed after the observers of its parents
 * had run. The site's layout watches the page's height, so narrowing one box
 * by script gives one: the text is fitted in that same frame, or it would be
 * painted wrapped. Everything else is to be silent, see "no notice" below.
 */
const LOOP = /ResizeObserver loop/;
test.afterEach(() => {
    expect(errors.filter((message) => !LOOP.test(message))).toEqual([]);
});

test("no notice of a resize loop on load, with new text or when the window changes", async ({ page }) => {
    await page.getByRole("button", { name: "Short text" }).click();
    await frames(page);
    await page.getByRole("button", { name: "Long text" }).click();
    await page.getByRole("button", { name: "Many" }).click();
    await frames(page);
    for (const width of [900, 600, 390, 700]) {
        await page.setViewportSize({ width, height: 720 });
        await frames(page);
    }
    expect(errors).toEqual([]);
});

test("steps down to one line that fills the room, in every kind of parent", async ({ page }) => {
    expect((await look(page, "plain")).lines).toBeGreaterThan(1);
    for (const id of ["block", "child", "flex", "flex-nested", "grid", "two-a", "two-b", "span", "rtl", "scaled", "transition", "mixed"]) {
        const now = await look(page, id);
        // The icon in `mixed` has a rect of its own beside the text.
        if (id !== "mixed") expect(now.lines, id).toBe(1);
        expect(now.inside, id).toBe(true);
        expect(now.fitted, id).toBe(true);
        expect(now.size, id).toBeGreaterThan(FLOOR);
        expect(now.fill, id).toBeGreaterThan(0.97);
    }
    expect((await look(page, "rotated")).size).toBe((await look(page, "block")).size);
    // One line of the mixed one: no taller than its icon needs.
    expect(await page.getByTestId("mixed").evaluate((node) => node.clientHeight)).toBeLessThan(60);
    // What is beside it keeps its place inside the box.
    for (const id of ["flex-other", "flex-nested-other"]) expect((await look(page, id)).inside, id).toBe(true);
});

test("follows the width both ways and never passes its own size", async ({ page }) => {
    for (const box of ["block", "flex", "flex-nested", "grid"]) {
        const sizes: number[] = [];
        for (const width of [260, 320, 380, 1000, 380, 320, 260]) {
            await setBox(page, box, width);
            const now = await look(page, box);
            expect(now.lines, `${box} ${width}`).toBe(1);
            expect(now.inside, `${box} ${width}`).toBe(true);
            sizes.push(now.size);
        }
        expect(sizes[3]).toBe(36);
        expect(sizes.slice(0, 3)).toEqual([...sizes.slice(0, 3)].sort((a, b) => a - b));
        // The same width gives the same size, whichever way it was reached.
        expect(sizes.slice(4)).toEqual([sizes[2], sizes[1], sizes[0]]);
    }
});

test("holds still at the width where it just fits", async ({ page }) => {
    const full = await page.getByTestId("block").evaluate((node) => {
        const box = node.parentElement!;
        box.style.inlineSize = "2000px";
        const range = document.createRange();
        range.selectNodeContents(node);
        return new Promise<number>((done) =>
            requestAnimationFrame(() => requestAnimationFrame(() => done(range.getBoundingClientRect().width))),
        );
    });
    for (const off of [-1, -0.5, -0.1, 0, 0.1, 0.5, 1]) {
        await setBox(page, "block", full + off);
        const seen = await page.getByTestId("block").evaluate(async (node) => {
            const sizes = new Set<string>();
            for (let i = 0; i < 12; i += 1) {
                await new Promise((done) => requestAnimationFrame(done));
                sizes.add(`${getComputedStyle(node).fontSize} ${node.clientHeight}`);
            }
            return [...sizes];
        });
        expect(seen, String(off)).toHaveLength(1);
        expect((await look(page, "block")).lines, String(off)).toBe(1);
    }
    // At most one notice for each width set, so nothing kept going.
    expect(errors.length).toBeLessThanOrEqual(8);
});

test("is never painted at a size that wraps while the box is dragged", async ({ page }) => {
    const wrapped = await page.getByTestId("block").evaluate(async (node) => {
        const box = node.parentElement!;
        let bad = 0;
        // After ResizeObserver, before the next frame's work: what was painted.
        const painted = () => new Promise<void>((done) => requestAnimationFrame(() => setTimeout(done)));
        for (let width = 600; width > 260; width -= 7) {
            box.style.inlineSize = `${width}px`;
            await painted();
            if (node.clientHeight > 42) bad += 1;
        }
        return bad;
    });
    expect(wrapped).toBe(0);
});

test("wraps at the smallest size, and only cuts when asked to", async ({ page }) => {
    await setBox(page, "block", 90);
    for (const id of ["block", "nowrap", "balance"]) {
        const now = await look(page, id);
        expect(now.size, id).toBe(FLOOR);
        expect(now.lines, id).toBeGreaterThan(1);
        expect(now.inside, id).toBe(true);
    }
    // A single long word too: it breaks rather than sticks out.
    await setBox(page, "grid", 110);
    expect(await look(page, "grid")).toMatchObject({ size: FLOOR, inside: true });

    const truncate = page.getByTestId("truncate");
    expect((await look(page, "truncate")).size).toBe(FLOOR);
    expect(await truncate.evaluate((node) => [node.scrollWidth > node.clientWidth, node.clientHeight < 20])).toEqual([true, true]);
    const clamp = page.getByTestId("clamp");
    expect((await look(page, "clamp")).size).toBe(FLOOR);
    expect(await clamp.evaluate((node) => [node.scrollHeight > node.clientHeight, node.clientHeight < 34])).toEqual([true, true]);
});

test("follows text, children, the size prop and being shown", async ({ page }) => {
    const before = await look(page, "block");
    await page.getByRole("button", { name: "Short text" }).click();
    await expect.poll(async () => (await look(page, "block")).size).toBe(36);
    expect((await look(page, "block")).fitted).toBe(false);
    await page.getByRole("button", { name: "Long text" }).click();
    await expect.poll(async () => (await look(page, "block")).size).toBe(before.size);

    await page.getByRole("button", { name: "Short child" }).click();
    await expect.poll(async () => (await look(page, "child")).size).toBe(18);

    await page.getByRole("button", { name: "Other size" }).click();
    await expect.poll(async () => (await look(page, "block")).size).toBeLessThanOrEqual(20);
    await page.getByRole("button", { name: "Other size" }).click();
    await expect.poll(async () => (await look(page, "block")).size).toBe(before.size);

    // The app's own style attribute changes and survives.
    await page.getByRole("button", { name: "Other style" }).click();
    await expect(page.getByTestId("block")).toHaveCSS("color", "rgb(255, 0, 0)");
    await frames(page);
    expect((await look(page, "block")).size).toBe(before.size);

    await page.getByRole("button", { name: "Show or hide" }).click();
    await expect.poll(async () => (await look(page, "hidden")).lines).toBe(1);
    expect((await look(page, "hidden")).size).toBe(before.size);
});

test("follows a font that arrives late", async ({ page }) => {
    const before = await look(page, "font");
    await page.evaluate(async () => {
        const face = new FontFace("Fit Lab Late", "url(/fonts/familjen-grotesk-latin.woff2)");
        document.fonts.add(face);
        await face.load();
    });
    await expect.poll(async () => (await look(page, "font")).size).toBeGreaterThan(before.size);
    expect((await look(page, "font")).lines).toBe(1);
});

test("follows a font that was loaded before it is added, and one that is taken away", async ({ page }) => {
    const before = await look(page, "font");
    await page.evaluate(async () => {
        const face = new FontFace("Fit Lab Late", "url(/fonts/familjen-grotesk-latin.woff2)");
        await face.load();
        document.fonts.add(face);
        Object.assign(window, { face });
    });
    await expect.poll(async () => (await look(page, "font")).size).toBeGreaterThan(before.size);
    const now = await look(page, "font");
    expect(now.lines).toBe(1);
    expect(now.fill).toBeGreaterThan(0.97);
    await frames(page);
    expect((await watch(page, "font")).writes).toBe(0);
    await page.evaluate(() => document.fonts.delete((window as unknown as { face: FontFace }).face));
    await expect.poll(async () => (await look(page, "font")).size).toBe(before.size);
    await frames(page);
    expect((await watch(page, "font")).writes).toBe(0);
});

test("follows the @font-face of a stylesheet that arrives late, once", async ({ page }) => {
    const before = await look(page, "font");
    await page.addStyleTag({
        content: '@font-face { font-family: "Fit Lab Late"; src: url(/fonts/familjen-grotesk-latin.woff2); }',
    });
    await expect.poll(async () => (await look(page, "font")).size).toBeGreaterThan(before.size);
    await frames(page);
    expect((await watch(page, "font")).writes).toBe(0);
    expect((await watch(page, "block")).writes).toBe(0);
});

test("what watches the fonts is not found on the page, and goes with the last text", async ({ page }) => {
    const outside = () => page.evaluate(() => [...document.documentElement.children].slice(2).map((node) => [node.textContent, node.clientHeight]));
    expect(await outside()).toEqual([["", 0]]);
    await expect(page.getByText("A name in a late font")).toHaveCount(1);
    await page.goto("/chaos-lab/gap-states");
    await expect(page.getByText("After the alert")).toBeAttached();
    expect(await outside()).toEqual([]);
});

test("keepLineHeight: the row stays as tall and the text on its line, until it wraps", async ({ page }) => {
    const box = (id: string) =>
        page.getByTestId(id).evaluate((node) => {
            const range = document.createRange();
            range.selectNodeContents(node);
            const text = range.getBoundingClientRect();
            return { height: node.getBoundingClientRect().height, middle: text.top + text.height / 2 };
        });
    const place = await box("row-place");
    for (const width of [1000, 420, 300, 240]) {
        await setBox(page, "row", width);
        const [now, { lines, fitted }] = [await box("row"), await look(page, "row")];
        expect(now.height, String(width)).toBe(56);
        expect(lines, String(width)).toBe(1);
        expect(fitted, String(width)).toBe(width < 1000);
        expect(Math.abs(now.middle - place.middle), String(width)).toBeLessThan(3);
    }
    expect((await box("row-text")).height).toBe(28);
    // Cut on one line at the smallest size: still one line.
    expect(await look(page, "row-truncate")).toMatchObject({ size: FLOOR });
    expect((await box("row-truncate")).height).toBe(40);

    // Too narrow for the smallest size: lines as close as the size asks for.
    await setBox(page, "row", 110);
    expect(await look(page, "row")).toMatchObject({ size: FLOOR, inside: true });
    expect((await look(page, "row")).lines).toBeGreaterThan(1);
    expect((await box("row")).height).toBeLessThan(80);
    await setBox(page, "row", 300);
    expect((await box("row")).height).toBe(56);

    // The text size of the browser: a fixed line stays what the app set.
    await page.evaluate(() => (document.documentElement.style.fontSize = "125%"));
    await setBox(page, "row-text", 400);
    await expect.poll(async () => (await box("row")).height).toBe(56);
    await expect.poll(async () => (await box("row-text")).height).toBe(35);
    await page.evaluate(() => (document.documentElement.style.fontSize = ""));
    await frames(page);

    // Without it the line shrinks with the text, as it does with plain `fit`.
    await page.getByRole("button", { name: "Keep the line height" }).click();
    await expect.poll(async () => (await box("row")).height).toBeLessThan(40);
});

test("follows the text size of the browser and the viewport", async ({ page }) => {
    const before = await look(page, "block");
    await page.evaluate(() => (document.documentElement.style.fontSize = "200%"));
    await frames(page);
    const doubled = await look(page, "block");
    // The width decides, so the line is as large as before or at the doubled smallest size.
    expect(doubled.size).toBeGreaterThanOrEqual(24);
    expect(doubled.inside).toBe(true);
    await page.evaluate(() => (document.documentElement.style.fontSize = ""));
    await frames(page);
    expect((await look(page, "block")).size).toBe(before.size);

    // `fluid` follows the viewport in a box that keeps its width.
    await page.setViewportSize({ width: 1280, height: 720 });
    await setBox(page, "fluid", 2000);
    const wide = await look(page, "fluid");
    await setBox(page, "fluid", 460);
    await page.setViewportSize({ width: 390, height: 720 });
    await frames(page);
    const narrow = await look(page, "fluid");
    expect(wide.size).toBe(60);
    expect(narrow.size).toBeLessThanOrEqual(48.5);
    expect(narrow.lines).toBe(1);
});

test("wraps instead of being cut when printed on narrower paper", async ({ page }) => {
    await page.emulateMedia({ media: "print" });
    // No script runs between the print layout and the print: read before a frame.
    const inside = await page.getByTestId("flex-nested").evaluate((node) => {
        const box = node.closest("[data-box]") as HTMLElement;
        box.style.inlineSize = "200px";
        const range = document.createRange();
        range.selectNodeContents(node);
        return range.getBoundingClientRect().right <= node.getBoundingClientRect().right + 0.1 && box.scrollWidth <= box.clientWidth;
    });
    expect(inside).toBe(true);
});

test("keeps the text one node, and leaves nothing behind when it is turned off", async ({ page }) => {
    const block = page.getByTestId("block");
    expect(await block.evaluate((node) => [node.childElementCount, node.textContent?.trim()])).toEqual([0, "Alexandra Lindqvist-Bergström"]);
    await expect(page.locator('[data-box="block"]').getByRole("heading", { name: "Alexandra Lindqvist-Bergström", exact: true })).toBeVisible();
    await page.getByRole("button", { name: "Fit on or off" }).click();
    await expect(block).not.toHaveAttribute("data-fitted");
    await expect(block).toHaveCSS("font-size", "36px");
    expect(await block.getAttribute("style")).not.toContain("--zabi-fit");
    await page.getByRole("button", { name: "Fit on or off" }).click();
    await expect(block).toHaveAttribute("data-fitted");
    await page.getByRole("button", { name: "Mount or not" }).click();
    await expect(block).toHaveCount(0);
});

test("settles in a box whose scrollbar depends on the size", async ({ page }) => {
    for (const width of [300, 320, 285, 410]) {
        await setBox(page, "scroller", width);
        const seen = await page.getByTestId("scroller").evaluate(async (node) => {
            const sizes = new Set<string>();
            for (let i = 0; i < 12; i += 1) {
                await new Promise((done) => requestAnimationFrame(done));
                sizes.add(getComputedStyle(node).fontSize);
            }
            return [...sizes];
        });
        expect(seen, String(width)).toHaveLength(1);
        expect((await look(page, "scroller")).lines).toBe(1);
    }
});

/** Size and height in each of 40 frames, and how often anything in it was written to. */
const watch = (page: Page, id: string) =>
    page.getByTestId(id).evaluate(async (node) => {
        let writes = 0;
        const observer = new MutationObserver((records) => (writes += records.length));
        observer.observe(node, { subtree: true, attributes: true });
        const seen = new Set<string>();
        for (let i = 0; i < 40; i += 1) {
            await new Promise((done) => requestAnimationFrame(done));
            seen.add(`${getComputedStyle(node).fontSize} ${node.clientHeight}`);
        }
        observer.disconnect();
        return { writes, seen: [...seen] };
    });

test("a transition on what is inside is not measured half-way", async ({ page }) => {
    const { writes, seen } = await watch(page, "child-transition");
    expect(writes).toBe(0);
    expect(seen).toHaveLength(1);
    // Nor does one with `fit` inside another keep it going.
    expect((await watch(page, "nested")).writes).toBe(0);
    expect(await look(page, "child-transition")).toMatchObject({ lines: 1, size: (await look(page, "block")).size });
});

test("stops on its own when something keeps changing the box", async ({ page }) => {
    // A height that never rests, and a parent that answers every size with another width.
    for (const id of ["restless", "feedback"]) {
        await page.getByTestId(id).evaluate((node, which) => {
            const box = node.parentElement!;
            if (which === "restless") {
                node.firstElementChild!.animate([{ paddingBlock: "0px" }, { paddingBlock: "20px" }], { duration: 300, iterations: Infinity });
            } else {
                new ResizeObserver(() => {
                    box.style.inlineSize = node.clientHeight < 27 ? "320px" : "280px";
                }).observe(node);
            }
        }, id);
        // Longer than the last fit that follows a rest: that must not start it again.
        await page.waitForTimeout(1200);
        expect((await watch(page, id)).writes, id).toBe(0);
    }
});

test("ends at the right size after a quick resize back and forth", async ({ page }) => {
    for (const box of ["block", "flex"]) {
        for (const width of [500, 380]) {
            await setBox(page, box, width);
            const right = (await look(page, box)).size;
            await page.getByTestId(box).evaluate(async (node, end) => {
                const parent = node.parentElement!;
                for (let i = 0; i < 16; i += 1) {
                    parent.style.width = `${i % 2 ? end : 300}px`;
                    await new Promise((done) => setTimeout(done, 40));
                }
            }, width);
            await expect.poll(async () => (await look(page, box)).size, { message: `${box} ${width}` }).toBe(right);
            expect((await watch(page, box)).writes, `${box} ${width}`).toBe(0);
        }
    }
});

test("never takes more room than without it", async ({ page }) => {
    const height = (id: string) => page.getByTestId(id).evaluate((node) => node.clientHeight);
    expect(await height("icon-flex")).toBeLessThan(await height("icon-flex-plain"));
    expect(await look(page, "icon-flex")).toMatchObject({ inside: true });
    expect(await height("own-before")).toBeLessThan(40);
});

test("counts what is drawn on the line, and only that", async ({ page }) => {
    // Hidden text and a badge outside the flow take no room.
    for (const id of ["sr-only", "badge"]) expect(await look(page, id), id).toMatchObject({ size: 36, fitted: false });
    // The app's own `::before` and `::after` do.
    for (const id of ["own-before", "own-after"]) {
        const now = await page.getByTestId(id).evaluate((node) => {
            const style = getComputedStyle(node);
            return { lines: Math.round(node.clientHeight / Number.parseFloat(style.lineHeight)), over: node.scrollWidth - node.clientWidth, size: Number.parseFloat(style.fontSize) };
        });
        expect(now, id).toMatchObject({ lines: 1, over: 0 });
        expect(now.size, id).toBeGreaterThan(FLOOR);
    }
});

test("leaves the app's inline styles as they were", async ({ page }) => {
    const styles = page.getByTestId("inline-styles");
    await expect(styles).toHaveAttribute("data-fitted");
    expect(
        await styles.evaluate((node) => {
            const { overflowX, transitionProperty, transitionDuration, whiteSpaceCollapse } = node.style as CSSStyleDeclaration & { whiteSpaceCollapse: string };
            return [overflowX, transitionProperty, transitionDuration, whiteSpaceCollapse];
        }),
    ).toEqual(["clip", "opacity", "0.3s", "preserve"]);
});

test("measures many at once", async ({ page }) => {
    const client = await page.context().newCDPSession(page);
    await client.send("Performance.enable");
    const layouts = async () => (await client.send("Performance.getMetrics")).metrics.find((m) => m.name === "LayoutCount")!.value;
    await page.getByRole("button", { name: "Many" }).click();
    await expect(page.locator("[data-many]")).toHaveCount(300);
    await frames(page);
    expect(await page.locator("[data-many]:not([data-fitted])").count()).toBe(0);
    const before = await layouts();
    await page.setViewportSize({ width: 900, height: 720 });
    await frames(page);
    // A handful for each frame, not some for each of the 300.
    expect((await layouts()) - before).toBeLessThan(60);
});
