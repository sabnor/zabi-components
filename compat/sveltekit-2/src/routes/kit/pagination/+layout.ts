import type { LayoutLoad } from "./$types";

/** What the address says: how the app uses the control, and the page. This load never fails; the page's can. */
export const load: LayoutLoad = ({ url }) => ({
    mode: url.searchParams.get("mode") ?? "unbound",
    page: Number(url.searchParams.get("p") ?? 3),
    address: `${url.pathname}${url.search}`,
});
