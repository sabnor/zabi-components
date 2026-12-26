import { expect, test, type Page } from "@playwright/test";

import { gotoHydrated } from "./helpers/hydration";

/** What a phone app asks of its bars and rows that only a stylesheet and a layout can show. */
const LAB = "/chaos-lab/phone-bars";

test.describe("BottomTabBar corners", () => {
    const corners = (page: Page, id: string) =>
        page.getByTestId(`corners-${id}`).evaluate((group) =>
            [...group.querySelectorAll("nav")].map((nav) => {
                const radius = (element: Element | null) =>
                    element ? getComputedStyle(element).borderTopLeftRadius : null;
                return {
                    capsule: radius(nav.querySelector(".tabbar-capsule")),
                    link: radius(nav.querySelector("a")),
                    linkPill: radius(nav.querySelector("a > span")),
                    more: radius(nav.querySelector("button")),
                    morePill: radius(nav.querySelector("button > span")),
                    height: nav.getBoundingClientRect().height,
                };
            }),
        );

    test("are a pill in a 20px tab without a theme, and what the two properties say with one", async ({ page }) => {
        await page.setViewportSize({ width: 375, height: 740 });
        await gotoHydrated(page, LAB);
        const pill = await page.evaluate(() => {
            const probe = document.body.appendChild(document.createElement("div"));
            probe.style.borderRadius = "var(--radius-pill)";
            const value = getComputedStyle(probe).borderTopLeftRadius;
            probe.remove();
            return value;
        });
        const tab = (radius: string, inner: string) => ({
            link: radius,
            linkPill: inner,
            more: radius,
            morePill: inner,
        });
        const [docked, floating] = await corners(page, "default");
        expect(docked).toEqual({ capsule: null, ...tab("20px", pill), height: 64 });
        expect(floating).toEqual({ capsule: "28px", ...tab("20px", pill), height: 84 });

        const square = await corners(page, "square");
        expect(square[0]).toEqual({ capsule: null, ...tab("0px", "0px"), height: 64 });
        expect(square[1]).toEqual({ capsule: "0px", ...tab("0px", "0px"), height: 84 });

        const soft = await corners(page, "soft");
        expect(soft[0]).toEqual({ capsule: null, ...tab("10px", "6px"), height: 64 });
        expect(soft[1], "The capsule is the tab's corner plus the 8px around it").toEqual({
            capsule: "18px",
            ...tab("10px", "6px"),
            height: 84,
        });
    });
});

test.describe("BottomTabBar's active icon", () => {
    const colours = (page: Page, id: string) =>
        page.getByTestId(id).evaluate((group) =>
            [...group.querySelectorAll("a, button")].map((tab) => ({
                icon: getComputedStyle(tab.querySelector("svg")!).color,
                label: getComputedStyle(tab.querySelector(".tabbar-label")!).color,
            })),
        );
    const OWN = "rgb(180, 20, 90)";

    test("is the label's colour, or the one of its property, on a tab and on More", async ({ page }) => {
        await page.emulateMedia({ reducedMotion: "reduce" });
        await gotoHydrated(page, LAB);
        for (const active of [0, 3]) {
            if (active === 3) await page.getByTestId("icon-own").getByRole("button", { name: "More" }).click();
            await page.mouse.move(0, 0);
            const plain = await colours(page, "icon-default");
            const own = await colours(page, "icon-own");
            for (const [index, tab] of plain.entries()) {
                expect(tab.icon).toBe(tab.label);
                expect(own[index]).toEqual({ label: tab.label, icon: index === active ? OWN : tab.icon });
            }
        }
    });

    test("--duration-base: 0s on the bar stops the fade of the pill and of the tabs; without it they fade", async ({ page }) => {
        await gotoHydrated(page, LAB);
        /** The transitions that start in the bar when the choice moves to the second tab. */
        const running = (id: string) =>
            page.getByTestId(id).evaluate(async (group) => {
                const names: string[] = [];
                // A fade starts from what was drawn: a page that is slow to draw had both choices behind it by its first frame.
                const drawn = async () => {
                    for (let frame = 0; frame < 2; frame += 1) await new Promise(requestAnimationFrame);
                };
                await drawn();
                group.addEventListener("transitionrun", (event) => names.push((event as TransitionEvent).propertyName));
                group.querySelectorAll<HTMLElement>("a")[1].click();
                await drawn();
                await new Promise((resolve) => setTimeout(resolve, 400));
                group.querySelectorAll<HTMLElement>("a")[0].click();
                await drawn();
                await new Promise((resolve) => setTimeout(resolve, 400));
                return names;
            });
        expect(await running("icon-default")).toContain("background-color");
        expect(await running("icon-own")).toEqual([]);
        // And nothing in the tabs has a time of its own, but the count, which no choice changes.
        const times = await page.getByTestId("icon-own").evaluate((group) =>
            [...group.querySelectorAll("li, li *:not(.tabbar-badge)")].flatMap((element) =>
                ["", "::before", "::after"].map((pseudo) => getComputedStyle(element, pseudo || null).transitionDuration),
            ),
        );
        expect(new Set(times)).toEqual(new Set(["0s"]));
    });
});

