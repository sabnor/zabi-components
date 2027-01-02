import { expect, test, type Page } from "@playwright/test";

import { gotoHydrated } from "./helpers/hydration";

/** `unavailable` on a row of List and ListItem, on /chaos-lab/unavailable: F2 turns it off and on without moving focus. */

const LAB = "/chaos-lab/unavailable";
const rows = (page: Page) => page.getByTestId("rows");
const invoice = (page: Page) => rows(page).getByRole("button", { name: /^Invoice/ });
const gift = (page: Page) => rows(page).getByRole("link", { name: /^Gift card/ });
const split = (page: Page) => rows(page).getByRole("link", { name: /^Split/ });

test.beforeEach(async ({ page }) => {
    await gotoHydrated(page, LAB);
});

test("no press does anything while it is unavailable, and one does after", async ({ page }) => {
    for (const row of [invoice(page), gift(page), split(page)]) {
        await expect(row).toHaveAttribute("aria-disabled", "true");
        await row.click({ force: true });
        await row.focus();
        await page.keyboard.press("Enter");
        await page.keyboard.press("Space");
    }
    await expect(page.getByTestId("presses")).toHaveText("0");
    await expect(page).toHaveURL(new RegExp(`${LAB}$`));
    await page.keyboard.press("F2");
    await expect(invoice(page)).not.toHaveAttribute("aria-disabled");
    await invoice(page).click();
    await expect(page.getByTestId("presses")).toHaveText("1");
    await gift(page).click();
    await expect(page).toHaveURL(/#gone$/);
});

test("focus stays when it turns off and on, and Tab reaches the row and its reason; a disabled row is passed over", async ({ page }) => {
    for (const row of [invoice(page), gift(page), split(page)]) {
        await row.focus();
        for (const text of ["Turn on", "Turn off"]) {
            await page.keyboard.press("F2");
            await expect(page.getByTestId("toggle")).toHaveText(text);
            await expect(row).toBeFocused();
        }
    }
    await rows(page).getByRole("button", { name: /^Card/ }).focus();
    const reached: string[] = [];
    for (let i = 0; i < 4; i += 1) {
        await page.keyboard.press("Tab");
        reached.push(await page.evaluate(() => (document.activeElement as HTMLElement).innerText.replace(/\s+/g, " ").trim()));
    }
    expect(reached).toEqual(["Invoice From the second order", "Points You have none left", "Gift card Closed until Monday", "Split Needs two people 0 kr"]);
});

for (const scheme of ["light", "dark", "forced colours"] as const) {
    test(`the row does not light up, and its reason is not dimmed: ${scheme}`, async ({ page }) => {
        if (scheme === "dark") await page.evaluate(() => document.documentElement.classList.add("dark"));
        await page.emulateMedia({ reducedMotion: "reduce", forcedColors: scheme === "forced colours" ? "active" : "none" });
        const look = () => invoice(page).evaluate((row) => [getComputedStyle(row).backgroundColor, getComputedStyle(row).opacity, getComputedStyle(row).cursor].join(" | "));
        await page.mouse.move(1, 1);
        const rest = await look();
        expect(rest).toMatch(/\| 1 \| not-allowed$/);
        await invoice(page).hover();
        await page.mouse.down();
        await page.waitForTimeout(300);
        expect(await look()).toBe(rest);
        await page.mouse.up();
        const colour = (text: string) =>
            rows(page).getByText(text, { exact: true }).evaluate((element) => `${getComputedStyle(element).color} ${getComputedStyle(element).opacity}`);
        expect(await colour("From the second order")).toBe(await colour("Visa ending in 4242"));
        expect(await colour("Invoice")).not.toBe(await colour("Card"));
    });
}
