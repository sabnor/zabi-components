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
