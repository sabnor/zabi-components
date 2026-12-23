import { fail, message, superValidate } from "sveltekit-superforms";
import { zod4 } from "sveltekit-superforms/adapters";
import { signupSchema } from "$lib/signup-schema";
import type { Actions, PageServerLoad } from "./$types";

export const load: PageServerLoad = async () => {
    return { form: await superValidate(zod4(signupSchema)) };
};

export const actions: Actions = {
    default: async ({ request }) => {
        const form = await superValidate(request, zod4(signupSchema));
        // `fail` from Superforms, not from SvelteKit: it leaves the File out of what goes back.
        if (!form.valid) return fail(400, { form });

        // Save the sign-up here: form.data is typed by the schema.
        const { name, outline } = form.data;
        return message(form, `We have saved a place for ${name}.${outline ? ` Outline received: ${outline.name}.` : ""}`);
    },
};
