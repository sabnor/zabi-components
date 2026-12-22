import type { RequestHandler } from "./$types";
import { llmsTxt } from "$lib/agent-docs";
import { SITE_URL, VERSION } from "$lib/marketing/content";

/**
 * The index for language models, in the llmstxt.org shape: what the library
 * is, then a link to the Markdown of each guide and each component. Generated
 * from the docs catalogue, like the pages it links to.
 */
export const prerender = true;

export const GET: RequestHandler = () =>
    new Response(llmsTxt(VERSION, SITE_URL), {
        headers: { "Content-Type": "text/plain; charset=utf-8" },
    });
