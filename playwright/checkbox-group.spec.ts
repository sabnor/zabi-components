import { expect, test, type Page } from "@playwright/test";

import { gotoHydrated, holdScripts, waitForHydration } from "./helpers/hydration";

/**
 * CheckboxGroup in a browser: what jsdom cannot show.
 *
 *   - Boxes ticked in the server markup, before the scripts arrive, are still
 *     ticked after hydration, are the bound value and are reported.
 *   - A group bound to `undefined` hydrates.
 *   - `required` holds a real form until one box is ticked, and the browser
 *     puts focus on a box of the group.
 *   - Tab and Space, with a real focus order.
 *   - On a touch screen each box is a 44px target, and the targets of two
 *     rows do not overlap.
 *   - The group's accessible name and description, from the browser's tree.
 *
 * The lab page is /chaos-lab/checkbox-group.
 */

const LAB = "/chaos-lab/checkbox-group";

const lab = (page: Page, name: string) => page.locator(`[data-lab="${name}"]`);
const value = (page: Page, name: string) => page.getByTestId(`${name}-value`);
const calls = (page: Page, name: string) => page.getByTestId(`${name}-calls`);

/** Opens the lab with its scripts held. The markup is there, and nothing answers yet. */
async function openUnhydrated(page: Page) {
    const release = await holdScripts(page);
    await page.goto(LAB, { waitUntil: "commit" });
    await expect(page.locator("main h1")).toBeVisible();
    expect(await page.evaluate(() => document.documentElement.dataset.zabiHydrated)).toBeUndefined();
    return async () => {
        await release();
        await waitForHydration(page);
    };
}

test.describe("CheckboxGroup: boxes ticked before hydration are kept", () => {
    test("two ticked in an empty group", async ({ page }) => {
        const hydrate = await openUnhydrated(page);
        const group = lab(page, "plain");
        await group.getByRole("checkbox", { name: "Wednesday" }).click();
        await group.getByRole("checkbox", { name: "Monday" }).click();
        await hydrate();

        await expect(group.getByRole("checkbox", { name: "Monday" })).toBeChecked();
        await expect(group.getByRole("checkbox", { name: "Wednesday" })).toBeChecked();
        await expect(group.getByRole("checkbox", { name: "Tuesday" })).not.toBeChecked();
        // Both are in the value; the order they were taken in is the order of the boxes.
        await expect(value(page, "plain")).toHaveText(/^(mon,wed|wed,mon)$/);
        // One report for each box that was adopted.
        await expect(calls(page, "plain")).toHaveText("2");
        // And it goes on working.
        await group.getByRole("checkbox", { name: "Monday" }).click();
        await expect(value(page, "plain")).toHaveText("wed");
        await expect(calls(page, "plain")).toHaveText("3");
    });

    test("one unticked and one ticked in a group the page came with", async ({ page }) => {
        const hydrate = await openUnhydrated(page);
        const group = lab(page, "preset");
        await expect(group.getByRole("checkbox", { name: "Tuesday" })).toBeChecked();
        await group.getByRole("checkbox", { name: "Tuesday" }).click();
        await group.getByRole("checkbox", { name: "Monday" }).click();
        await hydrate();

        await expect(group.getByRole("checkbox", { name: "Tuesday" })).not.toBeChecked();
        await expect(group.getByRole("checkbox", { name: "Monday" })).toBeChecked();
        await expect(value(page, "preset")).toHaveText("mon");
    });

    test("left alone, nothing is reported and nothing changes", async ({ page }) => {
        const hydrate = await openUnhydrated(page);
        await hydrate();
        await expect(calls(page, "plain")).toHaveText("0");
        await expect(calls(page, "preset")).toHaveText("0");
        await expect(value(page, "plain")).toHaveText("none");
        await expect(value(page, "preset")).toHaveText("tue");
    });

    test("a group bound to undefined hydrates, and its value is an empty array", async ({ page }) => {
        const errors: string[] = [];
        page.on("pageerror", (error) => errors.push(error.message));
        await gotoHydrated(page, LAB);
        await expect(value(page, "unset")).toHaveText("none");
        await page.getByTestId("alive").click();
        await expect(page.getByTestId("alive")).toHaveText("Pressed 1");
        await lab(page, "unset").getByRole("checkbox", { name: "Monday" }).click();
        await expect(value(page, "unset")).toHaveText("mon");
        expect(errors).toEqual([]);
    });
});

