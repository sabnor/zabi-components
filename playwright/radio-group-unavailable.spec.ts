import { expect, test } from "@playwright/test";

import { gotoHydrated, holdScripts, waitForHydration } from "./helpers/hydration";

/** An unavailable option of RadioGroup: what a real browser does with a press, Space, Tab and hydration. */

const LAB = "/chaos-lab/radio-unavailable";

for (const kind of ["list", "tile"]) {
    test(`${kind}: a press and Space choose nothing, and the earlier choice stays`, async ({ page }) => {
        await gotoHydrated(page, LAB);
        const group = page.getByTestId(kind);
        const [post, courier, , collect] = await group.getByRole("radio").all();
        const unchanged = async () => {
            await expect(post).toBeChecked();
            await expect(courier).not.toBeChecked();
            await expect(group.locator("output")).toHaveText("post");
        };
        await group.getByText("Courier").click({ force: true });
        await unchanged();
        await courier.dispatchEvent("click");
        await unchanged();

        await post.focus();
        await page.keyboard.press("ArrowDown");
        await expect(courier).toBeFocused();
        await expect(courier).toHaveAccessibleDescription("Not on a Sunday");
        await unchanged();
        await page.keyboard.press("Space");
        await unchanged();
        await expect(courier).toBeFocused();

        await page.keyboard.press("ArrowDown");
        await expect(collect).toBeFocused();
        await expect(collect).toBeChecked();
        await expect(group.locator("output")).toHaveText("collect");
    });

    test(`${kind}: Tab leaves the group from the option, and comes back to the choice`, async ({ page }) => {
        await gotoHydrated(page, LAB);
        const radios = page.getByTestId(kind).getByRole("radio");
        await radios.first().focus();
        await page.keyboard.press("ArrowDown");
        await expect(radios.nth(1)).toBeFocused();
        await page.keyboard.press("Tab");
        await expect(kind === "list" ? page.getByTestId("tile").getByRole("radio").first() : page.getByRole("button", { name: "After" })).toBeFocused();
        await page.keyboard.press("Shift+Tab");
        await expect(radios.first()).toBeFocused();
    });

    test(`${kind}: the group is one Tab stop from the option, whichever side the choice is on`, async ({ page }) => {
        await gotoHydrated(page, LAB);
        const radios = page.getByTestId(kind).getByRole("radio");
        const inGroup = () => page.getByTestId(kind).evaluate((el) => el.contains(document.activeElement));
        // The choice is before it: Shift+Tab leaves.
        await radios.first().focus();
        await page.keyboard.press("ArrowDown");
        await expect(radios.nth(1)).toBeFocused();
        await page.keyboard.press("Shift+Tab");
        expect(await inGroup()).toBe(false);
        await page.keyboard.press("Tab");
        await expect(radios.first()).toBeFocused();
        // The choice is after it: Tab leaves.
        await page.keyboard.press("ArrowUp");
        await expect(radios.nth(3)).toBeChecked();
        await page.keyboard.press("ArrowUp");
        await expect(radios.nth(1)).toBeFocused();
        await page.keyboard.press("Tab");
        expect(await inGroup()).toBe(false);
        await page.keyboard.press("Shift+Tab");
        await expect(radios.nth(3)).toBeFocused();
    });

    test(`${kind}: hover changes nothing, and the reason is not dimmed`, async ({ page }) => {
        await gotoHydrated(page, LAB);
        const row = page.getByTestId(kind).locator("label").nth(1);
        const look = () => row.evaluate((el) => [getComputedStyle(el).backgroundColor, getComputedStyle(el.querySelector("input")!.parentElement!).borderColor]);
        const rest = await look();
        await row.hover();
        await page.waitForTimeout(400);
        expect(await look()).toEqual(rest);
        const opacity = (text: string) => row.getByText(text, { exact: true }).evaluate((el) => getComputedStyle(el).opacity);
        expect([await opacity("Courier"), await opacity("Not on a Sunday")]).toEqual(["0.5", "1"]);
    });
}

test("picked before the page hydrated, it is not taken as the choice", async ({ page }) => {
    const release = await holdScripts(page);
    await page.goto(LAB, { waitUntil: "commit" });
    const group = page.getByTestId("list");
    await group.getByText("Courier").click({ force: true });
    await expect(group.getByRole("radio").nth(1)).toBeChecked();
    await release();
    await waitForHydration(page);
    await expect(group.getByRole("radio").first()).toBeChecked();
    await expect(group.getByRole("radio").nth(1)).not.toBeChecked();
    await expect(group.locator("output")).toHaveText("post");
});
