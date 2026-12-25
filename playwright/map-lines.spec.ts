import { expect, test, type Page } from "@playwright/test";

/** A browser on a machine without a graphics driver may have no WebGL2, which the map library draws with. */
const needsWebGL = async (page: Page) =>
    test.skip(!(await page.evaluate(() => !!document.createElement("canvas").getContext("webgl2"))), "No WebGL2 in this browser here.");

test("without WebGL the status is library-error", async ({ page }) => {
    await page.addInitScript(() => {
        const real = HTMLCanvasElement.prototype.getContext;
        HTMLCanvasElement.prototype.getContext = function (this: HTMLCanvasElement, kind: string, ...rest: unknown[]) {
            return kind.startsWith("webgl") ? null : (real as (...args: unknown[]) => unknown).call(this, kind, ...rest);
        } as typeof real;
    });
    await page.goto("/chaos-lab/map-lines");
    await expect(page.getByTestId("map-lines")).toHaveAttribute("data-status", "library-error");
});

/** What only the real map library shows: where the map stands once it has fitted markers and lines. */
test("the map opens on its lines, also over the date line, and later lines do not move it", async ({ page }) => {
    await page.goto("/chaos-lab/map-lines");
    await needsWebGL(page);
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

test("the first lines of an empty map leave it where a wheel, a drag or the app has put it", async ({ page }) => {
    await page.goto("/chaos-lab/map-lines");
    await needsWebGL(page);
    const at = (name: string) => page.getByTestId(`at-${name}`);
    const isReady = (name: string) => expect(page.getByTestId(`ready-${name}`)).toHaveText("ready");
    // By script, so that the pointer stays where it is.
    const firstLines = (name: string) => page.getByTestId(`change-${name}`).evaluate((button: HTMLElement) => button.click());
    const middle = async (name: string) => {
        const map = page.getByTestId(`map-${name}`);
        await map.scrollIntoViewIfNeeded();
        const box = (await map.boundingBox())!;
        return { x: box.x + box.width / 2, y: box.y + box.height / 2 };
    };
    const LINES = /^10\.50 50\.50 /;

    // One notch, and the lines before the library has begun to move.
    await isReady("wheel");
    const wheel = await middle("wheel");
    await page.mouse.move(wheel.x, wheel.y);
    await page.mouse.wheel(0, -120);
    await firstLines("wheel");
    await page.waitForTimeout(1000);
    await expect(at("wheel")).not.toHaveText(LINES);

    // In the middle of a drag.
    await isReady("drag");
    const drag = await middle("drag");
    await page.mouse.move(drag.x, drag.y);
    await page.mouse.down();
    await page.mouse.move(drag.x + 40, drag.y, { steps: 4 });
    await page.waitForTimeout(100);
    await firstLines("drag");
    await page.waitForTimeout(100);
    await page.mouse.move(drag.x + 80, drag.y, { steps: 4 });
    await page.mouse.up();
    await page.waitForTimeout(500);
    await expect(at("drag")).not.toHaveText(LINES);

    // The app's own jump in `onready`, on a map that is empty and on one that has lines.
    await isReady("app-empty");
    await firstLines("app-empty");
    await page.waitForTimeout(500);
    await expect(at("app-empty")).toHaveText("5.00 6.00 4.00");
    await expect(at("app-lines")).toHaveText("5.00 6.00 4.00");

    // A change of size is nobody's move.
    await isReady("resize");
    await page.getByRole("button", { name: "Narrower" }).click();
    await page.waitForTimeout(500);
    await firstLines("resize");
    await expect(at("resize")).toHaveText(LINES);
});