test.describe("CheckboxGroup: keyboard", () => {
    test("Tab goes to each box that is not disabled, and Space ticks it", async ({ page }) => {
        await gotoHydrated(page, LAB);
        const group = lab(page, "plain");
        await group.getByRole("checkbox", { name: "Monday" }).focus();
        await page.keyboard.press("Space");
        await page.keyboard.press("Tab");
        await expect(group.getByRole("checkbox", { name: "Tuesday" })).toBeFocused();
        await page.keyboard.press("Tab");
        await expect(group.getByRole("checkbox", { name: "Wednesday" })).toBeFocused();
        await page.keyboard.press("Space");
        await expect(value(page, "plain")).toHaveText("mon,wed");
        // An arrow neither moves nor ticks.
        await page.keyboard.press("ArrowUp");
        await expect(group.getByRole("checkbox", { name: "Wednesday" })).toBeFocused();
        await expect(value(page, "plain")).toHaveText("mon,wed");
        // Thursday is disabled: the next stop is outside the group.
        await page.keyboard.press("Tab");
        await expect(group.getByRole("checkbox")).not.toBeFocused();
        await expect(lab(page, "preset").getByRole("checkbox", { name: "Monday" })).toBeFocused();
    });

    test("with max, the boxes that are not ticked leave the Tab order at the limit", async ({ page }) => {
        await gotoHydrated(page, LAB);
        const group = lab(page, "limited");
        await group.getByRole("checkbox", { name: "Monday" }).click();
        await group.getByRole("checkbox", { name: "Tuesday" }).click();
        await expect(group.getByRole("checkbox", { name: "Wednesday" })).toBeDisabled();
        // Focus is still on the box that was ticked last.
        await expect(group.getByRole("checkbox", { name: "Tuesday" })).toBeFocused();
        await page.keyboard.press("Space");
        await expect(group.getByRole("checkbox", { name: "Wednesday" })).toBeEnabled();
        await expect(value(page, "limited")).toHaveText("mon");
    });
});

test.describe("CheckboxGroup: required in a form", () => {
    test("the form does not submit until a box is ticked, and any box will do", async ({ page }) => {
        await gotoHydrated(page, LAB);
        const form = lab(page, "needed");
        await form.getByRole("button", { name: "Save" }).click();
        await expect(page.getByTestId("needed-submits")).toHaveText("0");
        // The browser shows its message on a box of the group.
        await expect(form.getByRole("checkbox", { name: "Monday" })).toBeFocused();
        expect(await form.evaluate((element: HTMLFormElement) => element.checkValidity())).toBe(false);

        await form.getByRole("checkbox", { name: "Wednesday" }).click();
        expect(await form.evaluate((element: HTMLFormElement) => element.checkValidity())).toBe(true);
        await form.getByRole("button", { name: "Save" }).click();
        await expect(page.getByTestId("needed-submits")).toHaveText("1");

        await form.getByRole("button", { name: "Reset" }).click();
        await expect(page.getByTestId("needed-value")).toHaveText("none");
        await expect(form.getByRole("checkbox", { name: "Wednesday" })).not.toBeChecked();
        expect(await form.evaluate((element: HTMLFormElement) => element.checkValidity())).toBe(false);
    });
});

test.describe("CheckboxGroup: what assistive technology is given", () => {
    test("the group has its legend as its name and the hint and the error as its description", async ({ page }) => {
        await gotoHydrated(page, LAB);
        const group = page.getByRole("group", { name: "Wrong days" });
        await expect(group).toHaveAccessibleDescription("Any of them. Choose a day.");
        await expect(group.getByRole("alert")).toHaveText("Choose a day.");
        for (const box of await group.getByRole("checkbox").all()) {
            await expect(box).toHaveAttribute("aria-invalid", "true");
        }
        await expect(group.getByRole("checkbox", { name: "Tuesday" })).toHaveAccessibleDescription("Half day");
        await expect(page.getByRole("group", { name: "Days", exact: true })).toHaveAccessibleDescription("");
    });
});

test.describe("CheckboxGroup on a touch screen", () => {
    test.use({ viewport: { width: 360, height: 740 }, hasTouch: true, isMobile: true });

    test("each box is a 44px target, the targets do not overlap, and the page does not scroll sideways", async ({ page }) => {
        await gotoHydrated(page, LAB);
        const boxes = await lab(page, "plain").getByRole("checkbox").all();
        const targets = [];
        for (const box of boxes) targets.push((await box.boundingBox())!);
        for (const target of targets) {
            expect(Math.min(target.width, target.height)).toBeGreaterThanOrEqual(43.5);
        }
        for (let index = 1; index < targets.length; index += 1) {
            const above = targets[index - 1];
            expect(targets[index].y).toBeGreaterThanOrEqual(above.y + above.height - 0.5);
        }
        expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
        // A tap on the label text ticks the box.
        await lab(page, "plain").getByText("Wednesday").tap();
        await expect(value(page, "plain")).toHaveText("wed");
    });
});
