import { error } from "@sveltejs/kit";
import type { EntryGenerator, RequestHandler } from "./$types";
import { agentGuides, siteGuideMarkdown } from "$lib/agent-docs";
import { SITE_URL } from "$lib/marketing/content";

/**
 * `/docs/getting-started.md`, `/docs/theming.md` and the other short guides
 * as Markdown: the ones in the package's `dist/docs/guides`, with links as
 * full addresses. `/llms.txt` links to them.
 */
export const prerender = true;

export const entries: EntryGenerator = () => agentGuides().map((guide) => ({ guide: guide.slug }));

export const GET: RequestHandler = ({ params }) => {
    const markdown = siteGuideMarkdown(params.guide, SITE_URL);
    if (markdown === undefined) error(404, `There is no guide called "${params.guide}".`);
    return new Response(markdown, {
        headers: { "Content-Type": "text/markdown; charset=utf-8" },
    });
};
