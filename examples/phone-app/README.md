# Phone app example

A SvelteKit app built as static files and packaged for iPhone with Capacitor. The guide that explains it is [Phone apps](../../docs/PHONE-APPS.md); its code blocks are these files, and `tests/agent-docs.test.ts` fails when one differs.

| File | What it shows |
|---|---|
| `src/lib/native.ts` | `ZabiPlatformProvider`'s functions on Capacitor's plugins, and a share sheet |
| `src/routes/+page.svelte` | Pull to refresh, swipe actions, a question before deleting |
| `src/routes/settings/delete-account/` | Deleting an account |
| `src/routes/plus/` | A purchase screen with "Restore purchases" |

`src/lib/account.svelte.ts` and `src/lib/purchases.ts` stand in for a server and a purchase plugin. Nothing is deleted or bought.

## Run it

```bash
npm install
npm run dev        # in a browser
npm run ios:add    # builds, and makes the Xcode project in ios/, once
npm run ios:sync   # after every change
npm run ios:open   # on a Mac with Xcode
```

Capacitor 9's command line needs Node 24. The example asks for `zabi-components` 10.0.0, the first with `ZabiPlatformProvider`. To try it with the library as it is in this repository, build and pack that (`npm run build:lib && npm pack`) and install the file here: `npm install ../../zabi-components-<version>.tgz`.

## What it was run with

Node 24.24.0 and 22.23.5, `svelte` 5.63.0, `@sveltejs/kit` 3.7.0, `@sveltejs/adapter-static` 4.0.2, `tailwindcss` 4.3.5, Capacitor 9.2.1, and `zabi-components` packed from this repository. On Linux: `npm run check`, `npm run build`, `npx cap add ios` and `npx cap sync ios` ran without an error, and the build was used in Chromium at the size of a phone. It has not been built in Xcode or run on an iPhone.
