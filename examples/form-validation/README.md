# Form validation example

A SvelteKit app with one sign-up form, validated by:

| Route | Approach | Files |
|---|---|---|
| `/actions` | A SvelteKit form action that returns `fail()` | `src/routes/actions/` |
| `/superforms` | `sveltekit-superforms` with a Zod schema | `src/routes/superforms/`, `src/lib/signup-schema.ts` |
| `/client` | A Valibot schema in the browser, with no server | `src/routes/client/`, `src/lib/signup-valibot.ts` |

`src/lib/signup.ts` holds the options, the limits and the checks every route uses. Focus moves to the first field that shows an error with `focusFirstInvalid` from `zabi-components`.

The guide that explains it is [Form validation](../../src/lib/agent-docs/guides/form-validation.md); in the package it is `dist/docs/guides/form-validation.md`. Its code blocks are these files: `tests/agent-docs.test.ts` fails when one differs.

## Run it

```bash
npm install
npm run dev
```

`npm run check` runs svelte-check. `npm run build` and `npm start` run the built app on port 3000; set `ORIGIN=http://localhost:3000` for the form posts to be accepted.

The upload takes a PDF of 256 KB or less. The server that `adapter-node` builds takes a request of 512 KB at most, and a larger one gets no message of the form (413 from `/actions`, 400 and an empty form from `/superforms`); to take larger files, raise `MAX_FILE_BYTES` in `src/lib/signup.ts` and set `BODY_SIZE_LIMIT` above it (`BODY_SIZE_LIMIT=2M npm start`).

## What it was run with

`zabi-components` 10.0.0, `svelte` 5.63.0, `@sveltejs/kit` 2.70.4, `tailwindcss` 4.3.5, `sveltekit-superforms` 3.1.0, `zod` 4.6.7, `valibot` 1.6.0.

The app in this folder is a SvelteKit 2 app. The same pages were also checked, built and run on `@sveltejs/kit` 3.7.0, with `@sveltejs/adapter-node` 6.0.8 and the other versions above, after these changes:

- `package.json`: `@sveltejs/kit` 3.7.0, `@sveltejs/adapter-node` ^6.0.8, and `"imports": { "#lib/*": "./src/lib/*" }`. SvelteKit 3 has no `$lib`; `#lib` is its replacement.
- Every import through `$lib` goes through `#lib` and names the file with its extension: `#lib/signup.ts`.
- `svelte.config.js` is deleted, since SvelteKit 3 stops when it finds one. What it held is passed to the plugin in `vite.config.ts`: `sveltekit({ preprocess: vitePreprocess(), compilerOptions: { runes: true }, adapter: adapter() })`.
- `tsconfig.json` extends `$app/tsconfig` in place of `./.svelte-kit/tsconfig.json`, and has `"include": ["src", "*"]`.

Nothing in the pages or in `src/lib` was changed beyond those imports. `enhance` can also be attached directly on 3, `{@attach enhance(submit)}`.
