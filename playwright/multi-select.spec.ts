import { expect, test, type Locator, type Page } from "@playwright/test";

import { gotoHydrated } from "./helpers/hydration";
import { paintedColour, textColourShares } from "./helpers/pixels";

/**
 * MultiSelect in a real browser: what jsdom cannot be trusted for (the
 * browser's own form validation and reset, real focus, the accessibility tree,
 * touch input, forced colours, and the list not moving the page).
 *
 * The page is src/routes/chaos-lab/multi-select: six copies of the field, each
 * in its own form with its own state, buttons that change the values from
 * outside, and the values, the last submit and every `onchange` printed as
 * text, so nothing here needs a hook on `window`.
 */

test.use({ locale: "en-US" });

const lab = (page: Page, id: string) => page.getByTestId(id);
const field = (page: Page, id: string) => lab(page, id).getByRole("combobox");
const chips = (page: Page, id: string) => lab(page, id).locator("[data-multi-select-chip]");
const values = (page: Page, id: string) => lab(page, id).getByTestId(`${id}-values`);
const sent = (page: Page, id: string) => lab(page, id).getByTestId(`${id}-sent`);
const count = (page: Page, id: string) => lab(page, id).getByTestId(`${id}-count`);
const changes = (page: Page, id: string) => lab(page, id).getByTestId(`${id}-changes`);
const press = (page: Page, id: string, name: string) => lab(page, id).getByRole("button", { name, exact: true });
const live = (page: Page, id: string) => lab(page, id).locator("[data-multi-select-live]");

async function open(page: Page) {
    await gotoHydrated(page, "/chaos-lab/multi-select");
}

async function box(locator: Locator) {
    const rect = await locator.boundingBox();
    expect(rect, "The element must be laid out").not.toBeNull();
    return rect!;
}

