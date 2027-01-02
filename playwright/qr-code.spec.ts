import { expect, test, type Locator, type Page } from "@playwright/test";

import { gotoHydrated } from "./helpers/hydration";

/**
 * QrCode in a browser: the colours that are painted, in both themes, on a
 * brand block, in forced colours and in print, and the size of the box.
 *
 * Written against /chaos-lab/qr-code.
 */
const LAB = "/chaos-lab/qr-code";

/**
 * What is painted in the middle of each module, read from a screenshot:
 * the code as rows of "1" for black and "0" for white, and "?" for anything else.
 */
async function painted(page: Page, code: Locator): Promise<string[]> {
    await code.scrollIntoViewIfNeeded();
    const side = Number((await code.getAttribute("viewBox"))!.split(" ")[2]);
    const shot = (await code.screenshot()).toString("base64");
    return page.evaluate(
        async ([data, count]) => {
            const image = new Image();
            image.src = `data:image/png;base64,${data}`;
            await image.decode();
            const canvas = document.createElement("canvas");
            canvas.width = image.width;
            canvas.height = image.height;
            const context = canvas.getContext("2d")!;
            context.drawImage(image, 0, 0);
            const at = (index: number, length: number) => Math.floor(((index + 0.5) / count) * length);
            return Array.from({ length: count }, (_, row) =>
                Array.from({ length: count }, (_, column) => {
                    const [red, green, blue] = context.getImageData(at(column, image.width), at(row, image.height), 1, 1).data;
                    const sum = red + green + blue;
                    return sum === 0 ? "1" : sum === 765 ? "0" : "?";
                }).join(""),
            );
        },
        [shot, side] as const,
    );
}

/** The same rows, read from the path. */
async function drawn(code: Locator): Promise<string[]> {
    const side = Number((await code.getAttribute("viewBox"))!.split(" ")[2]);
    const d = (await code.locator("path").getAttribute("d"))!;
    const rows = Array.from({ length: side }, () => Array<string>(side).fill("0"));
    for (const [, x, y, width] of d.matchAll(/M(\d+) (\d+)h(\d+)/g)) {
        rows[Number(y)].fill("1", Number(x), Number(x) + Number(width));
    }
    return rows.map((row) => row.join(""));
}

async function expectBlackOnWhite(page: Page): Promise<void> {
    for (const id of ["md", "on-brand"]) {
        const code = page.getByTestId(id);
        expect(await painted(page, code), id).toEqual(await drawn(code));
    }
}

for (const scheme of ["light", "dark"] as const) {
    test.describe(scheme, () => {
        test.beforeEach(async ({ page }) => {
            await page.emulateMedia({ colorScheme: scheme });
            await page.addInitScript((theme) => localStorage.setItem("theme", theme), scheme);
            await gotoHydrated(page, LAB);
            await expect
                .poll(() => page.evaluate(() => document.documentElement.classList.contains("dark")))
                .toBe(scheme === "dark");
        });

        test("black on white, margin included, on the page and in a brand block", async ({ page }) => {
            await expectBlackOnWhite(page);
        });

        test("the same in forced colours", async ({ page }) => {
            await page.emulateMedia({ colorScheme: scheme, forcedColors: "active" });
            await expectBlackOnWhite(page);
        });

        test("the same in print", async ({ page }) => {
            await page.emulateMedia({ colorScheme: scheme, media: "print" });
            await expectBlackOnWhite(page);
        });
    });
}

test("square at 8, 12 and 16rem, never wider than its box, and not squeezed in a row", async ({ page }) => {
    await gotoHydrated(page, LAB);
    const box = async (id: string) => {
        const { width, height } = (await page.getByTestId(id).boundingBox())!;
        expect(Math.abs(width - height), id).toBeLessThan(0.5);
        return Math.round(width);
    };
    expect(await box("sm")).toBe(128);
    expect(await box("md")).toBe(192);
    expect(await box("lg")).toBe(256);
    expect(await box("narrow")).toBe(144);
    expect(await box("wide")).toBe(320);
    expect(await box("row")).toBe(192);
});

test("one named image in the accessibility tree, and nothing for a value that cannot be drawn", async ({ page }) => {
    await gotoHydrated(page, LAB);
    await expect(page.getByRole("img", { name: "Medium", exact: true })).toHaveCount(1);
    await expect(page.getByTestId("nothing").locator("svg")).toHaveCount(0);
});

test("the server's markup holds the whole code", async ({ page, request }) => {
    const html = await (await request.get(LAB)).text();
    await gotoHydrated(page, LAB);
    expect(html).toContain(`d="${await page.getByTestId("md").locator("path").getAttribute("d")}"`);
});
