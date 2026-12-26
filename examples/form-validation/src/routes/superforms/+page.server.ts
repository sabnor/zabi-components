import { fail, message, setError, superValidate } from "sveltekit-superforms";
import { zod4 } from "sveltekit-superforms/adapters";
import { isPdf } from "$lib/signup";
import { signupSchema } from "$lib/signup-schema";
import type { Actions, PageServerLoad } from "./$types";

export const load: PageServerLoad = async () => {
    return { form: await superValidate(zod4(signupSchema)) };
};

export const actions: Actions = {
    default: async ({ request }) => {
        const form = await superValidate(request, zod4(signupSchema));
        // The schema checks the size. The first bytes say whether the file is a PDF: the same rule, in the same
        // order, as the form action without a library.
        if (form.data.outline && !form.errors.outline && !(await isPdf(form.data.outline))) setError(form, "outline", "Attach a PDF file.");
        // `fail` from Superforms, not from SvelteKit: it leaves the File out of what goes back.
        if (!form.valid) return fail(400, { form });

        // Save the sign-up here: form.data is typed by the schema.
        const { name, outline } = form.data;
        return message(form, `We have saved a place for ${name}.${outline ? ` Outline received: ${outline.name}.` : ""}`);
    },
};
