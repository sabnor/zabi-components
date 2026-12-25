import { expect, test, type Page } from "@playwright/test";

import { gotoHydrated } from "./helpers/hydration";

/** `wrapLabels={false}` on SegmentedControl (/chaos-lab/segmented-one-line): what only a layout can show. */

const LAB = "/chaos-lab/segmented-one-line";

/** Per case: the lines of each label, the segments in each row, and whether anything reaches outside. */
const layout = (page: Page) =>
    page.evaluate(() =>
        Object.fromEntries(
            [...document.querySelectorAll<HTMLElement>("[data-case]")].map((box) => {
                const host = box.querySelector(".segmented")!.getBoundingClientRect();
                const labels = [...box.querySelectorAll(".segment-label")];
                const lines = labels.map((label) => {
                    const range = document.createRange();
                    range.selectNodeContents(label);
                    return new Set([...range.getClientRects()].map((rect) => Math.round(rect.top))).size;
                });
                const rows: Record<number, number> = {};
                const segments = [...box.querySelectorAll(".segment")].map((segment) => segment.getBoundingClientRect());
                for (const segment of segments) rows[Math.round(segment.top)] = (rows[Math.round(segment.top)] ?? 0) + 1;
                const inside = [...segments, ...labels.map((label) => label.getBoundingClientRect())].every(
                    (rect) => rect.left >= host.left - 0.5 && rect.right <= host.right + 0.5,
                ) && host.right <= box.getBoundingClientRect().right + 0.5;
                const text = labels.every((label) => {
                    const range = document.createRange();
                    range.selectNodeContents(label);
                    const own = label.closest(".segment")!.getBoundingClientRect();
                    return [...range.getClientRects()].every((rect) => rect.left >= own.left - 0.5 && rect.right <= own.right + 0.5);
                });
                return [box.dataset.case!, { lines, rows: Object.values(rows), inside: inside && text, widths: segments.map((s) => s.width) }];
            }),
        ),
    );

for (const [width, zoom] of [[320, 1], [360, 1], [390, 1], [800, 1], [320, 2], [390, 2]]) {
    test(`a short label stays on one line and nothing runs outside: ${width}px, text at ${zoom * 100}%`, async ({ page }) => {
        await page.setViewportSize({ width, height: 900 });
        await gotoHydrated(page, LAB);
        await page.evaluate((size) => (document.documentElement.style.fontSize = size), `${16 * zoom}px`);
        const cases = await layout(page);
        for (const [name, found] of Object.entries(cases)) {
            expect(found.inside, `${name} stays inside`).toBe(true);
            if (!name.startsWith("long")) expect(found.lines.every((count) => count === 1), `${name}: ${found.lines}`).toBe(true);
        }
        // "10 min" beside two long labels, too.
        expect(cases.long.lines[2]).toBe(1);
    });
}

test("360px: five short labels share one row, equally wide, at every size", async ({ page }) => {
    await page.setViewportSize({ width: 360, height: 900 });
    await gotoHydrated(page, LAB);
    const cases = await layout(page);
    for (const size of ["sm", "md", "lg"]) {
        const { rows, widths } = cases[`full-${size}`];
        expect(rows).toEqual([5]);
        expect(Math.max(...widths) - Math.min(...widths)).toBeLessThan(1);
    }
    // The control beside them, without the prop, wraps as it always did.
    const wraps = await page.locator("[data-wraps] .segment-label").last().evaluate((label) => label.getBoundingClientRect().height);
    expect(wraps).toBeGreaterThan(30);
});

test("the name is the label once, and the thumb follows a choice onto the second row", async ({ page }) => {
    await page.setViewportSize({ width: 320, height: 900 });
    await gotoHydrated(page, LAB);
    const box = page.locator('[data-case="full-md"]');
    const last = box.getByRole("radio").last();
    await expect(last).toHaveAccessibleName("60 min");
    await box.locator(".segment").last().click();
    await expect(last).toBeChecked();
    await expect(async () => {
        const [thumb, face] = await Promise.all([box.locator(".segment-indicator").boundingBox(), box.locator(".segment-face").last().boundingBox()]);
        expect(Math.abs(thumb!.y - face!.y) + Math.abs(thumb!.width - face!.width)).toBeLessThan(2);
    }).toPass();
});
