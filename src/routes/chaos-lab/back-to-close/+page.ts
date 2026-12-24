import type { PageLoad } from "./$types";

/** Another text on every run, so a test sees that `invalidate()` has read the page's data again. */
export const load: PageLoad = ({ depends }) => {
    depends("lab:back-to-close");
    return { read: Math.random().toString(36).slice(2) };
};
