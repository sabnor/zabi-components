import { expect, test, type Page } from "@playwright/test";

import { gotoHydrated } from "./helpers/hydration";

/**
 * `fit={{ min, lines, keepLineHeight }}` on Heading and Text, on
 * src/routes/chaos-lab/fit-lines: the largest size, down to `min`, at which
 * the text takes at most `lines` lines with no word broken.
 */
const LAB = "/chaos-lab/fit-lines";

// Playwright hides scrollbars, and one that takes no width decides nothing.
test.use({ launchOptions: { ignoreDefaultArgs: ["--hide-scrollbars"] } });

/** Three frames: enough for a change to be measured and its echo reported. */
const frames = (page: Page, count = 3) =>
    page.evaluate(async (n) => {
        for (let i = 0; i < n; i += 1) await new Promise((done) => requestAnimationFrame(done));
    }, count);

/** The size, the lines as drawn, whether the text is inside its box and whether a word is broken. */
const look = (page: Page, id: string) =>
    page.getByTestId(id).evaluate((node) => {
        const lines: { top: number; bottom: number }[] = [];
        let broken = 0;
        let left = Infinity;
        let right = -Infinity;
        const walker = document.createTreeWalker(node, NodeFilter.SHOW_TEXT);
        while (walker.nextNode()) {
            const text = walker.currentNode as globalThis.Text;
            if (getComputedStyle(text.parentElement!).position === "absolute") continue;
            const range = document.createRange();
            range.selectNodeContents(text);
            for (const rect of range.getClientRects()) {
                if (rect.width === 0) continue;
                left = Math.min(left, rect.left);
                right = Math.max(right, rect.right);
                const line = lines.find((l) => Math.min(l.bottom, rect.bottom) - Math.max(l.top, rect.top) > rect.height / 2);
                if (!line) lines.push({ top: rect.top, bottom: rect.bottom });
            }
            for (const { index, 0: word } of text.data.matchAll(/[A-Za-zö]+/g)) {
                range.setStart(text, index);
                range.setEnd(text, index + word.length);
                const tops = new Set([...range.getClientRects()].filter((r) => r.width > 0).map((r) => Math.round(r.top)));
                if (tops.size > 1) broken += 1;
            }
        }
        const box = (node.closest("[data-box]") as HTMLElement).getBoundingClientRect();
        const style = getComputedStyle(node);
        return {
            size: Number.parseFloat(style.fontSize),
            leading: Number.parseFloat(style.lineHeight),
            lines: lines.length,
            broken,
            inside: left >= box.left - 0.1 && right <= box.right + 0.1,
            height: node.clientHeight,
        };
    });

/** What the text looks like at another size, written by hand on a copy without `fit`. */
const at = (page: Page, id: string, factor: number) =>
    page.getByTestId(id).evaluate((node, times) => {
        const copy = node.cloneNode(true) as HTMLElement;
        const size = Number.parseFloat(getComputedStyle(node).fontSize) * times;
        for (const { name } of [...copy.attributes]) if (name.startsWith("data-")) copy.removeAttribute(name);
        copy.setAttribute("style", `position:absolute; inline-size:${getComputedStyle(node).width}; font-size:${size}px; line-height:100px; overflow-wrap:normal`);
        node.parentElement!.append(copy);
        const result = { lines: Math.round(copy.clientHeight / 100), over: copy.scrollWidth - copy.clientWidth };
        copy.remove();
        return result;
    }, factor);

async function setBox(page: Page, name: string, width: number) {
    await page.locator(`[data-box="${name}"]`).evaluate((node: HTMLElement, w) => (node.style.inlineSize = `${w}px`), width);
    await frames(page);
}

/** Size and height in each of 30 frames, and how often anything on it was written to. */
const watch = (page: Page, id: string) =>
    page.getByTestId(id).evaluate(async (node) => {
        let writes = 0;
        const observer = new MutationObserver((records) => (writes += records.length));
        observer.observe(node, { subtree: true, attributes: true, attributeFilter: ["style", "data-fitting"] });
        const seen = new Set<string>();
        for (let i = 0; i < 30; i += 1) {
            await new Promise((done) => requestAnimationFrame(done));
            seen.add(`${getComputedStyle(node).fontSize} ${node.clientHeight}`);
        }
        observer.disconnect();
        return { writes, seen: seen.size };
    });

