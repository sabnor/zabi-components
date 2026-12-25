import { expect, test, type Page } from "@playwright/test";

import { waitForHydration } from "./helpers/hydration";

/** What jsdom cannot show of G42, G44, G49, G58 and G59 in docs/GAPS.md. */

async function open(page: Page, width: number, percent = 100) {
    await page.setViewportSize({ width, height: 800 });
    await page.goto("/chaos-lab/gap-states-2", { waitUntil: "domcontentloaded" });
    await waitForHydration(page);
    await page.evaluate((size) => (document.documentElement.style.fontSize = `${size}%`), percent);
}

test.describe("ConfirmDialog buttons", () => {
    const boxes = async (page: Page, opener: string) => {
        await page.getByRole("button", { name: opener, exact: true }).click();
        const panel = page.getByRole("alertdialog");
        await expect(panel).toBeVisible();
        const cancel = panel.locator("[data-confirm-dialog-cancel]");
        await expect(cancel).toBeFocused();
        const read = () =>
            panel.evaluate((el) => {
                const footer = el.querySelector("footer")!;
                const [first, second] = [...footer.querySelectorAll("button")].map((b) => b.getBoundingClientRect());
                return {
                    stacked: second.top >= first.bottom,
                    sameRow: first.top === second.top,
                    inside: footer.scrollWidth <= footer.clientWidth,
                };
            });
        const result = await read();
        await page.keyboard.press("Tab");
        await expect(panel.locator("[data-confirm-dialog-confirm]")).toBeFocused();
        return result;
    };
    const side = { stacked: false, sameRow: true, inside: true };
    const stacked = { stacked: true, sameRow: false, inside: true };

    test("side by side where they fit", async ({ page }) => {
        await open(page, 360);
        expect(await boxes(page, "Short")).toEqual(side);
    });
    test("a long label stacks them on a phone", async ({ page }) => {
        await open(page, 360);
        expect(await boxes(page, "Long")).toEqual(stacked);
    });
    test("text at 200% stacks them", async ({ page }) => {
        await open(page, 360, 200);
        expect(await boxes(page, "Long")).toEqual(stacked);
    });
});

test("ListItem flush: the focus ring is over the picture at the start of the row", async ({ page }) => {
    await open(page, 390);
    const row = page.getByTestId("flush").getByRole("button");
    await row.focus();
    await page.keyboard.press("Shift+Tab");
    await page.keyboard.press("Tab");
    await expect(row).toBeFocused();
    // The colour of the row's own edge beside the picture and at the far end, from a screenshot.
    const shot = (await row.screenshot()).toString("base64");
    const [start, end, picture] = await page.evaluate(async (data) => {
        const image = new Image();
        image.src = `data:image/png;base64,${data}`;
        await image.decode();
        const canvas = document.createElement("canvas");
        canvas.width = image.width;
        canvas.height = image.height;
        const context = canvas.getContext("2d")!;
        context.drawImage(image, 0, 0);
        const middle = Math.round(image.height / 2);
        return [1, image.width - 1, 10].map((x) => [...context.getImageData(x - (x > 10 ? 0 : 1), middle, 1, 1).data].join());
    }, shot);
    expect(start).toBe(end);
    expect(picture).not.toBe(start);
});
