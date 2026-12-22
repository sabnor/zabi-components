import type { RequestHandler } from "./$types";
import { llmsFullTxt } from "$lib/agent-docs";
import { SITE_URL, VERSION } from "$lib/marketing/content";

/** The guides and every component page in one file, for a reader that takes the whole library at once. */
export const prerender = true;

export const GET: RequestHandler = () =>
    new Response(llmsFullTxt(VERSION, SITE_URL), {
        headers: { "Content-Type": "text/plain; charset=utf-8" },
    });
