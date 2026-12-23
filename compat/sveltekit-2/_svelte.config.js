import adapter from "@sveltejs/adapter-node";
import { vitePreprocess } from "@sveltejs/vite-plugin-svelte";
import { readFileSync } from "node:fs";

// Written by compat/generate-pages.js before every build: one entry for each page of the app.
const manifest = JSON.parse(readFileSync(new URL("./src/lib/compat-manifest.json", import.meta.url), "utf8"));

/** @type {import('@sveltejs/kit').Config} */
const config = {
    preprocess: vitePreprocess(),
    kit: {
        adapter: adapter(),
        prerender: {
            // The examples link to addresses of an imaginary app (/keys, /join). Nothing is crawled:
            // the pages to prerender are named, and a page that fails stops the build.
            crawl: false,
            entries: ["/", ...manifest.pages.map((page) => page.route), ...manifest.prerendered],
        },
    },
};

export default config;
