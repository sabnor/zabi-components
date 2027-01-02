import { expect, test, type Page } from "@playwright/test";

import { gotoHydrated } from "./helpers/hydration";

/** ChipGroup's row on /chaos-lab/chip-group: the chosen chip comes into view when the choice changes. */

test.use({ viewport: { width: 400, height: 700 } });
test.beforeEach(async ({ page }) => gotoHydrated(page, "/chaos-lab/chip-group"));

const row = (page: Page, name: string) => page.locator(`[data-layout="row"][aria-label="${name}"]`);
const left = (page: Page, name: string) => row(page, name).evaluate((element) => element.scrollLeft);
const set = (page: Page, name: string) => page.getByRole("button", { name: `Set ${name}`, exact: true }).click();

/** How far the chip with this label is inside its row, at the side with least room. */
const room = (page: Page, name: string, chip: string) =>
    row(page, name).evaluate((element, label) => {
        const chips = [...element.querySelectorAll<HTMLElement>(".chip-edge")];
        const own = chips.find((one) => one.textContent!.trim() === label)!.getBoundingClientRect();
        const box = element.getBoundingClientRect();
        return Math.min(own.left - box.left, box.right - own.right);
    }, chip);

const settled = async (page: Page, name: string) => {
    let before = NaN;
    await expect
        .poll(async () => {
            const now = await left(page, name);
            const same = now === before;
            before = now;
            return same;
        }, { intervals: [150] })
        .toBe(true);
    return before;
};

test("links, radios, checkboxes, a group in the row and right to left: the new choice comes into view, and the page stays", async ({ page }) => {
    for (const chip of ["Area 24", "Area 12", "Area 1"]) {
        await set(page, chip);
        for (const name of ["Links", "Right to left", "Radios", "Groups", "Below"]) {
            await settled(page, name);
            expect(await room(page, name, chip), `${name}: ${chip}`).toBeGreaterThanOrEqual(3);
        }
        expect(await page.evaluate(() => [scrollX, scrollY])).toEqual([0, 0]);
    }
    // Of several, the one that was just chosen; the first is far to the start.
    await set(page, "Area 12");
    await settled(page, "Boxes");
    await set(page, "Area 24");
    await settled(page, "Boxes");
    expect(await room(page, "Boxes", "Area 24")).toBeGreaterThanOrEqual(3);
    expect(await left(page, "Still")).toBe(0);
});

test("a press on a chip that is in view moves nothing; on one that is cut, it brings the rest", async ({ page }) => {
    const chips = row(page, "Links").getByRole("link");
    // Under the fade at the end, and whole: moving it would be moving what the person has just found.
    await row(page, "Links").evaluate((element) => {
        const chip = element.querySelectorAll<HTMLElement>("a")[5].getBoundingClientRect();
        element.scrollLeft += chip.right - element.getBoundingClientRect().right + 4;
    });
    const before = await settled(page, "Links");
    // By place: `click()` on a locator scrolls first.
    const whole = (await chips.nth(5).boundingBox())!;
    await page.mouse.click(whole.x + 10, whole.y + whole.height / 2);
    await expect(chips.nth(5)).toHaveAttribute("aria-current", "true");
    // The label turns semibold, which may take a pixel or two.
    expect(Math.abs((await settled(page, "Links")) - before)).toBeLessThanOrEqual(4);
    await row(page, "Links").evaluate((element) => {
        const chip = element.querySelectorAll<HTMLElement>("a")[7].getBoundingClientRect();
        element.scrollLeft += chip.left - element.getBoundingClientRect().right + 30;
    });
    await settled(page, "Links");
    const box = (await chips.nth(7).boundingBox())!;
    await page.mouse.click(box.x + 10, box.y + box.height / 2);
    await settled(page, "Links");
    expect(await room(page, "Links", "Area 8")).toBeGreaterThanOrEqual(3);
});

