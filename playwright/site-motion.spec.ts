import { expect, test, type Locator, type Page } from "@playwright/test";

import { hasScrollTimelines } from "./helpers/browser";
import { gotoHydrated, holdScripts } from "./helpers/hydration";

/**
 * The marketing site's motion (src/lib/marketing/motion.css and motion.ts),
 * and the library's reveals and entrances it uses (`data-zabi-reveal`,
 * `data-zabi-entrance`, src/components/util/reveal.ts).
 *
 * What is promised, and checked here:
 *
 *   - With reduced motion the pages are complete and still: no animation
 *     runs, nothing is transparent or moved, and a navigation is immediate.
 *   - Nothing is hidden while the page waits for its scripts.
 *   - Scrolling to a block shows it; the hero's planes part as the page
 *     scrolls; the band of components moves with it; the progress bar grows.
 *   - The live components on the home page work, and what one opens is not
 *     covered by the tiles around it.
 *   - Motion never widens the page.
 */

const MOTION = "[data-zabi-entrance], [data-zabi-reveal], .m-draw-y, .m-depth, .m-drift, .m-river";

/** Motion elements that are not fully shown at rest: transparent, or moved. */
async function notAtRest(page: Page): Promise<string[]> {
    return page.evaluate((selector) => {
        const identity = new Set(["none", "matrix(1, 0, 0, 1, 0, 0)"]);
        return [...document.querySelectorAll<HTMLElement>(selector)]
            .filter((element) => {
                const style = getComputedStyle(element);
                return style.opacity !== "1" || !identity.has(style.transform);
            })
            .map((element) => `${element.tagName.toLowerCase()}.${element.className.slice(0, 50)}`);
    }, MOTION);
}

/**
 * The site's own animations, and the library's reveals and entrances, that
 * are running or waiting to. The library's other animations are not counted.
 */
async function siteAnimations(page: Page): Promise<string[]> {
    return page.evaluate(() =>
        document
            .getAnimations()
            .map((animation) => (animation as CSSAnimation).animationName ?? "")
            .filter((name) => name.startsWith("m-") || name.startsWith("zabi-reveal-")),
    );
}

/** How far the page has scrolled: the document, or the catalog's scroll area inside it. */
async function scrollOffset(page: Page): Promise<number> {
    return page.evaluate(() => {
        const inner = document.querySelector("main#content")?.parentElement;
        return window.scrollY + (inner?.scrollTop ?? 0);
    });
}

async function sidewaysOverflow(page: Page): Promise<number> {
    return page.evaluate(
        () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
    );
}

async function translateY(page: Page, selector: string): Promise<number> {
    return page.evaluate((target) => {
        const element = document.querySelector(target);
        if (!element) throw new Error(`No element for ${target}`);
        return new DOMMatrix(getComputedStyle(element).transform).m42;
    }, selector);
}

