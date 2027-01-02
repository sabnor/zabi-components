import adapter from "@sveltejs/adapter-static";
import { sveltekit } from "@sveltejs/kit/vite";
import { vitePreprocess } from "@sveltejs/vite-plugin-svelte";
import tailwindcss from "@tailwindcss/vite";
import { defineConfig } from "vite";

export default defineConfig({
    plugins: [
        tailwindcss(),
        sveltekit({
            preprocess: vitePreprocess(),
            compilerOptions: { runes: true },
            // One page for every address: Capacitor answers each path without a file ending with index.html.
            adapter: adapter({ fallback: "index.html" }),
        }),
    ],
});
