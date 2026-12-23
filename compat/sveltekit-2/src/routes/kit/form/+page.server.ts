import { fail } from "@sveltejs/kit";
import type { Actions } from "./$types";

/** What a form action sees of the library's fields: the names and values a native form post carries. */
export const actions: Actions = {
    save: async ({ request }) => {
        const data = await request.formData();
        const name = String(data.get("name") ?? "");
        const values = {
            name,
            role: String(data.get("role") ?? ""),
            terms: data.get("terms") !== null,
            notes: String(data.get("notes") ?? ""),
            seats: String(data.get("seats") ?? ""),
            channels: data.getAll("channels").map(String).join(","),
            plan: String(data.get("plan") ?? ""),
            via: String(data.get("via") ?? ""),
        };
        if (name.trim() === "") return fail(400, { values, errors: { name: "Enter a name." } });
        return { values, saved: true };
    },
};
