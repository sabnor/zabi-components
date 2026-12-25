import { expect, test, type Locator, type Page } from "@playwright/test";

import { hasScrollTimelines } from "./helpers/browser";
import { gotoHydrated, holdScripts } from "./helpers/hydration";

/**
 * The library's reveals and entrances (`data-zabi-reveal`, `data-zabi-entrance`, Card's
 * `reveal`), on src/routes/chaos-lab/reveal and on the catalog index.
 *
 * What is promised, and checked here:
 *
 *   - An entrance runs once on load; a reveal hides a block below the fold
 *     and shows it whole once it is scrolled into view.
 *   - Once arrived, nothing is left on the block: no running animation, no
 *     transform, no opacity. So it is not a stacking context, and a menu
 *     inside it is painted over the block after it.
 *   - With reduced motion everything is shown and nothing moves.
 *   - Nothing is hidden while the page waits for its scripts.
 *   - Without scroll-driven animations the script hides blocks below the fold
 *     and lets each go as it arrives, or as soon as something in it takes focus.
 */

const LAB = "/chaos-lab/reveal";

const opacity = (target: Locator) => target.evaluate((element) => getComputedStyle(element).opacity);
const transform = (target: Locator) => target.evaluate((element) => getComputedStyle(element).transform);
/** Animations in effect on the element itself (running, waiting, or filling). */
const animations = (target: Locator) => target.evaluate((element) => element.getAnimations().length);

/** The library's reveal animations anywhere on the page. */
async function revealAnimations(page: Page): Promise<number> {
    return page.evaluate(
        () =>
            document
                .getAnimations()
                .filter((animation) => ((animation as CSSAnimation).animationName ?? "").startsWith("zabi-reveal-"))
                .length,
    );
}

async function center(target: Locator): Promise<void> {
    await target.evaluate((element) => element.scrollIntoView({ block: "center" }));
}

/** Whole, unmoved, and with nothing in effect on it. */
async function expectArrived(target: Locator): Promise<void> {
    await expect.poll(() => animations(target)).toBe(0);
    expect(await opacity(target)).toBe("1");
    expect(await transform(target)).toBe("none");
}

test.describe("with motion", () => {
    test("an entrance runs once on load and leaves nothing behind", async ({ page }) => {
        await gotoHydrated(page, LAB);
        await expectArrived(page.getByTestId("entrance"));
    });

    test("a reveal waits below the fold and is whole once scrolled into view", async ({ page }) => {
        await gotoHydrated(page, LAB);
        for (const effect of ["rise", "fade", "scale"]) {
            const card = page.getByTestId(`reveal-${effect}`);
            expect(await opacity(card), effect).toBe("0");
        }
        // The rise starts lower down, the scale smaller; the fade only transparent. Without scroll-driven
        // animations a waiting card is only transparent, and moves as it arrives.
        const scrubbed = await hasScrollTimelines(page);
        expect(await transform(page.getByTestId("reveal-rise"))).toMatch(scrubbed ? /^matrix\(1, 0, 0, 1, 0, 24\)$/ : /^none$/);
        expect(await transform(page.getByTestId("reveal-fade"))).toBe("none");
        expect(await transform(page.getByTestId("reveal-scale"))).toMatch(scrubbed ? /^matrix\(0\.94, 0, 0, 0\.94, 0, 0\)$/ : /^none$/);

        await center(page.getByTestId("reveal-rise"));
        for (const effect of ["rise", "fade", "scale"]) {
            await expectArrived(page.getByTestId(`reveal-${effect}`));
        }
    });

    test("the stagger pushes each card further down the scroll, from sm up", async ({ page }) => {
        await page.setViewportSize({ width: 1280, height: 800 });
        await gotoHydrated(page, LAB);
        test.skip(!(await hasScrollTimelines(page)), "The range is of a scroll-driven animation.");
        const start = (id: string) =>
            page.getByTestId(id).evaluate((element) => getComputedStyle(element).animationRangeStart);
        expect(await start("reveal-rise")).toMatch(/^entry (0px|min\(50%, 0px\))$/);
        expect(await start("reveal-scale")).toContain("48px");

        await page.setViewportSize({ width: 390, height: 800 });
        expect(await start("reveal-scale")).toBe("entry 0px");
    });

    test("once arrived a card is no stacking context: its menu is painted over the next card", async ({ page }) => {
        await gotoHydrated(page, LAB);
        const host = page.getByTestId("popup-host");
        const next = page.getByTestId("popup-next");
        await center(next);
        await expectArrived(host);
        await expectArrived(next);

        const onTop = await page.getByTestId("popup").evaluate((menu) => {
            const box = menu.getBoundingClientRect();
            const hit = document.elementFromPoint(box.left + 20, box.bottom - 10);
            return hit === menu;
        });
        expect(onTop, "the menu is what a press over the next card reaches").toBe(true);

        // Nor a containing block: a fixed child inside sits at the corner of the screen.
        const probe = await page.getByTestId("fixed-probe").boundingBox();
        expect(probe?.x).toBe(0);
        expect(probe?.y).toBe(0);
    });

    test("a card that takes focus is shown whole, wherever it is in its reveal", async ({ page }) => {
        await gotoHydrated(page, LAB);
        const card = page.getByTestId("reveal-link");
        expect(await opacity(card)).toBe("0");
        await card.evaluate((element: HTMLElement) => element.focus({ preventScroll: true }));
        await expect.poll(() => opacity(card)).toBe("1");
    });

    test("a short card at the very end of the page is whole once scrolled to the end", async ({ page }) => {
        await page.setViewportSize({ width: 1280, height: 800 });
        await gotoHydrated(page, LAB);
        await page.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight));
        const last = page.getByTestId("last");
        // Far less than 260px into view at the end of the scroll.
        expect(await last.evaluate((element) => window.innerHeight - element.getBoundingClientRect().top)).toBeLessThan(200);
        await expectArrived(last);
    });

    test("on a page that does not scroll every revealed card is whole", async ({ page }) => {
        await page.setViewportSize({ width: 1280, height: 1000 });
        await gotoHydrated(page, `${LAB}/short`);
        expect(
            await page.evaluate(() => document.documentElement.scrollHeight <= window.innerHeight),
            "the page fits the window",
        ).toBe(true);
        for (const index of [0, 1, 2]) await expectArrived(page.getByTestId(`short-${index}`));
    });

    test("a plain element with the attribute reveals too", async ({ page }) => {
        await gotoHydrated(page, LAB);
        const plain = page.getByTestId("plain");
        expect(await opacity(plain)).toBe("0");
        await center(plain);
        await expectArrived(plain);
    });
});

