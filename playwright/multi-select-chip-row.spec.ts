import { expect, test } from "@playwright/test";

import { gotoHydrated } from "./helpers/hydration";

/**
 * MultiSelect: once its chips wrap, the text field goes on after the last chip
 * when there is room there. The chips used to be in a list that was one flex
 * item of the box: wrapped, that list took the whole width of the box, and the
 * field dropped to a third, empty row that could never be filled.
 *
 * The page is src/routes/chaos-lab/float-layer: five chips (Svelte, Tailwind
 * CSS, Vitest, Vite, SvelteKit) in a 430px box, as reported, and nine chips
 * in a 700px box.
 */

for (const { id, count } of [
    { id: "chip-row", count: 5 },
    { id: "chip-row-nine", count: 9 },
]) {
    test(`${count} chips: the text field shares the last chip row`, async ({ page }) => {
        await page.setViewportSize({ width: 1024, height: 900 });
        await gotoHydrated(page, "/chaos-lab/float-layer");
        const lab = page.getByTestId(id);
        const chips = lab.locator("[data-multi-select-chip]");
        await expect(chips).toHaveCount(count);

        const first = (await chips.first().boundingBox())!;
        const last = (await chips.last().boundingBox())!;
        const field = (await lab.getByRole("combobox").boundingBox())!;
        // More than one row of chips, or the case is not the one reported.
        expect(last.y).toBeGreaterThan(first.y + first.height / 2);

        // The field is in line with the last chip, after it, not on a row below.
        const middle = (box: { y: number; height: number }) => box.y + box.height / 2;
        expect(Math.abs(middle(field) - middle(last))).toBeLessThan(last.height / 2);
        expect(field.x).toBeGreaterThanOrEqual(last.x + last.width);
    });
}

test("the chips are still a named list, and the arrows still move between their buttons", async ({ page }) => {
    await page.setViewportSize({ width: 1024, height: 900 });
    await gotoHydrated(page, "/chaos-lab/float-layer");
    const lab = page.getByTestId("chip-row");
    const list = lab.getByRole("list", { name: "Chosen" });
    await expect(list.getByRole("listitem")).toHaveCount(5);
    await lab.getByRole("combobox").focus();
    await page.keyboard.press("ArrowLeft");
    await expect(lab.getByRole("button", { name: /SvelteKit/ })).toBeFocused();
    await page.keyboard.press("ArrowLeft");
    await expect(lab.getByRole("button", { name: /Vite$/ })).toBeFocused();
});

test("a field with too little room left on the last row still wraps to its own", async ({ page }) => {
    await page.setViewportSize({ width: 1024, height: 900 });
    await gotoHydrated(page, "/chaos-lab/float-layer");
    const lab = page.getByTestId("chip-row");
    // Narrows the box until the room after the last chip is under the field's
    // 4rem minimum, then says where the field went.
    const found = await lab.evaluate((element) => {
        const host = element as HTMLElement;
        const box = host.querySelector<HTMLElement>("[data-multi-select-box]")!;
        const chips = host.querySelectorAll<HTMLElement>("[data-multi-select-chip]");
        const input = host.querySelector<HTMLElement>("[role=combobox]")!;
        for (let width = 430; width >= 200; width -= 2) {
            host.style.width = `${width}px`;
            const inner = box.getBoundingClientRect();
            const padding = parseFloat(getComputedStyle(box).paddingRight) || 0;
            const last = chips[chips.length - 1].getBoundingClientRect();
            const room = inner.right - padding - last.right;
            if (room > 0 && room < 64) {
                const field = input.getBoundingClientRect();
                return { lastBottom: last.bottom, fieldTop: field.top, fieldWidth: field.width };
            }
        }
        return null;
    });
    expect(found, "Some width leaves less than 4rem after the last chip").not.toBeNull();
    expect(found!.fieldTop).toBeGreaterThanOrEqual(found!.lastBottom - 1);
    expect(found!.fieldWidth).toBeGreaterThanOrEqual(63);
});