let errors: string[];
let warnings: string[];
test.beforeEach(async ({ page }) => {
    errors = [];
    warnings = [];
    page.on("pageerror", (error) => errors.push(error.message));
    page.on("console", (message) => {
        if (message.type() === "error" || /hydrat/i.test(message.text())) errors.push(message.text());
        else if (message.type() === "warning" && message.text().includes("fit.")) warnings.push(message.text());
    });
    await gotoHydrated(page, LAB);
    await page.evaluate(() => document.fonts.ready);
    await frames(page);
});
test.afterEach(() => {
    // Narrowing a box by script gives a notice, see fit-text.spec.ts.
    expect(errors.filter((message) => !/ResizeObserver loop/.test(message))).toEqual([]);
});

test("min: the smallest size, where the text wraps on", async ({ page }) => {
    expect(await look(page, "min")).toMatchObject({ size: 24, lines: 2, inside: true });
    await setBox(page, "min", 400);
    const wider = await look(page, "min");
    expect(wider.lines).toBe(1);
    expect(wider.size).toBeGreaterThan(24);

    // Below 0.75rem it holds as well.
    const small = await look(page, "min-small");
    expect(small.lines).toBe(1);
    expect(small.size).toBeLessThan(12);
    await setBox(page, "min-small", 50);
    expect((await look(page, "min-small")).size).toBe(6);

    // Above the text's own size nothing is stepped down, nor made larger.
    expect((await look(page, "min-large")).size).toBe(36);
    await expect(page.getByTestId("min-large")).not.toHaveAttribute("data-fitted");

    // A length of the app's own, `calc()` included.
    expect((await look(page, "min-var")).size).toBe(18);
});

test("min: a value that is no length gives 0.75rem and one warning each", async ({ page }) => {
    for (const id of ["min-bad", "min-negative", "min-unset"]) expect((await look(page, id)).size, id).toBe(12);
    expect(warnings).toHaveLength(3);
    for (const value of ["large", "-1rem", "var(--fit-lab-none)"]) {
        expect(warnings.filter((text) => text.includes(`"${value}"`)), value).toHaveLength(1);
    }
});

test("lines: the largest size at which the text takes at most that many", async ({ page }) => {
    const most: Record<string, number> = {
        lines: 2, three: 3, word: 3, balance: 2, pretty: 3, display: 2, rtl: 2, cjk: 2, icon: 2, "inline-block": 2,
        flex: 2, stretch: 2, column: 2, padded: 2, "icon-flex": 2, span: 2, clamp: 2, font: 2, transition: 2,
    };
    for (const [id, lines] of Object.entries(most)) {
        const now = await look(page, id);
        expect(now.lines, id).toBeLessThanOrEqual(lines);
        expect(now.lines, id).toBeGreaterThan(1);
        expect(now.broken, id).toBe(0);
        expect(now.inside, id).toBe(true);
        expect(now.size, id).toBeGreaterThanOrEqual(12);
    }
    // A bit larger takes a line more, or has a word that sticks out.
    await setBox(page, "word", 150);
    for (const id of ["lines", "three", "word", "balance", "rtl", "cjk", "flex", "padded", "span", "font", "after"]) {
        expect(await page.getByTestId(id).getAttribute("data-fitted"), id).not.toBeNull();
        const larger = await at(page, id, 1.03);
        expect(larger.lines > (most[id] ?? 2) || larger.over > 0, id).toBe(true);
        const same = await at(page, id, 1);
        expect(same.lines <= (most[id] ?? 2) && same.over <= 0, id).toBe(true);
    }
});

test("lines: counts what is drawn, and only that", async ({ page }) => {
    expect((await look(page, "hidden-text")).size).toBe(36);
    // The app's own `::after` is part of the text.
    expect((await look(page, "after")).size).toBeLessThan((await look(page, "lines")).size);
    // A break is a line.
    expect(await look(page, "break")).toMatchObject({ lines: 2, broken: 0 });
    // `truncate` keeps it on one line: it is then fitted as without `lines`.
    const cut = await look(page, "truncate");
    expect([cut.lines, cut.size]).toEqual([1, 12]);
    // A soft hyphen is a place to break, and no word is broken anywhere else.
    const hyphens = await look(page, "hyphens");
    expect(hyphens.lines).toBeLessThanOrEqual(3);
    expect(hyphens.size).toBeGreaterThan(12);
});