test.describe("reduced motion", () => {
    test.use({ reducedMotion: "reduce" });

    test("everything is shown and nothing moves, before and after scrolling", async ({ page }) => {
        await gotoHydrated(page, LAB);
        const blocks = page.locator("[data-zabi-reveal], [data-zabi-entrance]");
        expect(await blocks.count()).toBeGreaterThan(5);
        const notAtRest = () =>
            blocks.evaluateAll((elements) =>
                elements
                    .filter((element) => {
                        const style = getComputedStyle(element);
                        return style.opacity !== "1" || style.transform !== "none" || element.getAnimations().length > 0;
                    })
                    .map((element) => element.getAttribute("data-testid")),
            );
        expect(await notAtRest()).toEqual([]);
        expect(await revealAnimations(page)).toBe(0);
        await page.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight / 2));
        expect(await notAtRest()).toEqual([]);
        expect(await page.locator("[data-zabi-reveal-state]").count()).toBe(0);
    });
});

test("nothing is hidden while the scripts are still loading", async ({ page }) => {
    const release = await holdScripts(page);
    await page.goto(LAB, { waitUntil: "commit" });
    const entrance = page.getByTestId("entrance");
    await expect(entrance).toBeVisible();
    await expect.poll(() => opacity(entrance)).toBe("1");
    // The reveals are CSS: scrolled to, each block is whole without any script.
    for (const id of ["reveal-rise", "popup-next", "plain"]) {
        const block = page.getByTestId(id);
        await center(block);
        await expect.poll(() => opacity(block), id).toBe("1");
    }
    expect(await page.evaluate(() => document.documentElement.dataset.zabiHydrated)).toBeUndefined();
    await release();
});

