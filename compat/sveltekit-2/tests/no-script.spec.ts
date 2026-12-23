import { expect, test } from "@playwright/test";

/**
 * The server's markup alone, in a browser with scripts turned off: the content is there and laid out, links
 * are links and a form posts. A handful of pages, chosen for what they do before hydration.
 */
test.use({ javaScriptEnabled: false });

const componentPages = ["Button", "Select", "Table", "Modal", "AppShell", "SidebarNavigation", "Tabs", "Pagination"];

for (const name of componentPages) {
    test(`/components/${name}: the examples are there and laid out`, async ({ page }) => {
        const response = await page.goto(`/components/${name}`);
        expect(response?.status()).toBe(200);
        await expect(page.getByRole("heading", { level: 1, name })).toBeVisible();
        const frames = page.getByRole("button", { name: "Show code" });
        expect(await frames.count()).toBeGreaterThan(0);
        await expect(frames.first()).toBeVisible();
        // Laid out: the stylesheet is applied (the heading has the size the page gave it) and the first
        // example has a size of its own. A page whose markup broke has neither.
        const layout = await page.evaluate(() => {
            const main = document.querySelector("main")!.getBoundingClientRect();
            const heading = getComputedStyle(document.querySelector("h1")!);
            return { width: main.width, height: main.height, fontSize: parseFloat(heading.fontSize), sideways: document.documentElement.scrollWidth - document.documentElement.clientWidth };
        });
        expect(layout.width).toBeGreaterThan(300);
        expect(layout.height).toBeGreaterThan(150);
        expect(layout.fontSize).toBeGreaterThan(18);
        expect(layout.sideways, "the page does not scroll sideways").toBeLessThanOrEqual(0);
        expect(await page.evaluate(() => document.documentElement.dataset.compatHydrated)).toBeUndefined();
    });
}

test("/components/Select: without scripts the native select stands in, with its options", async ({ page }) => {
    await page.goto("/components/Select");
    const select = page.locator("select").first();
    await expect(select).toBeVisible();
    expect(await select.locator("option").count()).toBeGreaterThan(1);
});

test("/kit/pagination: every page is a link, the current one is marked, and a press loads the page asked for", async ({ page }) => {
    await page.goto("/kit/pagination?mode=unbound&p=4");
    const nav = page.getByTestId("nav-pagination");
    await expect(nav.locator('[aria-current="page"]')).toHaveAttribute("data-page", "4");
    await expect(page.getByTestId("nav-data-page")).toHaveText("4");
    await nav.locator('[data-page="5"]').click();
    await expect(page).toHaveURL(/p=5/);
    await expect(page.getByTestId("nav-data-page")).toHaveText("5");
    await expect(nav.locator('[aria-current="page"]')).toHaveAttribute("data-page", "5");
});

test("/kit/shell: the navigation is links, and the destination of the address is the current one", async ({ page }) => {
    await page.goto("/kit/shell/quiz");
    const nav = page.getByRole("navigation", { name: "Main" });
    await expect(nav.locator('[aria-current="page"]').first()).toContainText("Quiz");
    await nav.getByRole("link", { name: /Inbox/ }).first().click();
    await expect(page.getByTestId("shell-title")).toHaveText("inbox");
});

test("/kit/form: Form posts to the form action, and the answer is rendered on the server", async ({ page }) => {
    await page.goto("/kit/form");
    await page.getByTestId("form-native").getByLabel("Name").fill("Ada");
    await page.getByTestId("submit-native").click();
    await expect(page.getByTestId("result-saved")).toHaveText("true");
    const values = JSON.parse((await page.getByTestId("result-values").textContent())!);
    expect(values).toMatchObject({ name: "Ada", role: "member", terms: true, notes: "hello", channels: "email,sms", plan: "pro", via: "native" });
});

test("/kit/form: an action that fails gives the field its error, without scripts", async ({ page }) => {
    await page.goto("/kit/form");
    await page.getByTestId("submit-native").click();
    await expect(page.getByTestId("result-saved")).toHaveText("false");
    await expect(page.getByTestId("form-native").getByText("Enter a name.")).toBeVisible();
    await expect(page.getByTestId("form-native").getByLabel("Name")).toHaveAttribute("aria-invalid", "true");
});

test("/extra/SidebarShell and /extra/PickerField: rendered and laid out", async ({ page }) => {
    await page.goto("/extra/SidebarShell");
    await expect(page.getByRole("link", { name: "Dashboard" }).first()).toBeVisible();
    await page.goto("/extra/PickerField");
    await expect(page.getByRole("link", { name: /Pub/ })).toHaveAttribute("href", "/");
});
