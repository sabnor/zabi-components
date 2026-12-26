import type { PageLoad } from "./$types";

export const load: PageLoad = ({ url }) => ({ from: url.searchParams.get("from") ?? "" });
