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