test.describe("MultiSelect: keyboard", () => {
    test("typing filters, Enter toggles the first match, and the list stays open", async ({ page }) => {
        await open(page);
        const input = field(page, "plain");
        await input.click();
        await page.keyboard.type("up");
        const list = lab(page, "plain").getByRole("listbox");
        await expect(list.getByRole("option")).toHaveCount(1);
        await expect(list.getByRole("option", { name: "Uppsala" })).toBeVisible();
        await page.keyboard.press("Enter");
        await expect(values(page, "plain")).toHaveText("stockholm,malmo,uppsala");
        // The text has done its work, the list is whole again and still open.
        await expect(input).toHaveValue("");
        await expect(list.getByRole("option")).toHaveCount(7);
        await expect(input).toBeFocused();
    });

    test("the arrows, Home and End move over enabled options; Enter and Space toggle; Escape closes", async ({ page }) => {
        await open(page);
        const input = field(page, "required");
        await input.focus();
        await page.keyboard.press("ArrowDown");
        const list = lab(page, "required").getByRole("listbox");
        await expect(list).toBeVisible();
        await expect(input).toHaveAttribute("aria-expanded", "true");
        const active = () => input.getAttribute("aria-activedescendant");
        const idOf = async (name: string) => list.getByRole("option", { name }).getAttribute("id");

        expect(await active()).toBe(await idOf("Stockholm"));
        await page.keyboard.press("End");
        expect(await active()).toBe(await idOf("Umeå"));
        // Åre is disabled: the arrow up from Umeå goes past it.
        await page.keyboard.press("ArrowUp");
        expect(await active()).toBe(await idOf("Västerås"));
        await page.keyboard.press("Home");
        expect(await active()).toBe(await idOf("Stockholm"));

        await page.keyboard.press("Space");
        await expect(values(page, "required")).toHaveText("stockholm");
        await page.keyboard.press("ArrowDown");
        await page.keyboard.press("Enter");
        await expect(values(page, "required")).toHaveText("stockholm,goteborg");
        await expect(list.getByRole("option", { name: "Göteborg" })).toHaveAttribute("aria-selected", "true");

        await page.keyboard.press("Escape");
        await expect(list).toBeHidden();
        await expect(input).toHaveAttribute("aria-expanded", "false");
        await expect(input).toBeFocused();
    });

    test("Space is a space once there is text", async ({ page }) => {
        await open(page);
        const input = field(page, "required");
        await input.click();
        await page.keyboard.type("a b");
        await expect(input).toHaveValue("a b");
        await expect(lab(page, "required").getByText("No matches")).toBeVisible();
        await expect(values(page, "required")).toHaveText("-");
    });

    test("Backspace in an empty field takes off the last chip, and not while there is text", async ({ page }) => {
        await open(page);
        const input = field(page, "plain");
        await input.click();
        await page.keyboard.type("x");
        await page.keyboard.press("Backspace");
        await expect(values(page, "plain")).toHaveText("stockholm,malmo");
        await page.keyboard.press("Backspace");
        await expect(values(page, "plain")).toHaveText("stockholm");
        await expect(changes(page, "plain")).toHaveText("stockholm");
        await expect(input).toBeFocused();
        await expect(chips(page, "plain")).toHaveCount(1);
    });

    test("Enter with nothing highlighted sends the form", async ({ page }) => {
        await open(page);
        await field(page, "plain").focus();
        await page.keyboard.press("Enter");
        await expect(count(page, "plain")).toHaveText("1");
    });

    test("removing with the keyboard moves focus to the next chip's button, then the one before, then the field", async ({ page }) => {
        await open(page);
        await field(page, "plain").click();
        await page.keyboard.press("Escape");
        // Three chips: Stockholm, Malmö and one more.
        await page.keyboard.type("um");
        await page.keyboard.press("Enter");
        await expect(chips(page, "plain")).toHaveCount(3);

        await press(page, "plain", "Remove Stockholm").focus();
        await page.keyboard.press("Enter");
        await expect(press(page, "plain", "Remove Malmö")).toBeFocused();
        await page.keyboard.press("Enter");
        await expect(press(page, "plain", "Remove Umeå")).toBeFocused();
        await page.keyboard.press("Space");
        await expect(field(page, "plain")).toBeFocused();
        await expect(chips(page, "plain")).toHaveCount(0);
    });

    test("Tab leaves the field and closes the list", async ({ page }) => {
        await open(page);
        const input = field(page, "required");
        await input.click();
        await expect(lab(page, "required").getByRole("listbox")).toBeVisible();
        await page.keyboard.press("Tab");
        await expect(lab(page, "required").getByRole("listbox")).toBeHidden();
    });
});

