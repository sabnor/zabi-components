# Form validation example

A SvelteKit app with one sign-up form, validated by:

| Route | Approach | Files |
|---|---|---|
| `/actions` | A SvelteKit form action that returns `fail()` | `src/routes/actions/` |
| `/superforms` | `sveltekit-superforms` with a Zod schema | `src/routes/superforms/`, `src/lib/signup-schema.ts` |
| `/client` | A Valibot schema in the browser, with no server | `src/routes/client/`, `src/lib/signup-valibot.ts` |

`src/lib/signup.ts` holds the options and the limits every route uses, and `src/lib/focus-first-invalid.ts` moves focus to the first field that shows an error.

The guide that explains it is [Form validation](../../src/lib/agent-docs/guides/form-validation.md); in the package it is `dist/docs/guides/form-validation.md`. Its code blocks are these files: `tests/agent-docs.test.ts` fails when one differs.

## Run it

```bash
npm install
npm run dev
```

`npm run check` runs svelte-check. `npm run build` and `npm start` run the built app on port 3000; set `ORIGIN=http://localhost:3000` for the form posts to be accepted.

## What it was run with

`zabi-components` 10.0.0, `svelte` 5.63.0, `@sveltejs/kit` 2.70.4, `tailwindcss` 4.3.5, `sveltekit-superforms` 3.1.0, `zod` 4.6.7, `valibot` 1.6.0.

The same pages were also run on `@sveltejs/kit` 3.7.0. There the alias `$lib` is `#lib` and an import through it names the file with its extension (`#lib/signup.ts`); nothing else changes.
