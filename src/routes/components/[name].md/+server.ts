import { error } from "@sveltejs/kit";
import type { EntryGenerator, RequestHandler } from "./$types";
import { agentComponents, siteComponentMarkdown } from "$lib/agent-docs";
import { SITE_URL } from "$lib/marketing/content";

/**
 * `/components/Button.md`: the Markdown twin of `/components/Button`, with the
 * import line, every prop, the snippets, callbacks and examples. It is what
 * `/llms.txt` links to, and the same text as `components/Button.md` in the
 * package's `dist/docs`.
 */
export const prerender = true;

/** Nothing on the site links here in HTML, so the prerenderer is told the names. */
export const entries: EntryGenerator = () => agentComponents().map((component) => ({ name: component.name }));

export const GET: RequestHandler = ({ params }) => {
    const markdown = siteComponentMarkdown(params.name, SITE_URL);
    if (markdown === undefined) error(404, `There is no component called "${params.name}".`);
    return new Response(markdown, {
        headers: { "Content-Type": "text/markdown; charset=utf-8" },
    });
};