test("the arrow keys in a radio row keep the choice in view", async ({ page }) => {
    await row(page, "Radios").getByRole("radio").first().focus();
    for (let step = 0; step < 9; step += 1) await page.keyboard.press("ArrowRight");
    await settled(page, "Radios");
    expect(await room(page, "Radios", "Area 10")).toBeGreaterThanOrEqual(3);
});

test("a row that a person is scrolling is left to them, and follows the next choice", async ({ page }) => {
    const box = (await row(page, "Links").boundingBox())!;
    await page.mouse.move(box.x + 100, box.y + 15);
    await page.mouse.wheel(300, 0);
    await expect.poll(() => left(page, "Links")).toBeGreaterThan(50);
    // Chosen in the same task as a scroll that is still going on.
    await page.evaluate(() => {
        const element = document.querySelector('[aria-label="Links"]')!;
        element.dispatchEvent(new WheelEvent("wheel", { deltaX: 1, bubbles: true }));
        element.dispatchEvent(new Event("scroll"));
        [...document.querySelectorAll("button")].find((button) => button.textContent === "Set Area 24")!.click();
    });
    await settled(page, "Radios");
    expect(await room(page, "Radios", "Area 24")).toBeGreaterThanOrEqual(3);
    expect(await room(page, "Links", "Area 24")).toBeLessThan(0);
    await page.waitForTimeout(300);
    await set(page, "Area 1");
    await settled(page, "Links");
    expect(await room(page, "Links", "Area 1")).toBeGreaterThanOrEqual(3);
});

/** By where the row has been, not by how many places: a glide takes a quarter of a second, a few frames on a slow machine. */
test("it glides, and with reduced motion it is there at once", async ({ page }) => {
    const track = () =>
        page.evaluate(async () => {
            const element = document.querySelector('[aria-label="Links"]')!;
            const from = element.scrollLeft;
            const seen: number[] = [];
            [...document.querySelectorAll("button")].find((button) => button.textContent === "Set Area 24")!.click();
            for (let frame = 0; frame < 60; frame += 1) {
                await new Promise(requestAnimationFrame);
                seen.push(element.scrollLeft);
            }
            const to = element.scrollLeft;
            return { moved: to - from > 500, between: seen.filter((left) => left > from + 5 && left < to - 5).length };
        });
    const glide = await track();
    expect(glide.moved).toBe(true);
    expect(glide.between, "Seen on its way").toBeGreaterThan(0);
    await page.emulateMedia({ reducedMotion: "reduce" });
    await set(page, "Area 1");
    await settled(page, "Links");
    expect(await track()).toEqual({ moved: true, between: 0 });
});

test("chips drawn again with the same choice leave the row where it is, and with another they move it", async ({ page }) => {
    await set(page, "Area 12");
    await settled(page, "Drawn again");
    await row(page, "Drawn again").evaluate((element) => (element.scrollLeft = 0));
    await page.getByRole("button", { name: "Draw again", exact: true }).click();
    await page.waitForTimeout(300);
    expect(await settled(page, "Drawn again")).toBe(0);
    await page.getByRole("button", { name: "Draw again with Area 24" }).click();
    await settled(page, "Drawn again");
    expect(await room(page, "Drawn again", "Area 24")).toBeGreaterThanOrEqual(3);
});

test("a wheel that scrolls the page over the row is not scrolling the row: every choice after it is followed", async ({ page }) => {
    const box = (await row(page, "Links").boundingBox())!;
    await page.mouse.move(box.x + 100, box.y + 15);
    for (const chip of ["Area 24", "Area 1"]) {
        await page.mouse.wheel(0, 2);
        await page.evaluate(
            (label) => [...document.querySelectorAll("button")].find((button) => button.textContent === `Set ${label}`)!.click(),
            chip,
        );
        await page.waitForTimeout(200);
    }
    await settled(page, "Links");
    expect(await room(page, "Links", "Area 1")).toBeGreaterThanOrEqual(3);
});