test.describe("flush rows", () => {
    /** Where a list's text, its last piece and its divider start and end, beside the page's own text. */
    const edges = (page: Page, set: string, kind: string) =>
        page.getByTestId(`rows-${set}`).evaluate((section, name) => {
            const side = (element: Element) => {
                const rect = element.getBoundingClientRect();
                return { left: rect.left, right: rect.right };
            };
            const list = section.querySelector(`[data-testid="${name}"]`)!;
            const items = [...list.querySelectorAll("li")];
            const second = items[1];
            const row = second.firstElementChild!;
            const label = [...row.querySelectorAll("span")].find((span) => span.textContent === "Electricity")!;
            const last = row.querySelector("[data-list-row-actions]") ?? row.querySelector("svg") ?? label;
            const divider = getComputedStyle(second, "::before");
            const li = side(second);
            const rtl = getComputedStyle(second).direction === "rtl";
            return {
                text: side(section.querySelector('[data-testid="text"]')!),
                start: rtl ? side(label).right : side(label).left,
                end: rtl ? side(last).left : side(last).right,
                divider: {
                    left: li.left + parseFloat(divider.left),
                    right: li.right - parseFloat(divider.right),
                },
                height: row.getBoundingClientRect().height,
                corner: getComputedStyle(row).borderTopLeftRadius,
            };
        }, kind);

    for (const dir of ["ltr", "rtl"] as const) {
        test(`${dir}: the text, what ends the row and the divider line up with the page's text`, async ({ page }) => {
            await page.setViewportSize({ width: 375, height: 740 });
            await gotoHydrated(page, LAB);
            await page.evaluate((value) => (document.documentElement.dir = value), dir);
            for (const kind of ["links", "buttons", "plain", "actions"]) {
                const flush = await edges(page, "flush", kind);
                const start = dir === "rtl" ? flush.text.right : flush.text.left;
                const end = dir === "rtl" ? flush.text.left : flush.text.right;
                expect(flush.start, `${kind}: text`).toBeCloseTo(start, 1);
                expect(flush.end, `${kind}: end`).toBeCloseTo(end, 1);
                expect(flush.divider.left, `${kind}: divider`).toBeCloseTo(flush.text.left, 1);
                expect(flush.divider.right, `${kind}: divider`).toBeCloseTo(flush.text.right, 1);
                expect(flush.corner).toBe("0px");

                // The rows as they always were: a 1px edge and 16px (20px on the right) in, the same height.
                const plain = await edges(page, "default", kind);
                expect(Math.abs(plain.start - start), `${kind}: default`).toBeCloseTo(dir === "rtl" ? 21 : 17, 1);
                expect(plain.divider.left - plain.text.left).toBeCloseTo(16, 1);
                expect(flush.height, `${kind}: height`).toBeCloseTo(plain.height, 1);
            }
        });
    }

    test("the focus ring is whole in a box that clips what is outside it", async ({ page }) => {
        await page.setViewportSize({ width: 375, height: 740 });
        await gotoHydrated(page, LAB);
        const row = page.getByTestId("clipped").getByRole("link").last();
        await page.addStyleTag({ content: "* { transition: none !important; }" });
        await page.getByTestId("clipped").getByRole("link").first().focus();
        await page.keyboard.press("Tab");
        await expect(row).toBeFocused();
        const { shadow, ring } = await row.evaluate((el) => {
            const probe = el.ownerDocument.body.appendChild(document.createElement("i"));
            probe.style.color = getComputedStyle(el).getPropertyValue("--zabi-focus-ring-color");
            const ring = getComputedStyle(probe).color;
            probe.remove();
            return { ring, shadow: getComputedStyle(el).boxShadow };
        });
        expect(shadow).toContain(`${ring} 0px 0px 0px 2px inset`);
        expect(shadow, "Nothing is left to be cut off").not.toMatch(/0px 0px 0px [24]px(?! inset)/);

        await page.emulateMedia({ forcedColors: "active" });
        expect(await row.evaluate((el) => [getComputedStyle(el).outlineStyle, getComputedStyle(el).outlineOffset])).toEqual([
            "solid",
            "-2px",
        ]);
    });

    test("a hovered or focused row never widens the page", async ({ page }) => {
        await page.setViewportSize({ width: 320, height: 740 });
        await gotoHydrated(page, LAB);
        await page.locator("main").evaluate((main) => (main.style.padding = "0"));
        const row = page.getByTestId("rows-flush").getByTestId("links").getByRole("link").first();
        await row.hover();
        await row.focus();
        await page.waitForTimeout(400);
        const arrow = (await row.locator("svg").boundingBox())!;
        expect(arrow.x + arrow.width).toBeLessThanOrEqual(320);
    });
});

