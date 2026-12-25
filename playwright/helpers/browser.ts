import type { Page } from "@playwright/test";

/**
 * `isMobile` for a context that is also a touch screen, for `test.use`: true, but not in Firefox. There
 * Playwright's emulation of the two together sends mouse events without pointer events and without
 * `:active`, and `setViewportSize` never comes back. A touch screen without it still has a coarse pointer
 * and no hover, and the width of its viewport.
 */
export const mobileTouch = async (
    { browserName }: { browserName: string },
    use: (value: boolean) => Promise<void>,
) => {
    await use(browserName !== "firefox");
};

/** Whether the browser has scroll-driven animations (`animation-timeline`). */
export const hasScrollTimelines = (page: Page) => page.evaluate(() => CSS.supports("animation-timeline: view()"));
