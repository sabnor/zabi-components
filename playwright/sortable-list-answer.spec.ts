import { expect, test, type Page } from "@playwright/test";

/**
 * SortableList moves that wait for an answer, and `row.moveTo`, in a real
 * browser: jsdom does not drop focus when a node moves and animates nothing.
 */

const button = (page: Page, name: string) => page.getByRole("button", { name, exact: true });
const handle = (page: Page, title: string) => button(page, `Reorder ${title}`);
const order = (page: Page) => page.getByTestId("order");
const status = (page: Page) => page.getByRole("status");
/** Without taking focus, as an answer from a server comes. */
const answer = (page: Page, how: "accept" | "refuse") =>
    page.getByTestId(how).evaluate((element: HTMLElement) => element.click());

test.beforeEach(async ({ page }) => {
    await page.goto("/chaos-lab/sortable-list");
    await expect(page.locator("main[data-hydrated]")).toBeAttached({ timeout: 30_000 });
});

test("a refused move goes back, animated, with focus on the handle all the way", async ({ page }) => {
    await handle(page, "Alpha").focus();
    await page.keyboard.press("End");
    await expect(order(page)).toHaveText("beta,gamma,delta,alpha");
    await expect(handle(page, "Alpha")).toBeFocused();
    await expect(page.locator("li[aria-busy='true']")).toHaveCount(1);
    await expect(status(page)).toHaveText("");

    // Held off, with focus kept.
    await page.keyboard.press("ArrowUp");
    // Playwright waits for a button that is aria-disabled; a finger does not.
    await button(page, "Move Gamma up").click({ force: true });
    await expect(order(page)).toHaveText("beta,gamma,delta,alpha");
    await handle(page, "Alpha").focus();

    await page.evaluate(() => {
        const animate = Element.prototype.animate;
        (window as unknown as { animated: number }).animated = 0;
        Element.prototype.animate = function (...input) {
            (window as unknown as { animated: number }).animated += 1;
            return animate.apply(this, input);
        };
    });
    await answer(page, "refuse");
    await expect(order(page)).toHaveText("alpha,beta,gamma,delta");
    await expect(status(page)).toHaveText("Alpha, move not saved, now at position 1 of 4");
    await expect(handle(page, "Alpha")).toBeFocused();
    await expect(page.locator("[aria-busy], li [aria-disabled]")).toHaveCount(0);
    expect(
        await page.evaluate(() => (window as unknown as { animated: number }).animated),
    ).toBe(4);
});

test("focus on another row's control survives the move back", async ({ page }) => {
    for (const title of ["Beta", "Gamma", "Delta"]) {
        await handle(page, "Alpha").focus();
        await page.keyboard.press("End");
        await expect(order(page)).toHaveText("beta,gamma,delta,alpha");
        await handle(page, title).focus();
        await answer(page, "refuse");
        await expect(order(page)).toHaveText("alpha,beta,gamma,delta");
        await expect(handle(page, title)).toBeFocused();
    }
});

test("a drag that is refused goes back, and none starts while one waits", async ({ page }) => {
    const drag = async (from: string, to: string) => {
        const start = (await handle(page, from).boundingBox())!;
        const end = (await handle(page, to).boundingBox())!;
        const x = start.x + start.width / 2;
        await page.mouse.move(x, start.y + start.height / 2);
        await page.mouse.down();
        await page.mouse.move(x, end.y + end.height, { steps: 8 });
    };
    await drag("Alpha", "Gamma");
    await page.mouse.up();
    await expect(order(page)).toHaveText("beta,gamma,alpha,delta");

    await drag("Beta", "Delta");
    await expect(page.locator("[data-dragging]")).toHaveCount(0);
    await page.mouse.up();
    await expect(order(page)).toHaveText("beta,gamma,alpha,delta");

    await answer(page, "refuse");
    await expect(order(page)).toHaveText("alpha,beta,gamma,delta");
});

test("moveTo from a button that is disabled in its new place leaves focus in the row", async ({ page }) => {
    await button(page, "Move Gamma to first").focus();
    await page.keyboard.press("Enter");
    await expect(order(page)).toHaveText("gamma,alpha,beta,delta");
    await expect(handle(page, "Gamma")).toBeFocused();
    await answer(page, "accept");
    await expect(status(page)).toHaveText("Gamma, moved to position 1 of 4");
    await expect(handle(page, "Gamma")).toBeFocused();
});

test("moveTo from a menu in the row leaves focus on the menu's button", async ({ page }) => {
    for (const title of ["Alpha", "Beta"]) {
        await button(page, `More for ${title}`).focus();
        await page.keyboard.press("Enter");
        await page.getByRole("menuitem", { name: "Move to last" }).focus();
        await page.keyboard.press("Enter");
        await expect(status(page)).toHaveText("");
        await expect(button(page, `More for ${title}`)).toBeFocused();
        await answer(page, "refuse");
        await expect(status(page)).toContainText("move not saved");
        await expect(button(page, `More for ${title}`)).toBeFocused();
        await page.reload();
        await expect(page.locator("main[data-hydrated]")).toBeAttached();
    }
});