test.describe("MultiSelect: chips on the keyboard", () => {
    test("the remove buttons are not Tab stops: Tab goes from the field before to the field and on", async ({ page }) => {
        await open(page);
        for (const name of ["Remove Stockholm", "Remove Malmö"]) {
            await expect(press(page, "plain", name)).toHaveAttribute("tabindex", "-1");
        }
        await page.getByRole("heading", { name: "Multi select lab" }).click();
        // From the top of the page, the first Tab stop in the plain lab is its text field.
        await field(page, "plain").focus();
        await page.keyboard.press("Shift+Tab");
        await expect(field(page, "plain")).not.toBeFocused();
        await expect(lab(page, "plain").locator("[data-multi-remove]:focus")).toHaveCount(0);
        await page.keyboard.press("Tab");
        await expect(field(page, "plain")).toBeFocused();
        await page.keyboard.press("Tab");
        await expect(lab(page, "plain").locator("[data-multi-remove]:focus")).toHaveCount(0);
    });

    test("Left from the start of the empty field enters the chips; Left and Right move; Right past the last returns", async ({ page }) => {
        await open(page);
        await field(page, "plain").click();
        await page.keyboard.press("ArrowLeft");
        await expect(press(page, "plain", "Remove Malmö")).toBeFocused();
        await page.keyboard.press("ArrowLeft");
        await expect(press(page, "plain", "Remove Stockholm")).toBeFocused();
        await page.keyboard.press("ArrowLeft");
        await expect(press(page, "plain", "Remove Stockholm")).toBeFocused();
        await page.keyboard.press("ArrowRight");
        await expect(press(page, "plain", "Remove Malmö")).toBeFocused();
        await page.keyboard.press("ArrowRight");
        await expect(field(page, "plain")).toBeFocused();
        await page.keyboard.press("ArrowLeft");
        await page.keyboard.press("Escape");
        await expect(field(page, "plain")).toBeFocused();
    });

    test("ArrowLeft with text in the field moves the caret and leaves the chips alone", async ({ page }) => {
        await open(page);
        await field(page, "plain").click();
        await page.keyboard.type("ab");
        await page.keyboard.press("ArrowLeft");
        await page.keyboard.press("ArrowLeft");
        await page.keyboard.press("ArrowLeft");
        await expect(field(page, "plain")).toBeFocused();
    });

    test("Delete and Backspace on a chip remove it and focus goes to the next chip, then the one before, then the field", async ({ page }) => {
        await open(page);
        await press(page, "plain", "Remove Stockholm").focus();
        await page.keyboard.press("Delete");
        await expect(values(page, "plain")).toHaveText("malmo");
        await expect(press(page, "plain", "Remove Malmö")).toBeFocused();
        await page.keyboard.press("Backspace");
        await expect(values(page, "plain")).toHaveText("-");
        await expect(field(page, "plain")).toBeFocused();
        await expect(live(page, "plain")).toHaveText("Malmö removed, None selected");
    });

    test("the right-to-left page enters the chips with Right", async ({ page }) => {
        await open(page);
        await page.evaluate(() => (document.documentElement.dir = "rtl"));
        await field(page, "plain").click();
        await page.keyboard.press("ArrowLeft");
        await expect(field(page, "plain")).toBeFocused();
        await page.keyboard.press("ArrowRight");
        await expect(lab(page, "plain").locator("[data-multi-remove]:focus")).toHaveCount(1);
    });

    test("Home and End move through the options while the list is open, and are left to the caret with Ctrl or Cmd, or when it is closed", async ({ page }) => {
        await open(page);
        const input = field(page, "required");
        // What the page's own listener sees after the component's: whether it cancelled the key.
        await page.evaluate(() => {
            const seen: string[] = [];
            (window as unknown as { __keys: string[] }).__keys = seen;
            document.addEventListener("keydown", (event) => {
                if (event.key === "Home" || event.key === "End") {
                    seen.push(`${event.ctrlKey ? "Ctrl+" : ""}${event.metaKey ? "Meta+" : ""}${event.key}:${event.defaultPrevented}`);
                }
            });
        });
        const keys = () => page.evaluate(() => (window as unknown as { __keys: string[] }).__keys);

        await input.click();
        await page.keyboard.press("ArrowDown");
        await page.keyboard.press("End");
        await expect(input).toHaveAttribute("aria-activedescendant", (await lab(page, "required").getByRole("option", { name: "Umeå" }).getAttribute("id"))!);
        await page.keyboard.press("Control+Home");
        await page.keyboard.press("Meta+End");
        await page.keyboard.press("Escape");
        await expect(lab(page, "required").getByRole("listbox")).toBeHidden();
        await page.keyboard.press("Home");
        await page.keyboard.press("End");
        expect(await keys()).toEqual([
            "End:true",
            "Ctrl+Home:false",
            "Meta+End:false",
            "Home:false",
            "End:false",
        ]);
    });

    test("the list closes when focus leaves the field, so it never stays over what is below", async ({ page }) => {
        await open(page);
        const list = lab(page, "plain").getByRole("listbox");
        await field(page, "plain").click();
        await expect(list).toBeVisible();
        await page.getByRole("heading", { name: "Multi select lab" }).click();
        await expect(list).toBeHidden();
        await field(page, "plain").click();
        await expect(list).toBeVisible();
        await page.keyboard.press("Tab");
        await expect(list).toBeHidden();
    });

    test("a fine pointer's remove button is at least 24px", async ({ page }) => {
        await open(page);
        const rect = await box(press(page, "plain", "Remove Stockholm"));
        expect(rect.width).toBeGreaterThanOrEqual(24);
        expect(rect.height).toBeGreaterThanOrEqual(24);
    });
});

