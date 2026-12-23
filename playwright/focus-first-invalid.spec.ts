import { expect, test, type Page } from "@playwright/test";

import { gotoHydrated } from "./helpers/hydration";

/**
 * `focusFirstInvalid` in a browser, on a form with every field of the
 * library (/chaos-lab/focus-first-invalid): what jsdom cannot show.
 *
 *   - Each field, alone with an error, takes focus in a control that is
 *     shown, enabled and inside the field, and that control is in view.
 *   - With every field in error, the first in the page takes it.
 *   - A field in a closed panel and a disabled field are passed over.
 *   - The scroll is smooth, and at once where less motion is asked for.
 *   - `required="mark"` on a form that is not `novalidate`: the browser
 *     holds nothing and the submit reaches the page.
 *   - An error given as a list shows its first message only.
 */

const LAB = "/chaos-lab/focus-first-invalid";

const send = (page: Page) => page.getByRole("button", { name: "Send" }).click();
const found = (page: Page) => page.getByTestId("found");

/** What has focus, and whether it can be seen and used. */
const focused = (page: Page) =>
    page.evaluate(() => {
        const active = document.activeElement as HTMLElement;
        const box = active.getBoundingClientRect();
        return {
            tag: active.tagName.toLowerCase(),
            name: active.getAttribute("name"),
            role: active.getAttribute("role") ?? (active as HTMLInputElement).type ?? null,
            label: active.getAttribute("aria-label") ?? active.closest("label")?.textContent?.trim() ?? document.querySelector(`label[for="${active.id}"]`)?.textContent?.trim() ?? null,
            disabled: active.matches(":disabled"),
            hidden: active.closest('[aria-hidden="true"], [hidden], [inert]') !== null,
            shown: active.checkVisibility(),
            inView: box.bottom > 0 && box.top < window.innerHeight,
        };
    });

/** For each field alone in error: something that tells the control that must take focus. */
const FIELDS: [name: string, expected: { tag: string; name?: string | null; role?: string }][] = [
    ["name", { tag: "input", name: "name" }],
    ["notes", { tag: "textarea", name: "notes" }],
    ["team", { tag: "button", role: "combobox" }],
    ["city", { tag: "input", name: "city" }],
    ["tags", { tag: "input", role: "combobox" }],
    ["amount", { tag: "input", role: "text" }],
    ["code", { tag: "input", name: "code" }],
    ["date", { tag: "button", role: "combobox" }],
    ["time", { tag: "button", role: "combobox" }],
    ["month", { tag: "button", role: "combobox" }],
    ["period", { tag: "input", role: "date" }],
    ["place", { tag: "button", role: "combobox" }],
    // A plain button takes no aria-invalid: found by data-invalid.
    ["sort", { tag: "button", role: "button" }],
    ["terms", { tag: "input", name: "terms" }],
    // A radio takes no aria-invalid: found by data-invalid.
    ["single", { tag: "input", name: "single" }],
    ["news", { tag: "button", role: "switch" }],
    // The first box is disabled: the second takes focus.
    ["days", { tag: "input", name: "days" }],
    ["size", { tag: "input", name: "size" }],
    ["view", { tag: "input", name: "view" }],
    ["stars", { tag: "input", name: "stars" }],
    ["plan", { tag: "input", name: "plan" }],
    ["extras", { tag: "input", name: "extras" }],
    ["outline", { tag: "input", name: "outline" }],
];

test.describe("focusFirstInvalid: each field", () => {
    for (const [name, expected] of FIELDS) {
        test(`${name} alone in error takes focus`, async ({ page }) => {
            await gotoHydrated(page, `${LAB}?invalid=${name}`);
            await send(page);
            await expect(found(page)).toHaveText("true");
            const active = await focused(page);
            expect(active).toMatchObject({ disabled: false, hidden: false, shown: true });
            expect(active.tag).toBe(expected.tag);
            if (expected.name !== undefined) expect(active.name).toBe(expected.name);
            if (expected.role !== undefined) expect(active.role).toBe(expected.role);
            // The control is inside the field that has the message.
            const insideField = await page.evaluate((field) => {
                const alert = [...document.querySelectorAll('[role="alert"]')].find((element) => element.textContent?.includes(`Check ${field}.`));
                if (!alert) return "no message";
                let host: Element | null = alert;
                while (host && !host.contains(document.activeElement)) host = host.parentElement;
                return host !== null && host.tagName !== "FORM" && host.tagName !== "MAIN" && host.tagName !== "BODY";
            }, name);
            expect(insideField).toBe(true);
            // Scrolled into view, once the smooth scroll has ended.
            await expect.poll(async () => (await focused(page)).inView).toBe(true);
        });
    }

    test("the table has every field of the lab that can take focus", async ({ page }) => {
        await gotoHydrated(page, LAB);
        await send(page);
        const fields = await page.evaluate(() => [...document.querySelectorAll('[role="alert"]')].map((alert) => /Check (\w+)\./.exec(alert.textContent ?? "")?.[1]));
        expect(fields.filter((field) => field !== "tucked" && field !== "off").sort()).toEqual(FIELDS.map(([name]) => name).sort());
    });
});

