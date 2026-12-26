import { expect, test, type Page } from "@playwright/test";

import { gotoHydrated } from "./helpers/hydration";

/**
 * The live examples of /components/Form, and the Input example the home page
 * points at.
 *
 * Every example of Form used to be one generic form with no `onsubmit`: a
 * press on Submit posted it to the docs site, which has no form action, and
 * the reader landed on "Error 405". Each example is now its own demo, and
 * none leaves the page.
 */

const PAGE = "/components/Form";

/** Fails the test if the page is left: a navigation, or a request that is not a GET. */
function watch(page: Page) {
    const seen = { navigations: 0, posts: [] as string[] };
    page.on("framenavigated", (frame) => {
        if (frame === page.mainFrame()) seen.navigations += 1;
    });
    page.on("request", (request) => {
        if (request.method() !== "GET") seen.posts.push(`${request.method()} ${request.url()}`);
    });
    return seen;
}

test.describe("/components/Form", () => {
    test("pressing the submit button of every example keeps the page where it is", async ({ page }) => {
        await gotoHydrated(page, PAGE);
        const url = page.url();
        const seen = watch(page);
        const forms = page.locator("main form");
        // Basic, own validation, focus the first field with an error, optional fields marked. The enhance example is code only.
        await expect(forms).toHaveCount(4);
        for (const form of await forms.all()) {
            const submit = form.locator('button[type="submit"]');
            await expect(submit).toHaveCount(1);
            // Empty, as a reader who only wants to see what the button does.
            await submit.click();
            await page.waitForTimeout(300);
            expect(page.url()).toBe(url);
            await expect(page.getByText(/Error 405|405/)).toHaveCount(0);
            // With the keyboard, from a field.
            await form.locator("input").first().focus();
            await page.keyboard.press("Enter");
            await page.waitForTimeout(300);
            expect(page.url()).toBe(url);
        }
        // Filled in, the two that validate are sent, and still nothing is posted.
        await page.getByTestId("form-demo-validation").getByLabel("Email").fill("ada@example.com");
        await page.getByTestId("form-demo-validation").getByRole("button", { name: "Send" }).click();
        await expect(page.getByTestId("form-demo-validation-status")).toHaveText("Sent to ada@example.com.");
        expect(page.url()).toBe(url);
        expect(seen.navigations).toBe(0);
        expect(seen.posts).toEqual([]);
        await expect(page.getByRole("heading", { name: "Form", level: 1 })).toBeVisible();
    });

    test("the example with SvelteKit's enhance is code, with no form to send", async ({ page }) => {
        await gotoHydrated(page, PAGE);
        await expect(page.getByTestId("form-demo-code-only")).toBeVisible();
        await expect(page.getByTestId("form-demo-code-only").locator("xpath=ancestor-or-self::*[self::form]")).toHaveCount(0);
        // Its code is one press away, as for every example.
        // Found by its title: the note is taken away while the code is shown.
        const card = page.locator("div.relative").filter({ has: page.getByRole("heading", { name: "A SvelteKit form action, enhanced" }) }).last();
        await card.getByRole("button", { name: "Show code" }).click();
        await expect(card.locator("pre")).toContainText("$app/forms");
        await expect(card.locator("pre")).toContainText("focusFirstInvalid(formElement)");
    });

    test("Basic Form: the submit reaches onsubmit and the page says what was saved", async ({ page }) => {
        await gotoHydrated(page, PAGE);
        const form = page.getByTestId("form-demo-basic");
        await form.getByLabel("Name").fill("Ada");
        await form.getByRole("button", { name: "Save" }).click();
        await expect(page.getByTestId("form-demo-basic-status")).toHaveText("Saved: Ada");
    });

    test("Your own validation: the field shows the app's message, not the browser's", async ({ page }) => {
        await gotoHydrated(page, PAGE);
        const form = page.getByTestId("form-demo-validation");
        expect(await form.evaluate((element: HTMLFormElement) => element.noValidate)).toBe(true);
        await form.getByLabel("Email").fill("ada");
        await form.getByRole("button", { name: "Send" }).click();
        await expect(form.getByRole("alert")).toHaveText("Enter an email address, for example ada@example.com.");
        await expect(form.getByLabel("Email")).toHaveAttribute("aria-invalid", "true");
        await expect(page.getByTestId("form-demo-validation-status")).toHaveText("Nothing sent yet.");
    });

    test("Focus the first field with an error: marked fields, the first message of each list, and focus", async ({ page }) => {
        await gotoHydrated(page, PAGE);
        const form = page.getByTestId("form-demo-focus");
        const name = form.getByRole("textbox", { name: "Name" });
        const email = form.getByRole("textbox", { name: "Email" });
        // required="mark": said, and not held by the browser.
        for (const field of [name, email]) {
            await expect(field).toHaveAttribute("aria-required", "true");
            expect(await field.evaluate((element: HTMLInputElement) => element.required)).toBe(false);
        }
        expect(await form.locator("label").first().evaluate((label) => getComputedStyle(label, "::after").content)).toContain("*");

        // Pressed with a mouse, with both fields empty: both say so, and the first has focus, with its ring.
        await form.getByRole("button", { name: "Send" }).click();
        await expect(form.getByRole("alert")).toHaveText(["Enter your name.", "Enter an email address, for example ada@example.com."]);
        await expect(page.getByText("Use 80 characters or fewer.")).toHaveCount(0);
        await expect(name).toBeFocused();
        expect(await name.evaluate((element) => element.matches(":focus-visible"))).toBe(true);

        // The first is put right: the second takes focus.
        await name.fill("Ada");
        await form.getByRole("button", { name: "Send" }).click();
        await expect(form.getByRole("alert")).toHaveText(["Enter an email address, for example ada@example.com."]);
        await expect(email).toBeFocused();

        await email.fill("ada@example.com");
        await page.keyboard.press("Enter");
        await expect(form.getByRole("alert")).toHaveCount(0);
        await expect(page.getByTestId("form-demo-focus-status")).toHaveText("Sent for Ada.");
    });
});