test.describe("MultiSelect: names in the accessibility tree", () => {
    test("a combobox named by its label, a list of chips, buttons named after their chip", async ({ page }) => {
        await open(page);
        await expect(field(page, "plain")).toHaveAccessibleName("Cities");
        await expect(field(page, "plain")).toHaveAccessibleDescription("Choose the cities you visit.");
        await expect(lab(page, "plain").getByRole("list", { name: "Chosen" })).toBeVisible();
        await expect(press(page, "plain", "Remove Stockholm")).toBeVisible();
        await expect(press(page, "plain", "Remove Malmö")).toBeVisible();

        const snapshot = await lab(page, "plain").ariaSnapshot();
        expect(snapshot).toContain('combobox "Cities"');
        expect(snapshot).toContain('button "Remove Stockholm"');
    });

    test("a multiselectable listbox of options that say whether they are chosen or disabled", async ({ page }) => {
        await open(page);
        await field(page, "plain").click();
        const list = lab(page, "plain").getByRole("listbox", { name: "Cities" });
        await expect(list).toBeVisible();
        await expect(list).toHaveAttribute("aria-multiselectable", "true");
        await expect(list.getByRole("option", { name: "Stockholm", selected: true })).toBeVisible();
        await expect(list.getByRole("option", { name: "Göteborg", selected: false })).toBeVisible();
        await expect(list.getByRole("option", { name: "Åre" })).toHaveAttribute("aria-disabled", "true");
        await expect(field(page, "plain")).toHaveAttribute("aria-controls", (await list.getAttribute("id"))!);
    });

    test("the live region says nothing on focus, then names what was chosen or removed, then the matches", async ({ page }) => {
        await open(page);
        await expect(live(page, "plain")).toHaveText("");
        await field(page, "plain").click();
        await expect(live(page, "plain")).toHaveText("");
        await page.keyboard.press("Backspace");
        await expect(live(page, "plain")).toHaveText("Malmö removed, 1 selected");
        await page.keyboard.press("ArrowDown");
        await page.keyboard.press("Enter");
        await expect(live(page, "plain")).toHaveText("Stockholm removed, None selected");
        await page.keyboard.type("stock");
        // Said once typing has paused, not at each key.
        await expect(live(page, "plain")).toHaveText("1 result");
        await page.keyboard.press("Enter");
        await expect(live(page, "plain")).toHaveText("Stockholm selected, 1 selected");
        await page.keyboard.type("zzz");
        await expect(live(page, "plain")).toHaveText("No matches");
        await page.getByRole("heading", { name: "Multi select lab" }).click();
        await expect(live(page, "plain")).toHaveText("");
    });

    test("Swedish: the remove buttons, the list of chips and the count are in the app's words", async ({ page }) => {
        await open(page);
        await expect(press(page, "swedish", "Ta bort Göteborg")).toBeVisible();
        await expect(lab(page, "swedish").getByRole("list", { name: "Valda" })).toBeVisible();
        await field(page, "swedish").click();
        await page.keyboard.press("Backspace");
        await expect(live(page, "swedish")).toHaveText("Göteborg borttagen, Inget valt");
        await page.keyboard.press("ArrowDown");
        await page.keyboard.press("Enter");
        await expect(live(page, "swedish")).toHaveText("Stockholm vald, 1 vald");
        await page.keyboard.type("zzz");
        await expect(lab(page, "swedish").getByText("Inga träffar")).toBeVisible();
    });
});

