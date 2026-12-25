import { expect, test } from "@playwright/test";

/** What only the real map library shows: where the map stands once it has fitted markers and lines. */
test("the map opens on its lines, also over the date line, and later lines do not move it", async ({ page }) => {
    await page.goto("/chaos-lab/map-lines");
    const at = (name: string) => page.getByTestId(`at-${name}`);
    await expect(at("lines")).toHaveText(/^18\.05 59\.33 1\d\./);
    await expect(at("both")).toHaveText(/^18\.15 59\.33 9\./);
    await expect(at("past-180")).toHaveText(/^-?180\.00 -16\.51 5\./);
    await expect(at("split-at-180")).toHaveText(/^-?180\.00 -16\.51 5\./);
    await expect(at("one-point")).toHaveText("18.00 59.30 16.00");

    // The marker is drawn once, so the map has to stand on its side of the date line.
    const map = (await page.getByTestId("map-point-at-180").boundingBox())!;
    const island = (await page.getByRole("button", { name: "Island" }).boundingBox())!;
    expect(island.x).toBeGreaterThanOrEqual(map.x);
    expect(island.x + island.width).toBeLessThanOrEqual(map.x + map.width);

    const before = await at("lines").textContent();
    await page.getByTestId("change-lines").click();
    // The first lines of an empty map are fitted: by then the other map has had its time too.
    await page.getByTestId("change-nothing").click();
    await expect(at("nothing")).toHaveText(/^10\.50 50\.50 /);
    expect(await at("lines").textContent()).toBe(before);
});
