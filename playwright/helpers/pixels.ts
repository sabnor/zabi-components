import type { Locator, Page } from "@playwright/test";

/**
 * What an element looks like, counted in pixels.
 *
 * A computed colour is what the page asked for, not what was painted. With
 * forced colours on, Chromium paints a box in the page's background colour
 * behind every run of text (so text stays readable over a picture), unless the
 * element says `forced-color-adjust: none`. On a row filled with `Highlight`
 * whose text is `HighlightText`, that box hid the fill behind the text, and
 * where the two colours were the same the label was a solid box: the computed
 * colours were the right ones all along. So these checks read a screenshot.
 *
 * `textColourShares` takes a screenshot of the box around the element's text
 * (not of the element, which may be much wider than its text) and says which
 * part of the pixels has each of the colours named (`rgb(r, g, b)`, as
 * `paintedColour` gives them). The edge of a letter is a blend of two colours
 * and counts as neither.
 */
export async function textColourShares<Name extends string>(element: Locator, colours: Record<Name, string>): Promise<Record<Name, number>> {
    const clip = await element.evaluate((node) => {
        const range = document.createRange();
        range.selectNodeContents(node);
        const { x, y, width, height } = range.getBoundingClientRect();
        return { x, y, width, height };
    });
    const picture = (await element.page().screenshot({ clip, animations: "disabled" })).toString("base64");
    return element.page().evaluate(
        async ({ picture, colours }) => {
            const image = new Image();
            image.src = `data:image/png;base64,${picture}`;
            await image.decode();
            const canvas = document.createElement("canvas");
            canvas.width = image.naturalWidth;
            canvas.height = image.naturalHeight;
            const context = canvas.getContext("2d")!;
            context.drawImage(image, 0, 0);
            const { data } = context.getImageData(0, 0, canvas.width, canvas.height);
            const wanted = Object.entries(colours as Record<string, string>).map(([name, value]) => {
                const [r, g, b] = (value.match(/[\d.]+/g) ?? []).map(Number);
                return { name, r, g, b, count: 0 };
            });
            for (let at = 0; at < data.length; at += 4) {
                for (const colour of wanted) {
                    if (Math.abs(data[at] - colour.r) <= 2 && Math.abs(data[at + 1] - colour.g) <= 2 && Math.abs(data[at + 2] - colour.b) <= 2) {
                        colour.count += 1;
                    }
                }
            }
            const total = data.length / 4;
            return Object.fromEntries(wanted.map((colour) => [colour.name, colour.count / total]));
        },
        { picture, colours },
    ) as Promise<Record<Name, number>>;
}

/**
 * The colour a system colour is painted as on the page's background, as
 * `rgb(r, g, b)`. Chromium's `Highlight` is partly transparent, so what
 * `getComputedStyle` says for it is not what a screenshot holds: this paints
 * a square of it over `Canvas` and reads the square.
 */
export async function paintedColour(page: Page, name: string): Promise<string> {
    await page.evaluate((colour) => {
        const probe = document.createElement("div");
        probe.id = "zabi-painted-colour-probe";
        probe.style.cssText = `position:fixed;inset:0 auto auto 0;z-index:2147483647;width:16px;height:16px;forced-color-adjust:none;background:Canvas;`;
        const fill = document.createElement("div");
        fill.style.cssText = `width:16px;height:16px;forced-color-adjust:none;background:${colour};`;
        probe.append(fill);
        document.body.append(probe);
    }, name);
    const probe = page.locator("#zabi-painted-colour-probe");
    const picture = (await probe.screenshot({ animations: "disabled" })).toString("base64");
    await probe.evaluate((element) => element.remove());
    return page.evaluate(async (data) => {
        const image = new Image();
        image.src = `data:image/png;base64,${data}`;
        await image.decode();
        const canvas = document.createElement("canvas");
        canvas.width = image.naturalWidth;
        canvas.height = image.naturalHeight;
        const context = canvas.getContext("2d")!;
        context.drawImage(image, 0, 0);
        const [r, g, b] = context.getImageData(Math.floor(canvas.width / 2), Math.floor(canvas.height / 2), 1, 1).data;
        return `rgb(${r}, ${g}, ${b})`;
    }, picture);
}