test("lines: a word is made smaller rather than broken, until the smallest size", async ({ page }) => {
    for (const width of [260, 200, 150, 120]) {
        await setBox(page, "word", width);
        expect(await look(page, "word"), String(width)).toMatchObject({ broken: 0, inside: true });
    }
    await setBox(page, "word", 40);
    const now = await look(page, "word");
    expect(now).toMatchObject({ size: 12, inside: true });
    expect(now.broken).toBeGreaterThan(0);
});

test("lines: follows the width both ways, steadily, and never passes its own size", async ({ page }) => {
    const widths = [150, 220, 221, 222, 223, 224, 300, 380, 500, 1000];
    const sizes: number[] = [];
    for (const width of [...widths, ...[...widths].reverse()]) {
        await setBox(page, "lines", width);
        const now = await look(page, "lines");
        expect(now.inside, String(width)).toBe(true);
        if (width > 150) expect(now.lines, String(width)).toBeLessThanOrEqual(2);
        sizes.push(now.size);
    }
    expect(sizes[0]).toBe(16);
    expect(sizes[9]).toBe(36);
    // The same width gives the same size, whichever way it was reached.
    expect(sizes.slice(10).reverse()).toEqual(sizes.slice(0, 10));
    // Wider is never smaller by more than the search's own step.
    for (let i = 1; i < 10; i += 1) expect(sizes[i], String(widths[i])).toBeGreaterThanOrEqual(sizes[i - 1] * 0.99);
    expect(await watch(page, "lines")).toEqual({ writes: 0, seen: 1 });
});

test("lines: is never painted with a line too many while the box is dragged", async ({ page }) => {
    const bad = await page.getByTestId("lines").evaluate(async (node) => {
        const box = node.parentElement!;
        let over = 0;
        const painted = () => new Promise<void>((done) => requestAnimationFrame(() => setTimeout(done)));
        for (let width = 600; width > 260; width -= 11) {
            box.style.inlineSize = `${width}px`;
            await painted();
            const style = getComputedStyle(node);
            if (node.clientHeight > 2.5 * Number.parseFloat(style.lineHeight)) over += 1;
        }
        return over;
    });
    expect(bad).toBe(0);
});

test("lines: follows text, `min`, `lines` and late fonts, but not a new object with the same in it", async ({ page }) => {
    const before = await look(page, "lines");
    const writes = page.getByTestId("lines").evaluate(async (node) => {
        let count = 0;
        const observer = new MutationObserver((records) => (count += records.length));
        observer.observe(node, { attributes: true, attributeFilter: ["style", "data-fitting", "data-fitted"] });
        await new Promise((done) => setTimeout(done, 600));
        observer.disconnect();
        return count;
    });
    await page.getByRole("button", { name: "Render again" }).click();
    await expect(page.getByTestId("lines")).toHaveAttribute("data-renders", "1");
    expect(await writes).toBe(0);

    await page.getByRole("button", { name: "Other lines" }).click();
    await expect.poll(async () => (await look(page, "lines")).size).toBeGreaterThan(before.size);
    await page.getByRole("button", { name: "Other lines" }).click();
    await expect.poll(async () => (await look(page, "lines")).size).toBe(before.size);
    await page.getByRole("button", { name: "Short text" }).click();
    await expect.poll(async () => (await look(page, "lines")).size).toBe(36);
    await page.getByRole("button", { name: "Long text" }).click();
    await expect.poll(async () => (await look(page, "lines")).size).toBe(before.size);
    await setBox(page, "lines", 150);
    await page.getByRole("button", { name: "Other min" }).click();
    await expect.poll(async () => (await look(page, "lines")).size).toBe(24);

    const mono = await look(page, "font");
    await page.evaluate(async () => {
        const face = new FontFace("Fit Lab Late", "url(/fonts/familjen-grotesk-latin.woff2)");
        document.fonts.add(face);
        await face.load();
    });
    await expect.poll(async () => (await look(page, "font")).size).toBeGreaterThan(mono.size);
    expect((await look(page, "font")).lines).toBe(2);
});

