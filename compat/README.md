# The SvelteKit 2 compatibility gate

`npm run test:compat`, from the root of the repository. RELEASING.md § "The SvelteKit 2 gate" says what it does,
what a pass shows and what it does not, how to add a profile and how to move the floor.

| Path | What it is |
| --- | --- |
| `run.js` | The command: build, pack, and for each profile install, pages, check, build, browser, dev. Flags at the top. |
| `profiles.json` | The sets of versions the app is installed with, and the dev messages each one expects. |
| `sveltekit-2/` | The app, written for SvelteKit 2.0. `package.json` holds the floor: exact versions. |
| `sveltekit-2/_svelte.config.js`, `_vite.config.ts` | The app's configuration. They get their real names in the copy that is run, so the main `npm run check` does not try to load them here. |
| `sveltekit-2/src/routes/extra`, `kit` | Pages written by hand: components no docs example draws, and what depends on SvelteKit. |
| `sveltekit-2/tests` | The Playwright tests, run with this repository's Playwright against the built app and the dev server. |
| `generate-pages.js` | Copies the docs site's live examples into the app as imports of the package, and checks that every exported component has a page. |
| `coverage.json` | The exceptions to that check, each with a reason, and what the examples use that the package does not export. |
| `locks/` | What each profile resolved to in the last accepted run. Compared on every run; installed with `--locked`. |
| `.work/` | Not in git. The tarball, the app of each profile and the logs of a run. |

The app cannot be started from `sveltekit-2/` itself: its component pages and the package come from a run. To
work on it, run `npm run test:compat -- --profile floor --keep` and use `compat/.work/floor`, which is a complete
app (`npx vite dev` there).