test.describe("reduced motion", () => {
    test.use({ reducedMotion: "reduce" });

    for (const path of ["/", "/docs", "/components"]) {
        test(`${path} is complete and still`, async ({ page }) => {
            await gotoHydrated(page, path);

            expect(await page.locator(MOTION).count(), "the page has motion elements").toBeGreaterThan(0);
            expect(await siteAnimations(page), "no site animation exists").toEqual([]);
            expect(await notAtRest(page), "every block is opaque and unmoved").toEqual([]);

            // Scrolling changes nothing either: there is no parallax to start.
            // The pointer is put over the content first, so the wheel reaches
            // the catalog's own scroll area as well as the document.
            const before = await scrollOffset(page);
            await page.mouse.move(700, 500);
            await page.mouse.wheel(0, 900);
            await expect.poll(() => scrollOffset(page), "the page scrolled").toBeGreaterThan(before);
            expect(await siteAnimations(page)).toEqual([]);
            expect(await notAtRest(page)).toEqual([]);
        });
    }

    test("every section of the home page is visible without scrolling to it", async ({ page }) => {
        await gotoHydrated(page, "/");
        for (const name of [
            /^Svelte components built for phone screens/,
            "Phone details are handled in the components.",
            "A brand color that fails contrast can stop the build.",
            "Replace the built-in words from one place.",
            "Update one package, not copied files.",
            "The details you would otherwise write yourself.",
            "Docs for coding agents ship in the package.",
            "Small parts that add up to whole screens.",
            /^Added in/,
            "What it does not do.",
            "Running in three steps.",
            "Start with one component.",
        ]) {
            await expect(page.getByRole("heading", { name })).toBeVisible();
        }
        // The decorative planes stay where they were drawn.
        expect(await translateY(page, '[data-testid="hero-surface"]')).toBe(0);
        // The reading progress bar is a moving part; it is not shown at all.
        await expect(page.locator(".m-progress")).toBeHidden();
    });

    test("the pointer does not move the hero's satellites", async ({ page }) => {
        await page.setViewportSize({ width: 1280, height: 1100 });
        await gotoHydrated(page, "/");
        const stage = page.getByTestId("hero-stage");
        const box = await stage.boundingBox();
        if (!box) throw new Error("The hero stage has no box.");
        await page.mouse.move(box.x + 20, box.y + 20);
        await page.mouse.move(box.x + box.width - 20, box.y + 200, { steps: 4 });
        await page.waitForTimeout(100);
        expect(await stage.getAttribute("style")).toBeNull();
    });

    test("a navigation starts no view transition", async ({ page }) => {
        await gotoHydrated(page, "/");
        await page.evaluate(() => {
            const counter = window as unknown as { transitions: number };
            counter.transitions = 0;
            const start = document.startViewTransition?.bind(document);
            if (!start) return;
            document.startViewTransition = ((update?: () => void | Promise<void>) => {
                counter.transitions += 1;
                return start(update);
            }) as typeof document.startViewTransition;
        });
        await page.getByRole("link", { name: "Read the setup guide" }).click();
        await expect(page.getByRole("heading", { level: 1, name: "Get started" })).toBeVisible();
        expect(await page.evaluate(() => (window as unknown as { transitions: number }).transitions)).toBe(0);
    });
});

test("nothing is hidden while the scripts are still loading", async ({ page }) => {
    const release = await holdScripts(page);
    await page.goto("/", { waitUntil: "commit" });
    await expect(page.getByRole("heading", { level: 1 })).toBeVisible();

    // The entrance is CSS and has run by now; reveals further down are
    // scroll-driven, so each block is checked where a reader would see it.
    for (const name of [
        "Phone details are handled in the components.",
        "Replace the built-in words from one place.",
        "The details you would otherwise write yourself.",
        "Small parts that add up to whole screens.",
        /^Added in/,
        "What it does not do.",
        "Start with one component.",
    ]) {
        const heading = page.getByRole("heading", { name });
        await heading.evaluate((element) => element.scrollIntoView({ block: "center" }));
        await expect(heading).toBeVisible();
        await expect
            .poll(() =>
                heading.evaluate((element) => {
                    let opacity = 1;
                    for (let node: Element | null = element; node; node = node.parentElement) {
                        opacity *= Number(getComputedStyle(node).opacity);
                    }
                    return opacity;
                }),
            )
            .toBe(1);
    }
    expect(
        await page.evaluate(() => document.documentElement.dataset.zabiHydrated),
        "the page had not hydrated while this was checked",
    ).toBeUndefined();
    await release();
});