test("lines: with the text at 200%", async ({ page }) => {
    await page.evaluate(() => (document.documentElement.style.fontSize = "200%"));
    await frames(page);
    const now = await look(page, "lines");
    // `min` in rem is 32px now, so the text wraps on at that size.
    expect(now).toMatchObject({ size: 32, inside: true });
    await setBox(page, "lines", 600);
    expect((await look(page, "lines")).lines).toBe(2);
    expect((await look(page, "lines")).size).toBeGreaterThan(32);
});

test("keepLineHeight with lines: the lines stay as tall, until the text takes more of them", async ({ page }) => {
    for (const width of [300, 260, 400]) {
        await setBox(page, "keep", width);
        expect(await look(page, "keep"), String(width)).toMatchObject({ leading: 40, lines: 2, height: 80 });
    }
    expect((await look(page, "lines")).leading).toBeLessThan(40);
    await setBox(page, "keep", 130);
    const now = await look(page, "keep");
    expect(now.size).toBe(16);
    expect(now.lines).toBeGreaterThan(2);
    expect(now.leading).toBeLessThan(20);
});

test("lines: settles where the size decides about a scrollbar", async ({ page, browserName }) => {
    // At the full size the text needs a scrollbar, and that takes room from it.
    const bar = await page.locator('[data-box="scroller"]').evaluate((box) => {
        const copy = box.cloneNode(true) as HTMLElement;
        const text = copy.firstElementChild!;
        for (const { name } of [...text.attributes]) if (name === "style" || name.startsWith("data-")) text.removeAttribute(name);
        box.after(copy);
        const width = copy.offsetWidth - copy.clientWidth;
        copy.remove();
        return width;
    });
    // Firefox lays its scrollbars over the content here: they take no room, and the rest holds as well.
    if (browserName !== "firefox") expect(bar).toBeGreaterThan(5);
    for (const width of [300, 320, 285, 410]) {
        await setBox(page, "scroller", width);
        await frames(page, 10);
        expect(await watch(page, "scroller"), String(width)).toEqual({ writes: 0, seen: 1 });
        expect((await look(page, "scroller")).lines, String(width)).toBeLessThanOrEqual(2);
    }
});

test("lines: keeps the scroll position and leaves nothing of the measuring behind", async ({ page }) => {
    await page.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight));
    await frames(page);
    const before = await page.evaluate(() => window.scrollY);
    expect(before).toBeGreaterThan(200);
    await page.evaluate(() => document.fonts.dispatchEvent(new Event("loadingdone")));
    await frames(page);
    expect(await page.evaluate(() => window.scrollY)).toBe(before);
    await expect(page.locator("[data-fitting], [data-fit-line], [data-fit-lines], [data-fit-static]")).toHaveCount(0);
});

test("lines: measures 200 at once", async ({ page }) => {
    const client = await page.context().newCDPSession(page);
    await client.send("Performance.enable");
    const read = async () => {
        const { metrics } = await client.send("Performance.getMetrics");
        const of = (name: string) => metrics.find((m) => m.name === name)!.value;
        return { layouts: of("LayoutCount"), ms: 1000 * (of("LayoutDuration") + of("RecalcStyleDuration") + of("ScriptDuration")) };
    };
    for (const kind of ["plain", "lines"]) {
        await page.getByRole("button", { name: `Many ${kind}` }).click();
        await expect(page.locator("[data-many]")).toHaveCount(200);
        await frames(page);
        const before = await read();
        await page.setViewportSize({ width: 700, height: 720 });
        await frames(page);
        const after = await read();
        expect(await page.locator("[data-many]:not([data-fitted])").count(), kind).toBe(0);
        test.info().annotations.push({ type: kind, description: `${after.layouts - before.layouts} layouts, ${Math.round(after.ms - before.ms)} ms` });
        // A handful for each frame, not some for each of the 200.
        expect(after.layouts - before.layouts, kind).toBeLessThan(100);
        await page.getByRole("button", { name: `Many ${kind}` }).click();
        await page.setViewportSize({ width: 1280, height: 720 });
        await frames(page);
    }
});
