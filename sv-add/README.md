# zabi-components-sv

The [Svelte CLI](https://svelte.dev/docs/cli) add-on for [zabi-components](https://www.npmjs.com/package/zabi-components), a Svelte 5 component library you can make your own: one theme sets the font, corners, shadows and colors.

```bash
npx sv add zabi-components-sv
```

The CLI's documented form for a new project (not run before this release):

```bash
npx sv create my-app --add tailwindcss zabi-components-sv
```

This is a community add-on: the Svelte CLI downloads it from npm and runs it. The CLI's documentation says it asks before running one.

## What it does

The steps of the library's [getting-started guide](https://zabi-components.vercel.app/docs/getting-started.md), and nothing else:

1. Adds `zabi-components` to `dependencies`, at `^10.0.0`.
2. Adds `@lucide/svelte`, the icon package, at the range the library itself depends on (`>=0.544.0 <1.0.0`), so the app and the library use one copy. An app that already has it keeps its version.
3. Imports the two theme files after Tailwind in the app's global stylesheet:

   ```css
   @import "tailwindcss";
   @import "zabi-components/theme-only";
   @import "zabi-components/theme-dark-only";
   ```

   `theme-only` tells Tailwind to scan the package's components, so no `@source` line is written.

It has no options and asks no questions.

## What it needs

- Svelte 5. The add-on does not run in a Svelte 4 project.
- Tailwind CSS v4. In a project without Tailwind, the CLI runs its own `tailwindcss` add-on first. A project that already has Tailwind keeps its set-up: the add-on looks for the stylesheet that has `@import "tailwindcss"` (`src/routes/layout.css`, then `src/app.css`, then any other stylesheet under `src/`) and adds the two lines there, in that file's quote style.

It stops, and changes nothing, when:

- no stylesheet imports Tailwind;
- the project is on Tailwind CSS v3 (`@tailwind base`);
- a stylesheet already imports `zabi-components/css` (or `zabi-components/dist/zabi-components.css`, its older name), the compiled stylesheet for apps without Tailwind. An app uses that or the theme files, never both.

A stylesheet that already imports a theme file under another of its names keeps it: `zabi-components/theme`, `theme-core` and the `zabi-components/dist/…` paths are the same light theme as `theme-only`, and likewise for dark. The add-on then adds only the file that is missing, the other of that pair.

Running it a second time changes nothing.

## What it leaves to you

- Phones: add `viewport-fit=cover` to the viewport meta tag in `src/app.html`, so the browser reports the safe-area insets the bars keep clear of. The guide has the line.
- Another language than English: wrap the root layout in `ZabiStringsProvider`. See the library's guide on texts.
- No Tailwind at all: import `zabi-components/css` by hand instead. This add-on is for the Tailwind set-up.

## Versions

The major of this package is the major of `zabi-components` it installs. It is written against `sv` 1.12 and imports nothing but `sv`.

## Development

The source is three files, `index.js`, `stylesheet.js` and `range.js`, with no build step. From this folder:

```bash
npm install
npm test
```

`npm test` scaffolds SvelteKit and plain Vite projects with `sv/testing`, applies the add-on and reads the files it wrote. To try it by hand in a project:

```bash
npx sv add file:/path/to/zabi-components/sv-add
```

## License

MIT