test.describe("with motion", () => {
    test("a block arrives as it is scrolled to, and is whole once it is in view", async ({ page }) => {
        await gotoHydrated(page, "/");
        const heading = page.getByRole("heading", { name: "The details you would otherwise write yourself." });

        // Far below the fold it has not arrived.
        expect(await heading.evaluate((element) => getComputedStyle(element).opacity)).toBe("0");

        await heading.evaluate((element) => element.scrollIntoView({ block: "center" }));
        await expect.poll(() => heading.evaluate((element) => getComputedStyle(element).opacity)).toBe("1");
        expect(await heading.evaluate((element) => getComputedStyle(element).transform)).toMatch(
            /^(none|matrix\(1, 0, 0, 1, 0, 0\))$/,
        );
    });

    test("the last block of the page arrives too", async ({ page }) => {
        await gotoHydrated(page, "/");
        await page.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight));
        const panel = page.locator(".cta");
        await expect.poll(() => panel.evaluate((element) => getComputedStyle(element).opacity)).toBe("1");
        await expect(page.getByRole("heading", { name: "Start with one component." })).toBeVisible();
    });

    test("the hero's planes part as the page scrolls", async ({ page }) => {
        await page.setViewportSize({ width: 1280, height: 800 });
        await gotoHydrated(page, "/");

        // At rest on the first paint: what is drawn is what the layout says.
        expect(await translateY(page, '[data-testid="hero-surface"]')).toBe(0);
        expect(await translateY(page, ".satellite-stat")).toBe(0);

        await page.evaluate(() => window.scrollTo(0, 700));
        if (!(await hasScrollTimelines(page))) {
            // Nothing to scrub them: they stay where they are drawn.
            await page.waitForTimeout(300);
            expect(await translateY(page, '[data-testid="hero-surface"]')).toBe(0);
            expect(await translateY(page, ".satellite-stat")).toBe(0);
            return;
        }
        // The surface lags behind the page; the satellite above the form runs ahead.
        await expect.poll(() => translateY(page, '[data-testid="hero-surface"]')).toBeGreaterThan(5);
        await expect.poll(() => translateY(page, ".satellite-stat")).toBeLessThan(-5);
    });

    test("on a phone the hero's planes are at rest when the stage is reached", async ({ page }) => {
        await page.setViewportSize({ width: 390, height: 844 });
        await gotoHydrated(page, "/");
        // The stage starts below the first screen here. Scrolled to, it is as it was drawn.
        await page.getByRole("heading", { name: "Invite a teammate" }).evaluate((element) =>
            element.scrollIntoView({ block: "center" }),
        );
        expect(await page.evaluate(() => window.scrollY)).toBeGreaterThan(200);
        expect(await translateY(page, ".satellite-stat")).toBe(0);
        expect(await translateY(page, '[data-testid="hero-surface"]')).toBe(0);
    });

    test("a link that takes focus is shown whole, wherever it is in its reveal", async ({ page }) => {
        await gotoHydrated(page, "/");
        const link = page.getByRole("link", { name: "BottomSheet titleContent and showClose" });
        const tile = page.locator("li[data-zabi-reveal]", { has: link });
        expect(await tile.evaluate((element) => getComputedStyle(element).opacity)).toBe("0");
        // Focus without scrolling: the worst case, the block still out of its range.
        await link.evaluate((element: HTMLElement) => element.focus({ preventScroll: true }));
        expect(await tile.evaluate((element) => getComputedStyle(element).opacity)).toBe("1");
    });

    test("the band of components moves with the scroll and cannot be focused", async ({ page }) => {
        await gotoHydrated(page, "/");
        const river = page.getByTestId("component-river");
        await expect(river).toHaveAttribute("inert", "");
        await expect(river).toHaveAttribute("aria-hidden", "true");

        const offsets = () =>
            page.evaluate(() =>
                [...document.querySelectorAll(".m-river")].map(
                    (row) => new DOMMatrix(getComputedStyle(row).transform).m41,
                ),
            );
        await river.evaluate((element) => element.scrollIntoView({ block: "end" }));
        const before = await offsets();
        await river.evaluate((element) => element.scrollIntoView({ block: "start" }));
        if (!(await hasScrollTimelines(page))) {
            await page.waitForTimeout(300);
            expect(await offsets(), "At rest without scroll-driven animations").toEqual(before);
            return;
        }
        await expect
            .poll(async () => {
                const after = await offsets();
                // The rows go opposite ways.
                return after[0] < before[0] - 20 && after[1] > before[1] + 20;
            })
            .toBe(true);
    });

    test("the reading progress bar grows with the page", async ({ page }) => {
        await gotoHydrated(page, "/docs");
        const bar = page.locator(".m-progress");
        const scale = () => bar.evaluate((element) => new DOMMatrix(getComputedStyle(element).transform).a);
        await expect(bar).toHaveAttribute("aria-hidden", "true");
        if (!(await hasScrollTimelines(page))) {
            // Shown only where it can move.
            await expect(bar).toBeHidden();
            return;
        }
        expect(await scale()).toBe(0);
        await page.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight));
        await expect.poll(scale).toBeGreaterThan(0.99);
    });

    test("the catalog's groups arrive inside its own scroll area", async ({ page }) => {
        await gotoHydrated(page, "/components");
        const heading = page.getByRole("heading", { level: 2, name: "Organisms" });
        const group = page.locator("[data-zabi-reveal]", { has: heading });
        expect(await group.evaluate((element) => getComputedStyle(element).opacity)).toBe("0");
        await heading.evaluate((element) => element.scrollIntoView({ block: "center" }));
        await expect.poll(() => group.evaluate((element) => getComputedStyle(element).opacity)).toBe("1");
        // No bar there: the document itself does not scroll.
        await expect(page.locator(".m-progress")).toHaveCount(0);
    });

    test("the pointer moves the hero's satellites, and leaving puts them back", async ({ page }) => {
        await page.setViewportSize({ width: 1280, height: 1100 });
        await gotoHydrated(page, "/");
        const stage = page.getByTestId("hero-stage");
        const box = await stage.boundingBox();
        if (!box) throw new Error("The hero stage has no box.");

        await page.mouse.move(box.x + 20, box.y + 20);
        await page.mouse.move(box.x + box.width - 20, box.y + box.height - 20, { steps: 4 });
        await expect.poll(() => stage.evaluate((element) => element.style.getPropertyValue("--px"))).toMatch(/^0\.[5-9]/);

        await page.mouse.move(box.x - 60, box.y + 20);
        await expect.poll(() => stage.evaluate((element) => element.style.getPropertyValue("--px"))).toBe("0.000");
    });

    test("a navigation between pages cross-fades and lands", async ({ page }) => {
        await gotoHydrated(page, "/");
        await page.evaluate(() => {
            const counter = window as unknown as { transitions: number };
            counter.transitions = 0;
            const start = document.startViewTransition.bind(document);
            document.startViewTransition = ((update?: () => void | Promise<void>) => {
                counter.transitions += 1;
                return start(update);
            }) as typeof document.startViewTransition;
        });
        await page.getByRole("link", { name: "Read the setup guide" }).click();
        await expect(page).toHaveURL(/\/docs$/);
        await expect(page.getByRole("heading", { level: 1, name: "Get started" })).toBeVisible();
        expect(await page.evaluate(() => (window as unknown as { transitions: number }).transitions)).toBe(1);

        // The page that arrived is usable at once.
        await page.getByRole("link", { name: "Browse components" }).first().click();
        await expect(page).toHaveURL(/\/components$/);
        await expect(page.getByRole("heading", { level: 1, name: "Components" })).toBeVisible();
    });
});

