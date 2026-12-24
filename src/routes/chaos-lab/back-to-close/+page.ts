import type { PageLoad } from "./$types";

/** Another text on every run, so a test sees that `invalidate()` has read the page's data again. */
export const load: PageLoad = async ({ depends }) => {
    depends("lab:back-to-close");
    // Long enough for a step back to come before the answer.
    await new Promise((resolve) => setTimeout(resolve, 150));
    return { read: Math.random().toString(36).slice(2) };
};