test.describe("MultiSelect: forms", () => {
    test("submits one entry per value, in the order chosen", async ({ page }) => {
        await open(page);
        await field(page, "plain").click();
        const list = lab(page, "plain").getByRole("listbox");
        await list.getByRole("option", { name: "Göteborg" }).click();
        // The list stays open for the next choice, over the buttons below it: a person who is done closes it.
        await page.keyboard.press("Escape");
        await expect(list).toBeHidden();
        await press(page, "plain", "Send plain").click();
        await expect(count(page, "plain")).toHaveText("1");
        await expect(sent(page, "plain")).toHaveText("stockholm,malmo,goteborg");
    });

    test("required: a form with nothing chosen is held back by the browser, with the field's words", async ({ page }) => {
        await open(page);
        const input = field(page, "required");
        expect(
            await input.evaluate((el: HTMLInputElement) => ({
                invalid: el.matches(":invalid"),
                message: el.validationMessage,
            })),
        ).toEqual({ invalid: true, message: "Choose at least one option." });

        await press(page, "required", "Send required").click();
        await expect(count(page, "required")).toHaveText("0");
        await expect(lab(page, "required").getByRole("alert")).toHaveText("Choose at least one option.");
        await expect(input).toHaveAttribute("aria-invalid", "true");
        await expect(input).toBeFocused();

        await input.click();
        await page.keyboard.press("ArrowDown");
        await page.keyboard.press("Enter");
        await expect(lab(page, "required").getByRole("alert")).toHaveCount(0);
        expect(await input.evaluate((el: HTMLInputElement) => el.matches(":invalid"))).toBe(false);
        await page.keyboard.press("Escape");
        await expect(lab(page, "required").getByRole("listbox")).toBeHidden();
        await press(page, "required", "Send required").click();
        await expect(count(page, "required")).toHaveText("1");
        await expect(sent(page, "required")).toHaveText("stockholm");
    });

    test("a form reset puts back what the field was rendered with, and does not call onchange", async ({ page }) => {
        await open(page);
        await press(page, "plain", "Remove Stockholm").click();
        await field(page, "plain").click();
        await lab(page, "plain").getByRole("option", { name: "Umeå" }).click();
        await expect(values(page, "plain")).toHaveText("malmo,umea");
        await page.keyboard.press("Escape");
        await expect(lab(page, "plain").getByRole("listbox")).toBeHidden();
        const before = await changes(page, "plain").textContent();

        await press(page, "plain", "Reset plain").click();
        await expect(values(page, "plain")).toHaveText("stockholm,malmo");
        await expect(chips(page, "plain")).toHaveCount(2);
        await expect(lab(page, "plain").getByRole("listbox")).toBeHidden();
        await expect(changes(page, "plain")).toHaveText(before!);
        await press(page, "plain", "Send plain").click();
        await expect(sent(page, "plain")).toHaveText("stockholm,malmo");
    });

    test("a reset of a field that started empty empties it again", async ({ page }) => {
        await open(page);
        await field(page, "max").click();
        await page.keyboard.press("ArrowDown");
        await page.keyboard.press("Enter");
        await expect(values(page, "max")).toHaveText("stockholm");
        await page.keyboard.press("Escape");
        await expect(lab(page, "max").getByRole("listbox")).toBeHidden();
        await press(page, "max", "Reset max").click();
        await expect(values(page, "max")).toHaveText("-");
    });

    test("the app can change the choice from outside, and no onchange is called for it", async ({ page }) => {
        await open(page);
        await press(page, "plain", "Set plain from outside").click();
        await expect(values(page, "plain")).toHaveText("umea,uppsala");
        await expect(chips(page, "plain")).toHaveCount(2);
        await expect(changes(page, "plain")).toHaveText("none");
    });

    test("read only: shown and submitted, not changed; disabled: not submitted, not focusable", async ({ page }) => {
        await open(page);
        const readonly = field(page, "readonly");
        await readonly.click();
        await page.keyboard.press("ArrowDown");
        await expect(lab(page, "readonly").getByRole("listbox")).toBeHidden();
        await page.keyboard.press("Backspace");
        await expect(values(page, "readonly")).toHaveText("uppsala");
        await expect(lab(page, "readonly").getByRole("button", { name: /Remove/ })).toHaveCount(0);
        await press(page, "readonly", "Send readonly").click();
        await expect(sent(page, "readonly")).toHaveText("uppsala");

        await expect(field(page, "disabled")).toBeDisabled();
        await press(page, "disabled", "Send disabled").click();
        await expect(count(page, "disabled")).toHaveText("1");
        await expect(sent(page, "disabled")).toHaveText("");
    });
});