test.describe("without scroll-driven animations", () => {
    // This browser has them, so the script is told it does not. The CSS half
    // still runs here; what is checked is the script's part: which blocks it
    // marks as waiting, and that it lets each one go when it is reached.
    test.beforeEach(async ({ page }) => {
        await page.addInitScript(() => {
            const supports = CSS.supports.bind(CSS);
            CSS.supports = ((...args: [string, string?]) =>
                String(args[0]).includes("animation-timeline")
                    ? false
                    : supports(...(args as [string]))) as typeof CSS.supports;
        });
    });

    /** Takes the scroll-driven reveals away, as a browser without them would have it. */
    const withoutScrollTimelines = (page: Page) =>
        page.addStyleTag({ content: "[data-zabi-reveal]:not([data-zabi-reveal-state]) { animation: none !important; }" });

    test("blocks below the fold wait, blocks on screen are left alone, and scrolling releases them", async ({
        page,
    }) => {
        await gotoHydrated(page, "/");
        await withoutScrollTimelines(page);
        const later = page.locator("[data-zabi-reveal]", {
            has: page.getByRole("heading", { name: "Running in three steps." }),
        });
        await expect(later).toHaveAttribute("data-zabi-reveal-state", "pending");
        await expect.poll(() => later.evaluate((element) => getComputedStyle(element).opacity)).toBe("0");
        // Nothing that has a pixel on the first screen is touched.
        expect(
            await page.evaluate(() =>
                [...document.querySelectorAll('[data-zabi-reveal-state="pending"]')].filter(
                    (element) => element.getBoundingClientRect().top < window.innerHeight,
                ).length,
            ),
        ).toBe(0);

        await later.evaluate((element) => element.scrollIntoView({ block: "center" }));
        await expect(later).not.toHaveAttribute("data-zabi-reveal-state", "pending");
        await expect.poll(() => later.evaluate((element) => getComputedStyle(element).opacity)).toBe("1");
    });

    test("a waiting block is shown as soon as something in it takes focus", async ({ page }) => {
        await gotoHydrated(page, "/");
        await withoutScrollTimelines(page);
        const link = page.getByRole("link", { name: "BottomSheet titleContent and showClose" });
        const tile = page.locator("li[data-zabi-reveal]", { has: link });
        await expect(tile).toHaveAttribute("data-zabi-reveal-state", "pending");
        await link.evaluate((element: HTMLElement) => element.focus({ preventScroll: true }));
        await expect(tile).not.toHaveAttribute("data-zabi-reveal-state", "pending");
    });

    test("with reduced motion nothing is ever marked as waiting", async ({ browser }) => {
        const context = await browser.newContext({ reducedMotion: "reduce" });
        const page = await context.newPage();
        await page.addInitScript(() => {
            CSS.supports = (() => false) as typeof CSS.supports;
        });
        await gotoHydrated(page, "/");
        await expect(page.locator("[data-zabi-reveal-state]")).toHaveCount(0);
        await context.close();
    });
});

