import { error, redirect } from "@sveltejs/kit";
import type { PageLoad } from "./$types";

/**
 * The rows for the page in the address. Page 7 is refused and sent back to 3, the start; page 10 fails (the
 * error page then shows in place of the rows, and the Pagination, which is in the layout above, stays).
 */
export const load: PageLoad = ({ url }) => {
    const mode = url.searchParams.get("mode") ?? "unbound";
    const page = Number(url.searchParams.get("p") ?? 3);
    if (page === 7) redirect(307, `/chaos-lab/pagination-nav?mode=${mode}&p=3`);
    if (page === 10) error(500, "The lab's load failed for page 10");
    return { page };
};
