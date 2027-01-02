import { expect, test, type Page } from "@playwright/test";

import { gotoHydrated } from "./helpers/hydration";

/**
 * G33. A move changes the rows' places at once, so the second half of a double
 * tap lands on the neighbour's move button and would take the move back. It is
 * ignored; every other quick press still counts.
 */

const LAB = "/chaos-lab/sortable-list";
const button = (page: Page, name: string) => page.getByRole("button", { name, exact: true });
const order = (page: Page) => page.getByTestId("order");
const moves = (page: Page) => page.getByTestId("moves");

async function start(page: Page, query = "?now") {
    await gotoHydrated(page, `${LAB}${query}`);
    await page.evaluate(() => {
        const presses: number[] = ((window as unknown as { presses: number[] }).presses = []);
        window.addEventListener("click", (event) => presses.push(event.timeStamp), true);
    });
}
const presses = (page: Page) => page.evaluate(() => (window as unknown as { presses: number[] }).presses);

async function centre(page: Page, name: string) {
    const box = (await button(page, name).boundingBox())!;
    return { x: box.x + box.width / 2, y: box.y + box.height / 2 };
}

type Spot = { x: number; y: number };

/** Taps sent at their times, whether or not the page is done with the one before. */
async function tapEvery(page: Page, { x, y }: Spot, gap: number, count: number) {
    const cdp = await page.context().newCDPSession(page);
    const sent: Promise<unknown>[] = [];
    for (let i = 0; i < count; i += 1) {
        if (i) await new Promise((resolve) => setTimeout(resolve, gap));
        // The second lands a few pixels off, as a finger does.
        sent.push(cdp.send("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: [{ x: x + i * 2, y: y - i * 2 }] }));
        sent.push(cdp.send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] }));
    }
    await Promise.all(sent);
    await expect.poll(async () => (await presses(page)).length).toBe(count);
}
test.describe("touch", () => {
    test.use({ viewport: { width: 375, height: 812 }, hasTouch: true, isMobile: true });

    for (const [gap, query] of [
        [120, "?now"],
        [170, "?now"],
        [300, "?now"],
        [450, "?now"],
        [170, "?wait=60"],
        [300, "?wait=100"],
    ] as const) {
        test(`two taps ${gap}ms apart move the row once (${query}); a later one there counts`, async ({ page }) => {
            await start(page, query);
            const spot = await centre(page, "Move Gamma up");
            await tapEvery(page, spot, gap, 2);
            await page.waitForTimeout(700);
            await expect(order(page)).toHaveText("alpha,gamma,beta,delta");
            await expect(moves(page)).toHaveText("1");
            await expect(page.getByRole("status")).toHaveText("Gamma, moved to position 2 of 4");
            // The ignored tap has not taken focus either, or Enter would now move the neighbour.
            await expect(button(page, "Move Gamma up")).toBeFocused();

            await page.touchscreen.tap(spot.x, spot.y);
            await expect(order(page)).toHaveText("alpha,beta,gamma,delta");
        });
    }

    test("two taps on move down, and on a slow phone", async ({ page }) => {
        await start(page);
        const cdp = await page.context().newCDPSession(page);
        await cdp.send("Emulation.setCPUThrottlingRate", { rate: 6 });
        await tapEvery(page, await centre(page, "Move Beta down"), 170, 2);
        await page.waitForTimeout(300);
        await expect(order(page)).toHaveText("alpha,gamma,beta,delta");
    });

    test("a second tap that still hits the row, because it has not slid away yet, does not move it again", async ({ page }) => {
        await start(page);
        // A slow slide, so that the tap surely lands in the middle of it.
        await page.evaluate(() => {
            const animate = Element.prototype.animate;
            Element.prototype.animate = function (keyframes) {
                return animate.call(this, keyframes, { duration: 3000 });
            };
        });
        const spot = await centre(page, "Move Delta up");
        await tapEvery(page, spot, 150, 2);
        await page.waitForTimeout(100);
        await expect(order(page)).toHaveText("alpha,beta,delta,gamma");
        await expect(moves(page)).toHaveText("1");
        await expect(button(page, "Move Delta up")).toBeFocused();
    });

    test("a run of taps at one spot moves the row once, however long it goes on", async ({ page }) => {
        await start(page);
        await tapEvery(page, await centre(page, "Move Gamma up"), 200, 6);
        const times = await presses(page);
        expect(times[5] - times[0]).toBeGreaterThan(900);
        await expect(order(page)).toHaveText("alpha,gamma,beta,delta");
        await expect(moves(page)).toHaveText("1");
    });
});

