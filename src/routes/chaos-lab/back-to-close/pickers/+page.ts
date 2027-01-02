import type { PageLoad } from "./$types";

/** As on the page above: slow, and another text on every run. */
export const load: PageLoad = async ({ depends }) => {
    depends("lab:pickers");
    await new Promise((resolve) => setTimeout(resolve, 300));
    return { read: Math.random().toString(36).slice(2) };
};