test.describe("/components/Input", () => {
    test('the example with required="mark" and a list of errors: marked, not held, and the first message shown', async ({ page }) => {
        await gotoHydrated(page, "/components/Input");
        const field = page.getByTestId("input-demo-required-mark");
        await expect(field).toHaveAttribute("aria-required", "true");
        expect(await field.evaluate((element: HTMLInputElement) => element.required)).toBe(false);
        const label = page.locator(`label[for="${await field.getAttribute("id")}"]`);
        expect(await label.evaluate((element) => getComputedStyle(element, "::after").content)).toContain("*");

        // The demo's own box: the field and its button.
        const example = field.locator("xpath=ancestor::div[contains(concat(' ', normalize-space(@class), ' '), ' space-y-4 ')][1]");
        await example.getByRole("button", { name: "Check" }).click();
        // Two rules fail for an empty field: the field shows the first only.
        await expect(example.getByRole("alert")).toHaveText("Enter an email address.");
        await expect(page.getByText("Include an @ in the address.")).toHaveCount(0);
        await expect(field).toHaveAttribute("aria-invalid", "true");
        await field.fill("ada");
        await example.getByRole("button", { name: "Check" }).click();
        await expect(example.getByRole("alert")).toHaveText("Include an @ in the address.");
        await field.fill("ada@example.com");
        await example.getByRole("button", { name: "Check" }).click();
        await expect(example.getByRole("alert")).toHaveCount(0);
        await expect(field).not.toHaveAttribute("aria-invalid", "true");
    });

    test("the home page tile for Input leads to that example's page", async ({ page }) => {
        await gotoHydrated(page, "/");
        const tile = page.getByRole("link", { name: /Input/ }).filter({ hasText: 'required="mark"' });
        await expect(tile).toHaveCount(1);
        await expect(tile).toHaveAttribute("href", "/components/Input");
    });
});