test.describe("without scroll-driven animations", () => {
    // This browser has them, so the script is told it does not, and the
    // scroll-driven rule is taken off the blocks the script has not taken
    // over, as a browser without them would have it.
    test.beforeEach(async ({ page }) => {
        await page.addInitScript(() => {
            const supports = CSS.supports.bind(CSS);
            CSS.supports = ((...args: [string, string?]) =>
                String(args[0]).includes("animation-timeline") ? false : supports(...(args as [string]))) as typeof CSS.supports;
        });
    });

    const withoutScrollTimelines = (page: Page) =>
        page.addStyleTag({ content: "[data-zabi-reveal]:not([data-zabi-reveal-state]) { animation: none !important; }" });

    test("a block below the fold waits, and arrives once and leaves nothing behind", async ({ page }) => {
        await gotoHydrated(page, LAB);
        await withoutScrollTimelines(page);
        const card = page.getByTestId("reveal-fade");
        await expect(card).toHaveAttribute("data-zabi-reveal-state", "pending");
        expect(await opacity(card)).toBe("0");
        // The entrance on the first screen is not the script's.
        await expect(page.getByTestId("entrance")).not.toHaveAttribute("data-zabi-reveal-state");

        await center(card);
        await expect(card).toHaveAttribute("data-zabi-reveal-state", "done");
        await expectArrived(card);
        await expect(page.getByTestId("plain")).toHaveAttribute("data-zabi-reveal-state", "pending");
    });

    test("the arrival only ever gets more opaque: no transition of the card's own runs it", async ({ page }) => {
        await gotoHydrated(page, LAB);
        await withoutScrollTimelines(page);
        // The third of the row, so the arrival waits 140ms for its turn.
        const card = page.getByTestId("reveal-scale");
        await expect(card).toHaveAttribute("data-zabi-reveal-state", "pending");
        const samples = await card.evaluate(
            (element) =>
                new Promise<number[]>((resolve) => {
                    const seen: number[] = [];
                    const start = performance.now();
                    const sample = () => {
                        seen.push(Number(getComputedStyle(element).opacity));
                        if (performance.now() - start < 900) requestAnimationFrame(sample);
                        else resolve(seen);
                    };
                    element.scrollIntoView({ block: "center" });
                    requestAnimationFrame(sample);
                }),
        );
        expect(samples.length).toBeGreaterThan(5);
        for (let index = 1; index < samples.length; index += 1) {
            expect(samples[index], `frame ${index} of ${samples.join(", ")}`).toBeGreaterThanOrEqual(samples[index - 1] - 0.001);
        }
        expect(samples[samples.length - 1]).toBe(1);
    });

    test("a waiting card is shown at once when it takes focus", async ({ page }) => {
        await gotoHydrated(page, LAB);
        await withoutScrollTimelines(page);
        const card = page.getByTestId("reveal-link");
        await expect(card).toHaveAttribute("data-zabi-reveal-state", "pending");
        await card.evaluate((element: HTMLElement) => element.focus({ preventScroll: true }));
        await expect(card).toHaveAttribute("data-zabi-reveal-state", "done");
        await expect.poll(() => opacity(card)).toBe("1");
    });

    test("after the arrival the menu is painted over the next card", async ({ page }) => {
        await gotoHydrated(page, LAB);
        await withoutScrollTimelines(page);
        const next = page.getByTestId("popup-next");
        await center(next);
        await expect(next).toHaveAttribute("data-zabi-reveal-state", "done");
        await expect(page.getByTestId("popup-host")).toHaveAttribute("data-zabi-reveal-state", "done");
        const onTop = await page.getByTestId("popup").evaluate((menu) => {
            const box = menu.getBoundingClientRect();
            return document.elementFromPoint(box.left + 20, box.bottom - 10) === menu;
        });
        expect(onTop).toBe(true);
    });
});

test.describe("the catalog's cards", () => {
    test("each card arrives on its own, and few animations are left once scrolled past", async ({ page }) => {
        await page.setViewportSize({ width: 1280, height: 800 });
        await gotoHydrated(page, "/components");
        const cards = page.locator("main a[data-zabi-reveal]");
        const total = await cards.count();
        expect(total).toBeGreaterThan(100);

        // A card far down the catalog (not the sidebar's link of the same name).
        const late = cards.filter({ hasText: /^\s*TopNavbar\b/ }).first();
        expect(await opacity(late)).toBe("0");
        await center(late);
        await expect.poll(() => opacity(late)).toBe("1");

        // At the end of the catalog only the cards still in their range have an animation in effect.
        await page.evaluate(() => {
            const scroller = document.querySelector("main#content")?.parentElement;
            scroller?.scrollTo(0, scroller.scrollHeight);
            window.scrollTo(0, document.documentElement.scrollHeight);
        });
        await expect.poll(() => revealAnimations(page)).toBeLessThan(total / 4);
    });

    test("once the filter is used the results are shown as they are", async ({ page }) => {
        await gotoHydrated(page, "/components");
        await page.getByLabel("Filter this list").fill("table");
        await expect(page.locator("main [data-zabi-reveal]")).toHaveCount(0);
        const shown = page.locator("main ul a");
        expect(await shown.count()).toBeGreaterThan(0);
        // A card that was waiting (no scroll-driven animations) fades in with its own 150ms transition.
        await expect
            .poll(() => shown.evaluateAll((links) => links.filter((link) => getComputedStyle(link).opacity !== "1").length))
            .toBe(0);
        // Cleared, the full list comes back without reveals to replay.
        await page.getByLabel("Filter this list").fill("");
        await expect(page.locator("main [data-zabi-reveal]")).toHaveCount(0);
    });
});
