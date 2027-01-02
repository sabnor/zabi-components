import { expect, test, type Locator, type Page } from "@playwright/test";

import { waitForHydration } from "./helpers/hydration";

/**
 * Stepper's vertical drawing and its steps that are links, in a browser:
 * where the markers, the descriptions and the lines are, right to left, a
 * 320px screen, enlarged text and the 44px target of a link under a finger.
 * jsdom has no layout, so none of this can be shown in the unit tests.
 */

const MIN_TARGET = 44;

const vertical = (page: Page) => page.getByTestId("stepper-demo-vertical");
const linked = (page: Page) => page.getByTestId("stepper-demo-links");
const steps = (host: Locator) => host.locator(".stepper-step");
const markers = (host: Locator) => host.locator(".stepper-marker");
const labels = (host: Locator) => host.locator(".stepper-label");
const descriptions = (host: Locator) => host.locator(".stepper-description");
const connectors = (host: Locator) => host.locator(".stepper-connector");

async function goto(page: Page) {
    await page.goto("/components/Stepper", { waitUntil: "domcontentloaded" });
    await waitForHydration(page);
}

async function boxes(locator: Locator) {
    return locator.evaluateAll((elements) =>
        elements.map((element) => {
            const { x, y, width, height } = element.getBoundingClientRect();
            return { x, y, width, height, right: x + width, bottom: y + height };
        }),
    );
}

/** Across the screen with a 16px gutter each side, as an app lays it out. */
async function inABox(element: Locator, width: string = "100vw") {
    await element.evaluate((node, boxWidth) => {
        const frame = document.createElement("div");
        frame.setAttribute("data-test-box", "");
        frame.style.cssText = `position:absolute;top:0;left:0;z-index:99999;box-sizing:border-box;width:${boxWidth};padding:16px;background:var(--color-card)`;
        frame.append(node);
        document.body.append(frame);
        window.scrollTo(0, 0);
    }, width);
}

/** Nothing drawn reaches outside the Stepper, and the page does not scroll sideways. */
async function expectContained(page: Page, host: Locator) {
    const worst = await host.evaluate((nav) => {
        const edge = nav.getBoundingClientRect();
        let most = 0;
        for (const element of nav.querySelectorAll<HTMLElement>(
            ".stepper-marker, .stepper-label, .stepper-description, .stepper-connector, .stepper-body",
        )) {
            const box = element.getBoundingClientRect();
            if (box.width === 0 && box.height === 0) continue;
            most = Math.max(most, edge.left - box.left, box.right - edge.right);
        }
        return most;
    });
    expect(worst, "nothing reaches outside the Stepper").toBeLessThanOrEqual(0.5);
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
    expect(overflow, "the page does not scroll sideways").toBeLessThanOrEqual(0);
}

/** The geometry of the column, the same whichever way the text runs. */
async function expectColumn(host: Locator, direction: "ltr" | "rtl") {
    const marker = await boxes(markers(host));
    const label = await boxes(labels(host));
    const description = await boxes(descriptions(host));
    const line = await boxes(connectors(host));
    expect(marker).toHaveLength(3);
    expect(line).toHaveLength(2);

    for (let index = 0; index < 3; index += 1) {
        // The markers are in one column, each under the one before.
        expect(Math.abs(marker[index].x - marker[0].x)).toBeLessThanOrEqual(0.5);
        if (index > 0) expect(marker[index].y).toBeGreaterThan(marker[index - 1].bottom);
        // The label is beside its marker, on the side the text runs to, and the description is under the label.
        if (direction === "ltr") expect(label[index].x).toBeGreaterThanOrEqual(marker[index].right);
        else expect(label[index].right).toBeLessThanOrEqual(marker[index].x);
        expect(description[index].y).toBeGreaterThanOrEqual(label[index].bottom - 0.5);
        if (direction === "ltr") expect(Math.abs(description[index].x - label[index].x)).toBeLessThanOrEqual(0.5);
        else expect(Math.abs(description[index].right - label[index].right)).toBeLessThanOrEqual(0.5);
        // A description belongs to its own step: it ends before the next marker begins.
        if (index < 2) expect(description[index].bottom).toBeLessThanOrEqual(marker[index + 1].y);
    }

    for (let index = 0; index < 2; index += 1) {
        // A line is upright, under the middle of its marker, and joins it to the next with a little air at each end.
        expect(line[index].height).toBeGreaterThanOrEqual(8);
        expect(line[index].width).toBeLessThanOrEqual(2.5);
        const middle = marker[index].x + marker[index].width / 2;
        expect(Math.abs(line[index].x + line[index].width / 2 - middle)).toBeLessThanOrEqual(1);
        expect(line[index].y).toBeGreaterThanOrEqual(marker[index].bottom);
        expect(line[index].y - marker[index].bottom).toBeLessThanOrEqual(8);
        expect(line[index].bottom).toBeLessThanOrEqual(marker[index + 1].y);
        expect(marker[index + 1].y - line[index].bottom).toBeLessThanOrEqual(8);
    }
}