test.describe("live components on the home page", () => {
    test("what the release added works in its tiles", async ({ page }) => {
        await gotoHydrated(page, "/");

        const toppings = page.getByRole("group", { name: "Toppings" });
        await toppings.scrollIntoViewIfNeeded();
        await toppings.getByRole("checkbox", { name: "Olives" }).check();
        await expect(page.getByText("[cheese, olives]")).toBeVisible();
        // `max={2}`: the ones that are not ticked cannot be.
        await expect(toppings.getByRole("checkbox", { name: "Ham" })).toBeDisabled();

        const checkout = page.getByRole("navigation", { name: "Sample checkout" });
        await expect(checkout.getByRole("link", { name: /Delivery/ })).toHaveAttribute("aria-current", "step");
        await expect(checkout.getByRole("link", { name: /Payment/ })).toHaveCount(0);
        // A step links to its own tile: the page is not left.
        await checkout.getByRole("link", { name: /Cart/ }).click();
        await expect(page).toHaveURL(/\/#added-stepper$/);
        await expect(checkout).toBeInViewport();

        await page.getByRole("button", { name: "Rename trip" }).click();
        const dialog = page.getByRole("dialog", { name: "Rename trip" });
        await dialog.getByRole("textbox", { name: "Name" }).fill("Porto");
        await dialog.getByRole("button", { name: "Done" }).click();
        await expect(dialog).toHaveCount(0);
        await expect(page.getByText("Trip name: Porto")).toBeVisible();
        await expect(page.getByRole("button", { name: "Rename trip" })).toBeFocused();

        // CommandPalette: loaded when its button is used, narrowed by typing, and a command run.
        const commands = page.getByRole("button", { name: "Open commands" });
        await commands.click();
        const palette = page.getByRole("dialog", { name: "Command palette" });
        const search = palette.getByRole("combobox", { name: "Search commands" });
        await expect(search).toBeFocused();
        await page.keyboard.type("share");
        await expect(palette.getByRole("option")).toHaveCount(1);
        await page.keyboard.press("Enter");
        await expect(palette).toHaveCount(0);
        await expect(page.getByText("Last command: Invite a traveller")).toBeVisible();
        await expect(commands).toBeFocused();
        // It was given no shortcut: the page keeps Control K.
        await page.keyboard.press("Control+k");
        await expect(palette).toHaveCount(0);
    });

    /*
     * Modal and CommandPalette are fetched when their button is first used.
     * A fetch that fails (the network dropped for a moment) was kept as the
     * answer: every later press awaited the same rejected promise and the
     * button did nothing until the page was reloaded.
     */
    for (const [name, file, button, dialog] of [
        ["Modal", "molecules/Modal.svelte", "Rename trip", "Rename trip"],
        ["CommandPalette", "molecules/CommandPalette.svelte", "Open commands", "Command palette"],
    ] as const) {
        test(`${name}: a fetch that failed is tried again at the next press`, async ({ page }) => {
            const errors: string[] = [];
            page.on("pageerror", (error) => errors.push(String(error)));
            let refused = 0;
            let refusing = true;
            await page.route(
                (url) => url.pathname.endsWith(file),
                (route) => {
                    if (!refusing) return route.continue();
                    refused += 1;
                    return route.abort("failed");
                },
            );
            await gotoHydrated(page, "/");
            const opener = page.getByRole("button", { name: button });
            await opener.scrollIntoViewIfNeeded();
            // The keyboard: focus starts the fetch, the press waits for it.
            const failed = page.waitForEvent("requestfailed", (request) => new URL(request.url()).pathname.endsWith(file));
            await opener.focus();
            await page.keyboard.press("Enter");
            await failed;
            expect(refused).toBeGreaterThan(0);
            // The page has heard of the failure too, not only the network: the import has rejected.
            await page.evaluate(() => new Promise((done) => setTimeout(done, 100)));
            await expect(page.getByRole("dialog", { name: dialog })).toHaveCount(0);

            refusing = false;
            await page.keyboard.press("Enter");
            await expect(page.getByRole("dialog", { name: dialog })).toBeVisible();
            // The refused fetch is not an error nobody caught.
            expect(errors).toEqual([]);
        });
    }

    test("the arrows of the tiles point the way the text reads", async ({ page }) => {
        await gotoHydrated(page, "/");
        const arrows = page.locator(".tile-link .arrow, .link-tile .arrow");
        expect(await arrows.count()).toBeGreaterThan(5);
        const read = () =>
            arrows.evaluateAll((all) => [...new Set(all.map((arrow) => getComputedStyle(arrow).scale))]);
        expect(await read()).toEqual(["none"]);
        await page.evaluate(() => document.documentElement.setAttribute("dir", "rtl"));
        // Mirrored: an arrow to the right points against a text that reads to the left.
        expect(await read()).toEqual(["-1 1"]);
        // Between the name and the arrow, on the side the arrow is on.
        const tile = page.locator(".tile-link").first();
        const gap = await tile.evaluate((link) => {
            const arrow = link.querySelector(".arrow")!.getBoundingClientRect();
            const range = document.createRange();
            range.selectNodeContents(link.firstChild!);
            const text = range.getBoundingClientRect();
            return text.left - arrow.right;
        });
        expect(gap).toBeCloseTo(8, 0);
        // On hover it moves on, the way it points.
        const linked = page.locator(".link-tile").first();
        await linked.scrollIntoViewIfNeeded();
        await linked.hover();
        await expect.poll(() => linked.locator(".arrow").evaluate((arrow) => getComputedStyle(arrow).translate)).toBe("-3px");
    });

    for (const width of [390, 1280]) {
        test(`what a tile opens is not covered by the tiles after it, ${width}px`, async ({ page }) => {
            await page.setViewportSize({ width, height: 800 });
            await gotoHydrated(page, "/");
            /** Whether a press in the middle of the control reaches it. */
            const reached = (control: Locator) =>
                control.evaluate((element) => {
                    const box = element.getBoundingClientRect();
                    const top = document.elementFromPoint(box.left + box.width / 2, box.top + box.height / 2);
                    return element === top || element.contains(top);
                });

            const opener = page.getByRole("button", { name: "Rename trip" });
            await opener.evaluate((element) => element.scrollIntoView({ block: "center" }));
            await opener.click();
            const rename = page.getByRole("dialog", { name: "Rename trip" });
            await expect(rename).toBeVisible();
            for (const control of [rename.getByRole("textbox", { name: "Name" }), rename.getByRole("button", { name: "Done" })]) {
                await expect.poll(() => reached(control)).toBe(true);
            }
            await page.keyboard.press("Escape");
            await expect(rename).toHaveCount(0);

            const field = page.getByRole("combobox", { name: "Expires" });
            await field.evaluate((element) => element.scrollIntoView({ block: "center" }));
            await field.click();
            const months = page.getByRole("dialog", { name: /Expires/ });
            await expect(months).toBeVisible();
            for (const name of [/^January 2026/, /^December 2026/]) {
                await expect.poll(() => reached(months.getByRole("button", { name }))).toBe(true);
            }
            await months.getByRole("button", { name: /^December 2026/ }).click();
            await expect(page.getByText("2026-12", { exact: true })).toBeVisible();
        });
    }

    test("the satellites are working controls", async ({ page }) => {
        await gotoHydrated(page, "/");
        const group = page.getByRole("group", { name: "More live components" });
        await expect(group.getByText("128")).toBeVisible();
        await group.getByText("Month", { exact: true }).click();
        await expect(group.getByRole("radio", { name: "Month" })).toBeChecked();
        await expect(group.getByText("512")).toBeVisible();
    });
});

test.describe("layout", () => {
    for (const width of [320, 390, 768, 1280, 1920]) {
        test(`motion does not widen the home page at ${width}px`, async ({ page }) => {
            await page.setViewportSize({ width, height: 800 });
            await gotoHydrated(page, "/");
            expect(await sidewaysOverflow(page), "at the top").toBe(0);
            // Half way and at the end: planes and rows are at other offsets there.
            for (const share of [0.15, 0.5, 1]) {
                await page.evaluate(
                    (part) => window.scrollTo(0, document.documentElement.scrollHeight * part),
                    share,
                );
                expect(await sidewaysOverflow(page), `scrolled to ${share * 100}%`).toBe(0);
            }
        });
    }

    test("the home page keeps one h1 and no heading level is skipped", async ({ page }) => {
        await gotoHydrated(page, "/");
        const levels = await page.evaluate(() =>
            [...document.querySelectorAll("main h1, main h2, main h3, main h4")].map((heading) =>
                Number(heading.tagName[1]),
            ),
        );
        expect(levels.filter((level) => level === 1)).toHaveLength(1);
        expect(levels[0]).toBe(1);
        for (let index = 1; index < levels.length; index += 1) {
            expect(levels[index] - levels[index - 1], `heading ${index}`).toBeLessThanOrEqual(1);
        }
    });
});