test.describe("MultiSelect: max", () => {
    test("a choice beyond max is refused with a message, and taking one off clears it", async ({ page }) => {
        await open(page);
        await field(page, "max").click();
        const list = lab(page, "max").getByRole("listbox");
        await list.getByRole("option", { name: "Stockholm" }).click();
        await list.getByRole("option", { name: "Göteborg" }).click();
        await expect(values(page, "max")).toHaveText("stockholm,goteborg");
        await expect(list.getByRole("option", { name: "Malmö" })).toHaveAttribute("aria-disabled", "true");

        // The option is aria-disabled, which Playwright waits on for ever unless forced; a person can still press it.
        await list.getByRole("option", { name: "Malmö" }).click({ force: true });
        await expect(values(page, "max")).toHaveText("stockholm,goteborg");
        await expect(lab(page, "max").getByText("Maximum reached: you can choose up to 2.")).toBeVisible();
        await expect(field(page, "max")).toHaveAccessibleDescription("Maximum reached: you can choose up to 2.");

        await list.getByRole("option", { name: "Göteborg" }).click();
        await expect(values(page, "max")).toHaveText("stockholm");
        await expect(lab(page, "max").getByText("Maximum reached: you can choose up to 2.")).toHaveCount(0);
    });
});

test.describe("MultiSelect: layout", () => {
    test("opening the list does not move the button below the field", async ({ page }) => {
        await open(page);
        const send = press(page, "plain", "Send plain");
        const before = await box(send);
        await field(page, "plain").click();
        await expect(lab(page, "plain").getByRole("listbox")).toBeVisible();
        const after = await box(send);
        expect(after.y).toBe(before.y);
        // The list hangs under the field, over the page.
        const popup = await box(lab(page, "plain").locator("[data-multi-select-popup]"));
        const fieldBox = await box(lab(page, "plain").locator("[data-multi-select-box]"));
        expect(popup.y).toBeGreaterThanOrEqual(fieldBox.y + fieldBox.height);
        expect(popup.width).toBeCloseTo(fieldBox.width, 0);
    });

    test("the field box wraps its chips onto more lines instead of overflowing", async ({ page }) => {
        await page.setViewportSize({ width: 320, height: 700 });
        await open(page);
        await press(page, "plain", "Set plain from outside").click();
        await field(page, "plain").click();
        await lab(page, "plain").getByRole("option", { name: "Göteborg" }).click();
        await lab(page, "plain").getByRole("option", { name: "Västerås" }).click();
        const fieldBox = await box(lab(page, "plain").locator("[data-multi-select-box]"));
        const overflow = await lab(page, "plain")
            .locator("[data-multi-select-box]")
            .evaluate((el) => el.scrollWidth - el.clientWidth);
        expect(overflow).toBeLessThanOrEqual(0);
        expect(fieldBox.width).toBeLessThanOrEqual(320);
    });
});