test.describe("focusFirstInvalid: which field", () => {
    test("with every field in error, the first in the page takes focus", async ({ page }) => {
        await gotoHydrated(page, LAB);
        await send(page);
        await expect(found(page)).toHaveText("true");
        expect(await focused(page)).toMatchObject({ tag: "input", name: "name" });
    });

    test("a radio group gives focus to the chosen radio", async ({ page }) => {
        await gotoHydrated(page, `${LAB}?invalid=size`);
        await send(page);
        await expect(found(page)).toHaveText("true");
        expect(await page.evaluate(() => (document.activeElement as HTMLInputElement).value)).toBe("m");
    });

    test("a group whose first option is disabled gives focus to the next", async ({ page }) => {
        await gotoHydrated(page, `${LAB}?invalid=days`);
        await send(page);
        await expect(found(page)).toHaveText("true");
        expect(await page.evaluate(() => (document.activeElement as HTMLInputElement).value)).toBe("tue");
    });

    test("a field in a closed panel and a disabled field are passed over", async ({ page }) => {
        await gotoHydrated(page, `${LAB}?invalid=tucked,off`);
        await page.getByRole("button", { name: "Send" }).focus();
        await page.keyboard.press("Enter");
        await expect(page.getByTestId("submits")).toHaveText("1");
        await expect(found(page)).toHaveText("false");
        // Focus stayed on the button that sent the form.
        expect(await page.evaluate(() => document.activeElement?.textContent?.trim())).toBe("Send");
    });

    test("with the panel open, its field is found", async ({ page }) => {
        await gotoHydrated(page, `${LAB}?invalid=tucked,off`);
        // Closed, the field is in the page (inside the closed <details>) and not shown.
        await expect(page.locator('input[name="tucked"]')).toHaveCount(1);
        await expect(page.locator('input[name="tucked"]')).toBeHidden();
        await page.locator("summary", { hasText: "More" }).click();
        await expect(page.getByLabel("Tucked away")).toBeVisible();
        await send(page);
        await expect(found(page)).toHaveText("true");
        expect(await focused(page)).toMatchObject({ tag: "input", name: "tucked" });
    });

    test("no field in error: false, and focus is left alone", async ({ page }) => {
        await gotoHydrated(page, `${LAB}?invalid=`);
        await send(page);
        await expect(found(page)).toHaveText("false");
        expect(await page.locator('[role="alert"]').count()).toBe(0);
    });
});

test.describe("focusFirstInvalid: scrolling", () => {
    /** Records how `scrollIntoView` is called on the page. */
    const record = (page: Page) =>
        page.addInitScript(() => {
            const calls: unknown[] = [];
            (window as unknown as { __scrolls: unknown[] }).__scrolls = calls;
            const original = Element.prototype.scrollIntoView;
            Element.prototype.scrollIntoView = function (options) {
                calls.push(options);
                return original.call(this, options);
            };
        });
    const scrolls = (page: Page) => page.evaluate(() => (window as unknown as { __scrolls: unknown[] }).__scrolls);

    test("a field below the fold is brought to the middle, smoothly", async ({ page }) => {
        await record(page);
        await page.setViewportSize({ width: 390, height: 600 });
        await gotoHydrated(page, `${LAB}?invalid=outline`);
        await page.getByRole("button", { name: "Send" }).focus();
        await page.keyboard.press("Enter");
        await expect(found(page)).toHaveText("true");
        expect(await scrolls(page)).toContainEqual({ block: "center", inline: "nearest", behavior: "smooth" });
        await expect.poll(async () => (await focused(page)).inView).toBe(true);
    });

    test("at once where less motion is asked for", async ({ page }) => {
        await record(page);
        await page.emulateMedia({ reducedMotion: "reduce" });
        await page.setViewportSize({ width: 390, height: 600 });
        await gotoHydrated(page, `${LAB}?invalid=name`);
        await page.getByRole("button", { name: "Send" }).scrollIntoViewIfNeeded();
        await send(page);
        await expect(found(page)).toHaveText("true");
        expect(await scrolls(page)).toContainEqual({ block: "center", inline: "nearest", behavior: "auto" });
        // No animation to wait for: the field is in view in the same task.
        expect((await focused(page)).inView).toBe(true);
    });
});

test.describe('required="mark" and error as a list', () => {
    test("a form that is not novalidate is sent with every marked field empty", async ({ page }) => {
        await gotoHydrated(page, `${LAB}?required=mark&invalid=name`);
        const form = page.locator('[data-lab="form"]');
        expect(await form.evaluate((element: HTMLFormElement) => element.noValidate)).toBe(false);
        expect(await form.locator("[required]").count()).toBe(0);
        expect(await form.evaluate((element: HTMLFormElement) => element.checkValidity())).toBe(true);
        await send(page);
        // The browser held nothing: the page's own handler ran and gave its message.
        await expect(page.getByTestId("submits")).toHaveText("1");
        await expect(page.getByRole("alert")).toHaveText("Check name.");
        await expect(page.getByLabel("Name")).toHaveAttribute("aria-required", "true");
        await expect(page.getByRole("textbox", { name: "Name" })).toBeFocused();
    });

    test("the marked fields say required in the browser's accessibility tree", async ({ page }) => {
        await gotoHydrated(page, `${LAB}?required=mark&invalid=`);
        for (const name of ["Name", "Notes", "Amount"]) await expect(page.getByRole("textbox", { name, exact: true })).toHaveAttribute("aria-required", "true");
        await expect(page.getByRole("combobox", { name: "Team" })).toHaveAttribute("aria-required", "true");
        await expect(page.getByRole("radiogroup", { name: "Size" })).toHaveAttribute("aria-required", "true");
        // A file input takes no aria-required: the word is in its name.
        await expect(page.locator('input[type="file"]')).toHaveAccessibleName("Outline (required)");
    });

    test("a list of messages shows the first, and the field is found by it", async ({ page }) => {
        await gotoHydrated(page, `${LAB}?list=1&invalid=notes,days`);
        await send(page);
        await expect(found(page)).toHaveText("true");
        await expect(page.getByRole("alert")).toHaveText(["Check notes.", "Check days."]);
        await expect(page.getByText("A second message")).toHaveCount(0);
        expect(await focused(page)).toMatchObject({ tag: "textarea", name: "notes" });
    });
});