test.describe("AppBar with a back text", () => {
    const parts = (page: Page, id: string) =>
        page.getByTestId(`back-${id}`).evaluate((bar) => {
            const side = (element: Element) => {
                const { left, right, top, bottom, width, height } = element.getBoundingClientRect();
                return { left, right, top, bottom, width, height };
            };
            const text = bar.querySelector<HTMLElement>("[data-appbar-back-text]");
            return {
                bar: side(bar),
                back: side(bar.querySelector("[data-appbar-part='back']")!),
                arrow: side(bar.querySelector("[data-appbar-part='back'] svg")!),
                title: side(bar.querySelector("[data-appbar-part='title']")!),
                actions: side(bar.querySelector("[data-appbar-part='actions']")!),
                row: bar.querySelector(".appbar-row")!.getAttribute("data-title-row"),
                text: text && {
                    ...side(text),
                    cut: text.scrollWidth > text.clientWidth,
                    size: parseFloat(getComputedStyle(text).fontSize),
                    lines: Math.round(text.offsetHeight / parseFloat(getComputedStyle(text).lineHeight)),
                },
            };
        });

    for (const dir of ["ltr", "rtl"] as const) {
        for (const width of [320, 390]) {
            test(`${dir}, ${width}px: one line, the arrow where it was, the title never under 72px`, async ({ page }) => {
                await page.setViewportSize({ width, height: 740 });
                await gotoHydrated(page, LAB);
                await page.evaluate((value) => (document.documentElement.dir = value), dir);
                for (const scale of ["100%", "200%"]) {
                    await page.evaluate((value) => (document.documentElement.style.fontSize = value), scale);
                    await expect
                        .poll(async () => (await parts(page, "text")).text!.size)
                        .toBeCloseTo(scale === "100%" ? 16 : 20.8, 1);
                    const plain = await parts(page, "plain");
                    expect(plain.back.width).toBe(48);
                    expect(plain.back.height).toBe(48);
                    for (const id of ["text", "long"]) {
                        await expect.poll(async () => (await parts(page, id)).title.width).toBeGreaterThanOrEqual(72);
                        const at = await parts(page, id);
                        const where = `${id} at ${scale}`;
                        expect(at.arrow.left, where).toBeCloseTo(plain.arrow.left, 1);
                        expect(at.arrow.width, where).toBe(24);
                        expect(at.back.height, where).toBe(48);
                        expect(at.text!.lines, where).toBe(1);
                        expect(at.text!.width, where).toBeLessThanOrEqual(120);
                        // Back and the action stay on the first row, clear of each other.
                        expect(at.back.top, where).toBeCloseTo(at.actions.top, 0);
                        expect(
                            dir === "rtl" ? at.actions.right <= at.back.left : at.back.right <= at.actions.left,
                            where,
                        ).toBe(true);
                        if (at.row === "inline") expect(at.bar.height, where).toBe(56);
                    }
                    const long = await parts(page, "long");
                    expect(long.text!.cut).toBe(true);
                    expect(long.text!.width).toBeCloseTo(120, 0);
                    expect(
                        await page.getByTestId("back-long").evaluate((bar) => bar.scrollWidth <= bar.clientWidth),
                    ).toBe(true);
                }
            });
        }
    }
});