test.describe("MultiSelect: forced colours", () => {
    test.use({ colorScheme: "light" });

    test("the focused field and the chips keep an outline and an edge", async ({ page }) => {
        await page.emulateMedia({ forcedColors: "active" });
        await open(page);
        const input = field(page, "plain");
        await input.focus();
        await page.keyboard.press("Tab");
        await page.keyboard.press("Shift+Tab");
        const outline = await lab(page, "plain")
            .locator("[data-multi-select-box]")
            .evaluate((el) => {
                const style = getComputedStyle(el);
                return { style: style.outlineStyle, width: parseFloat(style.outlineWidth) };
            });
        expect(outline.style).not.toBe("none");
        expect(outline.width).toBeGreaterThan(0);
        const chipEdge = await chips(page, "plain")
            .first()
            .evaluate((el) => parseFloat(getComputedStyle(el).borderTopWidth));
        expect(chipEdge).toBeGreaterThan(0);
        await input.click();
        const highlighted = lab(page, "plain").getByRole("option", { name: "Stockholm" });
        await page.keyboard.press("ArrowDown");
        await expect(highlighted).toBeVisible();
    });

    test("the active option is Highlight with HighlightText, and the others keep the page's text colour", async ({ page }) => {
        await page.emulateMedia({ forcedColors: "active" });
        await open(page);
        expect(await page.evaluate(() => matchMedia("(forced-colors: active)").matches)).toBe(true);
        const input = field(page, "plain");
        await input.click();
        const list = lab(page, "plain").getByRole("listbox");
        await expect(list).toBeVisible();
        await page.keyboard.press("ArrowDown");
        const activeId = await input.getAttribute("aria-activedescendant");
        expect(activeId).toBeTruthy();

        // What the system colours are here, read from an element that asks for them by name.
        const system = await page.evaluate(() => {
            const probe = document.createElement("span");
            probe.style.forcedColorAdjust = "none";
            document.body.append(probe);
            const read = (name: string) => {
                probe.style.color = name;
                return getComputedStyle(probe).color;
            };
            const colours = { highlight: read("Highlight"), highlightText: read("HighlightText"), canvasText: read("CanvasText") };
            probe.remove();
            return colours;
        });
        expect(new Set(Object.values(system)).size).toBe(3);

        const colours = (option: Locator) =>
            option.evaluate((row) => ({
                background: getComputedStyle(row).backgroundColor,
                row: getComputedStyle(row).color,
                label: getComputedStyle(row.querySelector("span")!).color,
                // The tick of a chosen option is drawn with the row's colour.
                tick: row.querySelector("svg") ? getComputedStyle(row.querySelector("svg")!).color : null,
            }));

        const active = list.locator(`[id="${activeId}"]`);
        const activeColours = await colours(active);
        expect(activeColours).toMatchObject({ background: system.highlight, row: system.highlightText, label: system.highlightText });
        if (activeColours.tick !== null) expect(activeColours.tick).toBe(system.highlightText);

        const other = list.locator(`[role="option"]:not([id="${activeId}"])`).first();
        const otherColours = await colours(other);
        expect(otherColours).toMatchObject({ row: system.canvasText, label: system.canvasText });
        expect(otherColours.background).not.toBe(system.highlight);

        // The panel's edge is the text colour, so the list can be told from the page under it.
        const edge = await lab(page, "plain")
            .locator("[data-multi-select-option]")
            .first()
            .evaluate((row) => getComputedStyle(row.closest("ul")!.parentElement!).borderTopColor);
        expect(edge).toBe(system.canvasText);
    });

    test("the text of the active option is painted on the fill, not on a box of the page's colour", async ({ page }) => {
        await page.emulateMedia({ forcedColors: "active" });
        await open(page);
        // As they are painted: Chromium's Highlight is partly transparent.
        const system = { highlight: await paintedColour(page, "Highlight"), highlightText: await paintedColour(page, "HighlightText") };
        expect(system.highlight).not.toBe(system.highlightText);
        const input = field(page, "plain");
        await input.click();
        const list = lab(page, "plain").getByRole("listbox");
        await expect(list).toBeVisible();
        await page.keyboard.press("ArrowDown");
        const activeId = await input.getAttribute("aria-activedescendant");
        expect(activeId).toBeTruthy();
        const active = list.locator(`[id="${activeId}"]`);
        const label = active.locator("span").first();
        // The option opts out of the box Chromium paints behind text, and its label with it.
        expect(await active.evaluate((element) => getComputedStyle(element).forcedColorAdjust)).toBe("none");
        expect(await label.evaluate((element) => getComputedStyle(element).forcedColorAdjust)).toBe("none");
        // With that box, all of the label's box was the page's colour and none of it the fill.
        const shares = await textColourShares(label, system);
        expect(shares.highlight, JSON.stringify(shares)).toBeGreaterThan(0.5);
        expect(shares.highlightText, JSON.stringify(shares)).toBeGreaterThan(0.005);
        expect(shares.highlightText, JSON.stringify(shares)).toBeLessThan(0.4);

        const other = list.locator(`[role="option"]:not([id="${activeId}"])`).first();
        expect(await other.evaluate((element) => getComputedStyle(element).forcedColorAdjust)).toBe("auto");
        expect((await textColourShares(other.locator("span").first(), system)).highlight).toBe(0);
    });
});