test.describe("Stepper, vertical, on a desktop", () => {
    test.use({ viewport: { width: 1280, height: 900 } });

    test("the steps are a column: marker, label, description under it, and an upright line to the next", async ({ page }) => {
        await goto(page);
        const host = vertical(page);
        await expect(host).toHaveAttribute("data-orientation", "vertical");
        await expectColumn(host, "ltr");
        // The compact line is not shown, at any width.
        await expect(host.locator("[data-stepper-summary]")).toBeHidden();
    });

    test("the line is solid up to the current step and dashed after it", async ({ page }) => {
        await goto(page);
        const styles = await connectors(vertical(page)).evaluateAll((lines) =>
            lines.map((line) => {
                const style = getComputedStyle(line);
                return { start: !(style.maskImage.includes("linear-gradient") && style.maskRepeat === "round") ? style.borderInlineStartStyle : "dashed", top: style.borderTopStyle, width: style.borderInlineStartWidth };
            }),
        );
        expect(styles).toEqual([
            { start: "solid", top: "none", width: "2px" },
            { start: "dashed", top: "none", width: "2px" },
        ]);
    });

    test("right to left: the markers are at the right edge, the text to their left, the lines under the markers", async ({ page }) => {
        await goto(page);
        const host = vertical(page);
        await inABox(host, "400px");
        await host.evaluate((nav) => nav.setAttribute("dir", "rtl"));
        await expectColumn(host, "rtl");
        const edge = (await boxes(host))[0];
        const marker = (await boxes(markers(host)))[0];
        expect(Math.abs(marker.right - edge.right)).toBeLessThanOrEqual(0.5);
        await expectContained(page, host);
    });

    test("it stays a column however narrow or wide it is: no container query turns it compact", async ({ page }) => {
        await goto(page);
        const host = vertical(page);
        for (const width of ["200px", "480px", "1000px"]) {
            await inABox(host, width);
            await expectColumn(host, "ltr");
            await expect(host.locator("[data-stepper-summary]")).toBeHidden();
        }
    });

    test("forced colours: the lines are still there, solid and dashed", async ({ page }) => {
        await page.emulateMedia({ forcedColors: "active" });
        await goto(page);
        const lines = await connectors(vertical(page)).evaluateAll((nodes) =>
            nodes.map((node) => (!(getComputedStyle(node).maskImage.includes("linear-gradient") && getComputedStyle(node).maskRepeat === "round") ? getComputedStyle(node).borderInlineStartStyle : "dashed")),
        );
        expect(lines).toEqual(["solid", "dashed"]);
    });

    test("links with a mouse and the keyboard: Tab reaches the completed and the current step, and no other", async ({ page }) => {
        await goto(page);
        const host = linked(page);
        const links = host.getByRole("link");
        await expect(links).toHaveCount(2);
        await expect(links.nth(1)).toHaveAttribute("aria-current", "step");
        await expect(host.locator('[aria-current="step"]')).toHaveCount(1);
        // No control inside a control.
        expect(await host.locator("a a, a button, button a, button button").count()).toBe(0);

        await links.first().focus();
        await expect(links.first()).toBeFocused();
        await page.keyboard.press("Tab");
        await expect(links.nth(1)).toBeFocused();
        await page.keyboard.press("Tab");
        expect(await host.evaluate((nav) => nav.contains(document.activeElement))).toBe(false);

        // Enter follows the link: the address is the step's.
        await links.first().focus();
        await page.keyboard.press("Enter");
        await expect(page).toHaveURL(/#stepper-demo-cart$/);

        // The focus ring is drawn around the whole step.
        await links.first().focus();
        await page.keyboard.press("Shift+Tab");
        await page.keyboard.press("Tab");
        const ring = await links.first().evaluate((link) => getComputedStyle(link).boxShadow + getComputedStyle(link).outlineStyle);
        expect(ring).not.toBe("nonenone");
    });

    test("a link is at least 24px tall with a mouse; its label is underlined at rest, and heavier under the pointer", async ({ page }) => {
        await goto(page);
        const host = linked(page);
        const first = host.getByRole("link").first();
        expect((await boxes(first))[0].height).toBeGreaterThanOrEqual(24);
        const line = () =>
            first.locator(".stepper-label").evaluate((node) => {
                const style = getComputedStyle(node);
                return { line: style.textDecorationLine, thickness: style.textDecorationThickness };
            });
        // A link says that it is one without a pointer over it (a touch screen has no hover).
        expect(await line()).toEqual({ line: "underline", thickness: "1px" });
        // The marker is not underlined: the cue is on the words.
        expect(await first.locator(".stepper-marker").evaluate((node) => getComputedStyle(node).textDecorationLine)).toBe("none");
        await first.hover();
        expect(await line()).toEqual({ line: "underline", thickness: "2px" });
    });
});

for (const width of [320, 375]) {
    test.describe(`Stepper, vertical, on a phone, ${width}px, touch`, () => {
        test.use({ viewport: { width, height: 700 }, hasTouch: true, isMobile: true });

        test("the column fits the screen, with every word inside it", async ({ page }) => {
            await goto(page);
            const host = vertical(page);
            await inABox(host);
            await expectColumn(host, "ltr");
            await expectContained(page, host);
        });

        test("right to left fits too", async ({ page }) => {
            await goto(page);
            const host = vertical(page);
            await inABox(host);
            await host.evaluate((nav) => nav.setAttribute("dir", "rtl"));
            await expectColumn(host, "rtl");
            await expectContained(page, host);
        });

        test("with the text enlarged to 200%: nothing is cut off and nothing scrolls sideways", async ({ page }) => {
            await goto(page);
            const host = vertical(page);
            await inABox(host);
            await page.evaluate(() => (document.documentElement.style.fontSize = "200%"));
            await expectColumn(host, "ltr");
            // The docs page around the box is itself wider than the screen at 200%, so only the Stepper is measured.
            const worst = await host.evaluate((nav) => {
                const edge = nav.getBoundingClientRect();
                let most = 0;
                for (const element of nav.querySelectorAll<HTMLElement>(".stepper-label, .stepper-description")) {
                    const box = element.getBoundingClientRect();
                    most = Math.max(most, edge.left - box.left, box.right - edge.right);
                }
                return most;
            });
            expect(worst).toBeLessThanOrEqual(0.5);
        });

        test("every link is a target of 44px or more, and two targets do not overlap", async ({ page }) => {
            expect(await page.evaluate(() => matchMedia("(pointer: coarse)").matches)).toBe(true);
            await goto(page);
            const host = linked(page);
            await inABox(host);
            const targets = await boxes(host.getByRole("link"));
            expect(targets).toHaveLength(2);
            for (const target of targets) {
                expect(target.height).toBeGreaterThanOrEqual(MIN_TARGET);
                expect(target.width).toBeGreaterThanOrEqual(MIN_TARGET);
            }
            expect(targets[1].y).toBeGreaterThanOrEqual(targets[0].bottom);
            // The markers stay centred on their row, and the lines still join them.
            await expectColumn(host, "ltr");
            await expectContained(page, host);
        });

        test("a tap on a completed step goes to its page", async ({ page }) => {
            await goto(page);
            const host = linked(page);
            await inABox(host);
            await host.getByRole("link").first().tap();
            await expect(page).toHaveURL(/#stepper-demo-cart$/);
        });

        test("links in a row: 44px targets in the full and in the compact drawing", async ({ page }) => {
            await goto(page);
            const host = linked(page);
            await inABox(host);
            // The same steps as a row: on a phone the row is compact, and each link is a segment of the bar.
            await host.evaluate((nav) => nav.removeAttribute("data-orientation"));
            await host.evaluate((nav) => nav.setAttribute("data-layout", "compact"));
            for (const target of await boxes(host.getByRole("link"))) {
                expect(target.height).toBeGreaterThanOrEqual(MIN_TARGET);
                expect(target.width).toBeGreaterThanOrEqual(MIN_TARGET);
            }
        });
    });
}
