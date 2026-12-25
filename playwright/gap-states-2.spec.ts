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
    test("loading does not move them under each other, or back", async ({ page }) => {
        await open(page, 360);
        await page.getByRole("button", { name: "Saving", exact: true }).click();
        const panel = page.getByRole("alertdialog");
        await expect(panel).toBeVisible();
        const read = () =>
            panel.evaluate((el) => {
                const footer = el.querySelector("footer")!;
                const [first, second] = [...footer.querySelectorAll("button")].map((b) => b.getBoundingClientRect());
                return { sameRow: second.top < first.bottom, inside: first.left >= el.getBoundingClientRect().left };
            });
        let tight = 0;
        for (let width = 280; width <= 360; width += 4) {
            await page.setViewportSize({ width, height: 800 });
            const before = await read();
            await page.keyboard.press("F2");
            await expect(panel.locator("[aria-busy=true]")).toBeVisible();
            expect(await read(), `${width}px`).toEqual({ ...before, inside: true });
            const room = await panel.evaluate((el) => {
                const footer = el.querySelector("footer")!;
                footer.style.flexWrap = "wrap";
                const [first, second] = [...footer.querySelectorAll("button")].map((b) => b.getBoundingClientRect());
                footer.style.flexWrap = "";
                return second.top < first.bottom;
            });
            if (before.sameRow && !room) tight++;
            await page.keyboard.press("F2");
            await expect(panel.locator("[aria-busy=true]")).toHaveCount(0);
            expect(await read(), `${width}px, after`).toEqual(before);
        }
        // The widths where the spinner does not fit are among them.
        expect(tight).toBeGreaterThan(0);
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

test.describe("PhotoGrid: the plate on the marked tile", () => {
    const read = (page: Page) =>
        page.locator("[data-photo-grid-marked]").evaluate((plate) => {
            const word = plate.firstElementChild!;
            const box = plate.getBoundingClientRect();
            const tile = plate.closest("li")!.getBoundingClientRect();
            return {
                cut: word.scrollWidth > word.clientWidth,
                size: parseFloat(getComputedStyle(plate).fontSize),
                height: box.height,
                end: Math.round(tile.right - box.right),
                top: Math.round(box.top - tile.top),
                share: (box.width * box.height) / (tile.width * tile.height),
            };
        });

    test("at the usual text size it is 12px on a plate of 24px", async ({ page }) => {
        await open(page, 360);
        expect(await read(page)).toMatchObject({ cut: false, size: 12, height: 24, end: 4, top: 4 });
    });
    for (const width of [320, 360, 390, 1280]) {
        test(`at 200% the word is whole and leaves the photo to be seen, ${width}px`, async ({ page }) => {
            await open(page, width, 200);
            const plate = await read(page);
            expect(plate).toMatchObject({ cut: false, end: 4, top: 4 });
            expect(plate.size).toBeGreaterThanOrEqual(12);
            expect(plate.share).toBeLessThan(0.25);
            await expect(page.getByRole("button", { name: /Cover/ })).toHaveCount(1);
        });
    }
});

/**
 * On a touch screen the switch has an invisible layer of 44px around its 40px,
 * centred (touch-targets.spec.ts holds that), so there the switch itself is 2px
 * wider inside than out. What holds everywhere is that the row around it is not.
 */
for (const touch of [false, true]) {
    test.describe(`Toggle, ${touch ? "touch" : "mouse"}`, () => {
        test.use({ hasTouch: touch, isMobile: touch });
        for (const width of [360, 390]) {
            test(`does not overflow sideways at ${width}px`, async ({ page }) => {
                await open(page, width);
                const sizes = await page
                    .getByTestId("toggles")
                    .getByRole("switch")
                    .evaluateAll((all) =>
                        all.map((el) => ({
                            control: el.scrollWidth - el.clientWidth,
                            row: el.parentElement!.scrollWidth - el.parentElement!.clientWidth,
                        })),
                    );
                expect(sizes).toEqual(Array(4).fill({ control: touch ? 2 : 0, row: 0 }));
            });
        }
    });
}

test("Button: an app can select the states that cannot be used, and give them an edge", async ({ page }) => {
    await open(page, 390);
    const edges = await page.getByTestId("edges").evaluate((host) => {
        const probe = document.createElement("i");
        probe.style.color = "var(--color-action-disabled-border)";
        host.append(probe);
        const token = getComputedStyle(probe).color;
        return [...host.querySelectorAll<HTMLElement>("button, a")].map((el) => ({
            matches: el.matches(":disabled, [aria-disabled=true]"),
            busy: el.matches("[aria-busy=true]"),
            edge: getComputedStyle(el).borderTopWidth === "1px" && getComputedStyle(el).borderTopColor === token,
        }));
    });
    expect(edges).toHaveLength(8);
    expect(edges.map((e) => e.matches)).toEqual(Array(8).fill(true));
    expect(edges.map((e) => e.busy)).toEqual([false, false, true, true, false, false, false, false]);
    // Asked for on every other one, and drawn on those only.
    expect(edges.map((e) => e.edge)).toEqual([true, false, true, false, true, false, true, false]);
});