test.describe("MultiSelect: touch", () => {
    test.use({ hasTouch: true, isMobile: true, viewport: { width: 375, height: 740 } });

    test("a tap opens the list, a tap toggles an option, a tap on a chip's button takes it off", async ({ page }) => {
        await open(page);
        await field(page, "plain").tap();
        const list = lab(page, "plain").getByRole("listbox");
        await expect(list).toBeVisible();
        await list.getByRole("option", { name: "Uppsala" }).tap();
        await expect(values(page, "plain")).toHaveText("stockholm,malmo,uppsala");
        // The list stays open for the next one.
        await expect(list).toBeVisible();
        await list.getByRole("option", { name: "Uppsala" }).tap();
        await expect(values(page, "plain")).toHaveText("stockholm,malmo");

        await press(page, "plain", "Remove Malmö").tap();
        await expect(values(page, "plain")).toHaveText("stockholm");
        await expect(changes(page, "plain")).toHaveText("stockholm+malmo+uppsala stockholm+malmo stockholm");
    });

    test("touch targets are at least 44px: the field, the options and each remove button", async ({ page }) => {
        await open(page);
        const fieldBox = await box(lab(page, "plain").locator("[data-multi-select-box]"));
        expect(fieldBox.height).toBeGreaterThanOrEqual(44);
        const remove = await box(press(page, "plain", "Remove Stockholm"));
        expect(remove.width).toBeGreaterThanOrEqual(44);
        expect(remove.height).toBeGreaterThanOrEqual(44);
        await field(page, "plain").tap();
        for (const name of ["Stockholm", "Göteborg", "Åre"]) {
            const option = await box(lab(page, "plain").getByRole("option", { name }));
            expect(option.height, name).toBeGreaterThanOrEqual(44);
        }
    });

    test("scrolling the list with a finger chooses nothing", async ({ page }) => {
        await open(page);
        await field(page, "required").tap();
        const list = lab(page, "required").locator("[data-multi-select-popup]");
        await expect(list).toBeVisible();
        const rect = await box(list);
        const cdp = await page.context().newCDPSession(page);
        const x = Math.round(rect.x + rect.width / 2);
        const y = Math.round(rect.y + rect.height / 2);
        await cdp.send("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: [{ x, y }] });
        await cdp.send("Input.dispatchTouchEvent", { type: "touchMove", touchPoints: [{ x, y: y - 40 }] });
        await cdp.send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] });
        await expect(values(page, "required")).toHaveText("-");
    });
});