test.describe("mouse", () => {
    // Without the slide the rows are in place at once, so presses can come faster than a hand sends them.
    test.use({ contextOptions: { reducedMotion: "reduce" } });

    async function press(page: Page, spot: Spot) {
        await page.mouse.move(spot.x, spot.y);
        await page.mouse.down();
        await page.mouse.up();
    }
    /** All the presses so far came within the time in which one could be ignored. */
    async function expectQuick(page: Page) {
        const times = await presses(page);
        expect(times.at(-1)! - times[0]).toBeLessThan(500);
    }

    test("a double click moves the row once", async ({ page }) => {
        await start(page);
        const spot = await centre(page, "Move Beta down");
        await page.mouse.dblclick(spot.x, spot.y);
        await page.waitForTimeout(100);
        await expect(order(page)).toHaveText("alpha,gamma,beta,delta");
        await expect(moves(page)).toHaveText("1");
    });

    test("quick presses that follow the row all count", async ({ page }) => {
        await start(page);
        const spots = [await centre(page, "Move Delta up"), await centre(page, "Move Gamma up"), await centre(page, "Move Beta up")];
        for (const spot of spots) await press(page, spot);
        await expect(order(page)).toHaveText("delta,alpha,beta,gamma");
        await expectQuick(page);
    });

    test("the row's own other button takes the move back at once", async ({ page }) => {
        await start(page);
        const [up, back] = [await centre(page, "Move Gamma up"), await centre(page, "Move Beta down")];
        await press(page, up);
        await press(page, back);
        await expect(order(page)).toHaveText("alpha,beta,gamma,delta");
        await expect(moves(page)).toHaveText("2");
        await expectQuick(page);
    });

    test("a quick press on a third row, or on the neighbour's other button, counts", async ({ page }) => {
        await start(page);
        let spots = [await centre(page, "Move Gamma up"), await centre(page, "Move Delta up")];
        for (const spot of spots) await press(page, spot);
        await expect(order(page)).toHaveText("alpha,gamma,delta,beta");
        await expectQuick(page);

        await start(page);
        spots = [await centre(page, "Move Beta up"), await centre(page, "Move Beta down")];
        for (const spot of spots) await press(page, spot);
        await expect(order(page)).toHaveText("beta,gamma,alpha,delta");
        await expectQuick(page);
    });

    test("after a refused move the neighbour is not guarded", async ({ page }) => {
        await start(page, "");
        const spot = await centre(page, "Move Gamma up");
        await press(page, spot);
        await page.getByTestId("refuse").evaluate((element: HTMLElement) => element.click());
        await press(page, spot);
        await expect(order(page)).toHaveText("alpha,gamma,beta,delta");
        await expect(moves(page)).toHaveText("2");
        await expectQuick(page);
    });

    test("Enter, and a click without a pointer, count at once after a press at the same spot", async ({ page }) => {
        await start(page);
        await press(page, await centre(page, "Move Gamma up"));
        await button(page, "Move Beta up").focus();
        await page.keyboard.press("Enter");
        await expect(order(page)).toHaveText("alpha,beta,gamma,delta");
        await expectQuick(page);

        await start(page);
        await press(page, await centre(page, "Move Gamma up"));
        await button(page, "Move Beta up").evaluate((element: HTMLElement) => element.click());
        await expect(order(page)).toHaveText("alpha,beta,gamma,delta");
        await expectQuick(page);
    });
});

for (const reducedMotion of ["no-preference", "reduce"] as const) {
    test.describe(`motion: ${reducedMotion}`, () => {
        test.use({ contextOptions: { reducedMotion } });

        test("two quick presses on a button that the pointer followed both count", async ({ page }) => {
            await start(page);
            const spots = [await centre(page, "Move Delta up"), await centre(page, "Move Gamma up")];
            await page.mouse.click(spots[0].x, spots[0].y);
            // The hand needs this long to get there; the row is still sliding.
            await page.waitForTimeout(90);
            await page.mouse.click(spots[1].x, spots[1].y);
            await expect(order(page)).toHaveText("alpha,delta,beta,gamma");
            await expect(moves(page)).toHaveText("2");
        });

        test("Enter held down moves the row to the end and leaves it there", async ({ page }) => {
            await start(page);
            await button(page, "Move Delta up").focus();
            for (let i = 0; i < 9; i += 1) await page.keyboard.down("Enter");
            await expect(order(page)).toHaveText("delta,alpha,beta,gamma");
            await expect(moves(page)).toHaveText("3");
            await expect(button(page, "Move Delta down")).toBeFocused();
            await page.keyboard.up("Enter");

            // A new press is meant for the button that has focus now.
            for (let i = 0; i < 9; i += 1) await page.keyboard.down("Enter");
            await expect(order(page)).toHaveText("alpha,beta,gamma,delta");
            await expect(moves(page)).toHaveText("6");
            await page.keyboard.up("Enter");
        });

        test("an arrow key held down on the handle moves the row to the end", async ({ page }) => {
            await start(page);
            await button(page, "Reorder Alpha").focus();
            for (let i = 0; i < 6; i += 1) await page.keyboard.down("ArrowDown");
            await page.keyboard.up("ArrowDown");
            await expect(order(page)).toHaveText("beta,gamma,delta,alpha");
            await expect(moves(page)).toHaveText("3");
        });
    });
}
