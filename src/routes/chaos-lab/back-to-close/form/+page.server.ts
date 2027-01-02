import { fail, redirect } from "@sveltejs/kit";
import type { Actions, PageServerLoad } from "./$types";

/** Another text on every run, so a test sees that the page's data was read again. */
export const load: PageServerLoad = async () => {
    await new Promise((resolve) => setTimeout(resolve, 150));
    return { read: Math.random().toString(36).slice(2) };
};

/** Nothing is stored: the answer depends on the text alone. */
export const actions: Actions = {
    default: async ({ request }) => {
        const note = String((await request.formData()).get("note") ?? "");
        if (!note) return fail(400, { problem: "Write something first." });
        if (note === "go") redirect(303, "/chaos-lab/back-to-close/next?from=action");
        return { saved: note };
    },
};
