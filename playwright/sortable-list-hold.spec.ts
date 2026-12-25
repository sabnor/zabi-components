import { expect, test, type Page } from "@playwright/test";

import { mobileTouch } from "./helpers/browser";
import { gotoHydrated } from "./helpers/hydration";

/**
 * G34. A SortableList the app holds from outside with `unavailable`: focus
 * stays, nothing moves, and a drag that is under way ends. And the size of
 * its controls.
 */

const LAB = "/chaos-lab/sortable-list";
const button = (page: Page, name: string) => page.getByRole("button", { name, exact: true });
const handle = (page: Page, title: string) => button(page, `Reorder ${title}`);
const order = (page: Page) => page.getByTestId("order");
const status = (page: Page) => page.getByRole("status");
/** Without a pointer and without taking focus, as an app's own state changes. */
const toggleHold = (page: Page) => page.getByTestId("hold").evaluate((element: HTMLElement) => element.click());

async function centre(page: Page, title: string) {
    const box = (await handle(page, title).boundingBox())!;
    return { x: box.x + box.width / 2, y: box.y + box.height / 2, bottom: box.y + box.height };
}

for (const name of ["Reorder Beta", "Move Beta up", "Move Beta down"]) {
    test(`focus stays on "${name}" while the list is held, and it works again after`, async ({ page }) => {
        await gotoHydrated(page, `${LAB}?now`);
        await button(page, name).focus();
        await toggleHold(page);
        await expect(button(page, name)).toBeFocused();
        await expect(page.locator("li button[aria-disabled='true']")).toHaveCount(12);

        const key = name.startsWith("Reorder") ? "ArrowUp" : "Enter";
        await page.keyboard.press(key);
        await button(page, "Move Delta up").click({ force: true });
        await expect(order(page)).toHaveText("alpha,beta,gamma,delta");
        await expect(status(page)).toHaveText("");
        // Still in the Tab order.
        await handle(page, "Beta").focus();
        await page.keyboard.press("Tab");
        await page.keyboard.press("Shift+Tab");
        await expect(handle(page, "Beta")).toBeFocused();

        await button(page, name).focus();
        await toggleHold(page);
        await expect(button(page, name)).toBeFocused();
        await page.keyboard.press(key);
        await expect(status(page)).toContainText("Beta, moved to position");
    });
}

test("mouse: a list held in the middle of a drag ends it, and the release moves nothing", async ({ page }) => {
    await gotoHydrated(page, `${LAB}?now`);
    const [from, to] = [await centre(page, "Alpha"), await centre(page, "Gamma")];
    await page.mouse.move(from.x, from.y);
    await page.mouse.down();
    await page.mouse.move(from.x, to.bottom, { steps: 6 });
    await expect(page.locator("[data-dragging]")).toHaveCount(1);

    await toggleHold(page);
    await expect(page.locator("[data-dragging]")).toHaveCount(0);
    await expect(status(page)).toHaveText("Alpha, move cancelled, still at position 1 of 4");
    await expect(handle(page, "Alpha")).toBeFocused();
    expect(await page.locator("li").evaluateAll((rows) => rows.map((row) => row.style.transform).join(""))).toBe("");

    // Let go of before the pointer is: that drag stays over.
    await toggleHold(page);
    await page.mouse.move(from.x, to.bottom + 10, { steps: 3 });
    await expect(page.locator("[data-dragging]")).toHaveCount(0);
    await page.mouse.up();
    await expect(order(page)).toHaveText("alpha,beta,gamma,delta");
    await expect(page.getByTestId("moves")).toHaveText("0");

    // And a new one works, once the row has slid back.
    await expect.poll(() => page.locator("ul[aria-label='Queue']").evaluate((list) => list.getAnimations({ subtree: true }).length)).toBe(0);
    await page.mouse.move(from.x, from.y);
    await page.mouse.down();
    await page.mouse.move(from.x, to.bottom, { steps: 6 });
    await page.mouse.up();
    await expect(order(page)).toHaveText("beta,gamma,alpha,delta");
});

for (const reducedMotion of ["no-preference", "reduce"] as const) {
    test.describe(`motion: ${reducedMotion}`, () => {
        test.use({ contextOptions: { reducedMotion } });

        for (const how of ["disable", "lock"]) {
            test(`a drag ends when its row is disabled under it (${how})`, async ({ page }) => {
                await gotoHydrated(page, `${LAB}?now`);
                const [from, to] = [await centre(page, "Alpha"), await centre(page, "Gamma")];
                await page.mouse.move(from.x, from.y);
                await page.mouse.down();
                await page.mouse.move(from.x, to.bottom, { steps: 6 });
                await expect(page.locator("[data-dragging]")).toHaveCount(1);
                await page.getByTestId(how).evaluate((element: HTMLElement) => element.click());
                await expect(page.locator("[data-dragging]")).toHaveCount(0);
                await expect(status(page)).toHaveText("Alpha, move cancelled, still at position 1 of 4");
                await page.mouse.up();
                await expect(order(page)).toHaveText("alpha,beta,gamma,delta");
                await expect(page.getByTestId("moves")).toHaveText("0");
            });
        }

        test("another row disabled in the middle of a drag does not end it", async ({ page }) => {
            await gotoHydrated(page, `${LAB}?now`);
            const [from, to] = [await centre(page, "Beta"), await centre(page, "Delta")];
            await page.mouse.move(from.x, from.y);
            await page.mouse.down();
            await page.mouse.move(from.x, to.bottom, { steps: 6 });
            await page.getByTestId("lock").evaluate((element: HTMLElement) => element.click());
            await page.mouse.up();
            await expect(order(page)).toHaveText("alpha,gamma,delta,beta");
        });

        test("a drag begun while the rows still slide lands where it is dropped", async ({ page }) => {
            await gotoHydrated(page, `${LAB}?now`);
            const [from, to] = [await centre(page, "Alpha"), await centre(page, "Gamma")];
            // After Escape, and in the same task as it, so that the slide has only begun.
            await page.mouse.move(from.x, from.y);
            await page.mouse.down();
            await page.mouse.move(from.x, to.bottom, { steps: 6 });
            await page.keyboard.press("Escape");
            await page.mouse.up();
            await dragNow(page, "Alpha", to.bottom - from.y);
            await expect(order(page)).toHaveText("beta,gamma,alpha,delta");
            await expect.poll(() => page.locator("ul[aria-label='Queue']").evaluate((list) => list.getAnimations({ subtree: true }).length)).toBe(0);

            // After a move button: Gamma takes the first place, and is dragged down one.
            await button(page, "Move Gamma up").focus();
            await page.keyboard.press("Enter");
            await dragNow(page, "Gamma", 42);
            await expect(order(page)).toHaveText("beta,gamma,alpha,delta");
        });
    });
}

