import { expect, test } from "@playwright/test";

import { gotoHydrated } from "./helpers/hydration";

/** The row in the "44px tall with a mouse too" example of Button: three controls, one height, by `class`. */
for (const touch of [false, true]) {
    test.describe(touch ? "touch" : "mouse", () => {
        test.use({ hasTouch: touch, isMobile: touch });
        test("Button, IconButton and Input are 44px tall, with the text of md", async ({ page }) => {
            await gotoHydrated(page, "/components/Button");
            const row = page.getByTestId("button-demo-tall");
            const button = row.getByRole("button", { name: "Search" });
            for (const control of [button, row.getByRole("button", { name: "Filter" }), row.getByRole("textbox")]) {
                expect((await control.boundingBox())!.height).toBe(44);
            }
            expect((await row.getByRole("button", { name: "Filter" }).boundingBox())!.width).toBe(44);
            await expect(button).toHaveCSS("font-size", "14px");
        });
    });
}