test("under a finger the row waits until it lifts", async ({ browser }) => {
    const context = await browser.newContext({ viewport: { width: 400, height: 700 }, hasTouch: true });
    const page = await context.newPage();
    await gotoHydrated(page, "/chaos-lab/chip-group");
    const box = (await row(page, "Links").boundingBox())!;
    const touch = await context.newCDPSession(page);
    await touch.send("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: [{ x: box.x + 60, y: box.y + 15 }] });
    await page.evaluate(() => [...document.querySelectorAll("button")].find((button) => button.textContent === "Set Area 24")!.click());
    await settled(page, "Radios");
    expect(await left(page, "Links")).toBe(0);
    await touch.send("Input.dispatchTouchEvent", { type: "touchCancel", touchPoints: [] });
    await expect.poll(() => room(page, "Links", "Area 24")).toBeGreaterThanOrEqual(3);
    await context.close();
});

test("a chip that was taken out while chosen, and is put back chosen after another choice, is a new choice", async ({ page }) => {
    await set(page, "Area 24");
    await settled(page, "Shorter");
    const toggle = page.getByRole("button", { name: "Take out or put back Area 24" });
    await toggle.click();
    await set(page, "Area 1");
    await settled(page, "Shorter");
    // Chosen while it is out, so it comes back chosen.
    await set(page, "Area 24");
    expect(await settled(page, "Shorter")).toBe(0);
    await toggle.click();
    await settled(page, "Shorter");
    expect(await room(page, "Shorter", "Area 24")).toBeGreaterThanOrEqual(3);
});

test("a chosen chip that is disabled: Tab reaches the row, and a new choice still comes into view", async ({ page, browserName }) => {
    const chips = row(page, "First is closed").getByRole("radio");
    const before = page.getByRole("button", { name: "Before the closed one" });
    const checked = () => chips.evaluateAll((all) => all.flatMap((one, index) => ((one as HTMLInputElement).checked ? [index + 1] : [])));
    for (const chip of [24, 1, 12]) {
        await set(page, `Area ${chip}`);
        await settled(page, "First is closed");
        expect(await room(page, "First is closed", `Area ${chip}`), `Area ${chip}`).toBeGreaterThanOrEqual(3);
        expect(await checked()).toEqual([chip]);
    }
    await set(page, "Area 1");
    await settled(page, "First is closed");
    await before.focus();
    await page.keyboard.press("Tab");
    if (browserName === "firefox") {
        // Firefox stops at a box that scrolls first.
        expect(await page.evaluate(() => document.activeElement!.classList.contains("chip-row"))).toBe(true);
        await page.keyboard.press("Tab");
    }
    await expect(chips.nth(1)).toBeFocused();
    await page.keyboard.press("Space");
    expect(await checked()).toEqual([2]);
    await expect(row(page, "First is closed").locator('input[name="closed"][required]'), "Every chip is back in the group").toHaveCount(24);
    await set(page, "Area 24");
    await settled(page, "First is closed");
    expect(await room(page, "First is closed", "Area 24")).toBeGreaterThanOrEqual(3);
    expect(await checked()).toEqual([24]);
});

test.describe("on a touch screen", () => {
    test.use({ hasTouch: true, isMobile: true });

    test("the row has 8px of room for the chips' touch layer, and a margin or padding in class wins", async ({ page }) => {
        const space = (name: string) =>
            row(page, name).evaluate((element) => {
                const style = getComputedStyle(element);
                return [style.marginTop, style.marginBottom, style.paddingTop, style.paddingBottom];
            });
        expect(await space("Links")).toEqual(["-8px", "-8px", "8px", "8px"]);
        expect(await space("Own margin")).toEqual(["16px", "-8px", "8px", "8px"]);
        expect(await space("No room")).toEqual(["0px", "0px", "0px", "0px"]);
    });
});