/** A whole drag of one row in one task, so it begins before the rows have slid any further. */
const dragNow = (page: Page, title: string, distance: number) =>
    handle(page, title).evaluate((grip, by) => {
        const y = 300;
        const send = (target: EventTarget, type: string, clientY: number) =>
            target.dispatchEvent(new PointerEvent(type, { pointerId: 7, pointerType: "touch", clientY, bubbles: true }));
        send(grip, "pointerdown", y);
        send(window, "pointermove", y + by);
        send(window, "pointerup", y + by);
    }, distance);

test("a press on the handle that is not a drag yet ends without a word", async ({ page }) => {
    await gotoHydrated(page, `${LAB}?now`);
    const [from, to] = [await centre(page, "Alpha"), await centre(page, "Gamma")];
    await page.mouse.move(from.x, from.y);
    await page.mouse.down();
    await toggleHold(page);
    await page.mouse.move(from.x, to.bottom, { steps: 6 });
    await expect(page.locator("[data-dragging]")).toHaveCount(0);
    await page.mouse.up();
    await expect(order(page)).toHaveText("alpha,beta,gamma,delta");
    await expect(status(page)).toHaveText("");
});

test.describe("touch", () => {
    test.use({ viewport: { width: 375, height: 700 }, hasTouch: true, isMobile: mobileTouch });

    test("a drag ends when the list is held, and none starts until it is let go", async ({ page }) => {
        await gotoHydrated(page, `${LAB}?now`);
        const client = await page.context().newCDPSession(page);
        const touch = (type: "touchStart" | "touchMove" | "touchEnd", x = 0, y = 0) =>
            client.send("Input.dispatchTouchEvent", { type, touchPoints: type === "touchEnd" ? [] : [{ x, y, id: 1 }] });
        const [from, to] = [await centre(page, "Alpha"), await centre(page, "Gamma")];
        const drag = async () => {
            await touch("touchStart", from.x, from.y);
            for (let step = 1; step <= 6; step += 1) await touch("touchMove", from.x, from.y + ((to.bottom - from.y) * step) / 6);
        };

        await drag();
        await expect(page.locator("[data-dragging]")).toHaveCount(1);
        await toggleHold(page);
        await expect(page.locator("[data-dragging]")).toHaveCount(0);
        await touch("touchEnd");
        await expect(status(page)).toHaveText("Alpha, move cancelled, still at position 1 of 4");

        await drag();
        await expect(page.locator("[data-dragging]")).toHaveCount(0);
        await touch("touchEnd");
        await expect(order(page)).toHaveText("alpha,beta,gamma,delta");

        await toggleHold(page);
        await drag();
        await touch("touchEnd");
        await expect(order(page)).toHaveText("beta,gamma,alpha,delta");
    });

    for (const [size, px] of [["", 44], ["&size=sm", 44], ["&size=md", 44], ["&size=lg", 48]] as const) {
        test(`the controls are ${px}px on a touch screen (${size || "no size"})`, async ({ page }) => {
            await page.setViewportSize({ width: 320, height: 700 });
            await gotoHydrated(page, `${LAB}?now${size}`);
            await expectSize(page, px);
            expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)).toBe(0);
        });
    }
});

async function expectSize(page: Page, px: number) {
    const boxes = await page
        .locator("[data-sortable-handle], [data-sortable-move]")
        .evaluateAll((all) => all.map((element) => element.getBoundingClientRect()).map(({ width, height }) => [width, height]));
    expect(boxes).toHaveLength(12);
    for (const box of boxes) expect(box).toEqual([px, px]);
}

for (const [size, px] of [["", 32], ["&size=sm", 32], ["&size=md", 40], ["&size=lg", 48]] as const) {
    test(`the controls are ${px}px with a mouse (${size || "no size"}), with a 32px first line on their centre`, async ({ page }) => {
        await gotoHydrated(page, `${LAB}?now${size}`);
        await expectSize(page, px);
        const offset = await page.locator("li:has([data-sortable-handle])").first().evaluate((row) => {
            const control = row.children[0].getBoundingClientRect();
            return control.top + control.height / 2 - row.children[1].getBoundingClientRect().top;
        });
        expect(offset).toBe(16);
    });
}
