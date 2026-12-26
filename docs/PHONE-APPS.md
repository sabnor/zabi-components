# Phone apps

A SvelteKit app built as static files can be packaged as an iPhone app: [Capacitor](https://capacitorjs.com) puts the files in a native app that shows them in a web view. This guide is what to set up, what the components do by themselves there, and what to try on a phone.

The code is that of [examples/phone-app](../examples/phone-app/README.md), a small app that was built, and added and synced with Capacitor's command line on Linux. It has not been built in Xcode or run on an iPhone. What this guide says about iOS comes from the source of Capacitor 9.2.1; [what to try on an iPhone](#what-to-try-on-an-iphone) lists what nobody has seen yet.

## Setup

You need Node 24 for Capacitor 9's command line, and a Mac with Xcode to build and run the app. The project Capacitor makes is for iOS 16.0 and later. Tailwind CSS v4 needs Safari 16.4, so raise the deployment target to 16.4 in Xcode.

```bash
npm install @capacitor/core @capacitor/ios @capacitor/haptics @capacitor/clipboard @capacitor/share @capacitor/browser
npm install -D @capacitor/cli @sveltejs/adapter-static
```

### A build of one page

Capacitor answers every address without a file ending with `index.html`, also when it loads the page again after the phone has taken the memory of the web view. So the build is one page that draws every address: a `fallback` called `index.html`, no server rendering and no prerendering. A page prerendered at `/` would take the same file name, and be shown at every address.

`vite.config.ts`

```ts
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
```

`src/routes/+layout.ts`

```ts
// The app has no server. Every page is drawn on the phone, and index.html is the one page in the build.
export const ssr = false;
export const prerender = false;
```

On SvelteKit 2 the same options go in `svelte.config.js`, with version 3 of `adapter-static`.

The app has no server of its own: no `+page.server.ts`, no form actions, no `+server.ts`. Handle a form in the browser and send it to your API. The page's origin is `capacitor://localhost`, so the API has to allow that origin (CORS), and a cookie from it is a third-party cookie: send a token.

### The page under the notch

`viewport-fit=cover` in the viewport tag lets the page draw under the status bar and gives the safe areas a size. `contentInset: "never"` keeps the web view from adding the same room again.

`src/app.html`

```html
<!doctype html>
<html lang="en" data-theme="auto">
	<head>
		<meta charset="utf-8" />
		<!-- viewport-fit=cover: without it every safe-area inset is 0 and the bars lie under the notch. -->
		<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover" />
		%sveltekit.head%
	</head>
	<body>
		<div style="display: contents">%sveltekit.body%</div>
	</body>
</html>
```

`capacitor.config.ts`

```ts
import type { CapacitorConfig } from "@capacitor/cli";

const config: CapacitorConfig = {
    // Your own reverse domain name. It is the app's identity in App Store Connect and cannot be changed later.
    appId: "com.example.notes",
    appName: "Notes",
    // Where adapter-static writes the build.
    webDir: "build",
    ios: {
        // The page draws under the notch and the components keep clear of it. "never" is the default; another
        // value adds the same room a second time.
        contentInset: "never",
        // A long press on a link previews a web page. In an app the link is a button to the next screen.
        allowsLinkPreview: false,
    },
};

export default config;
```

The colour of the clock follows the phone's light or dark mode. An app where the person chooses the theme sets it with `SystemBars.setStyle` from `@capacitor/core` when the theme changes.

### Long press and text size

Two things a web page does and an app does not, in the app's own CSS. The library leaves both alone, since a web page may want them.

`src/app.css`

```css
@import "tailwindcss";
@import "zabi-components/theme-only";
@import "zabi-components/theme-dark-only";

/* A long press on a button or a tab opens no menu and selects no label. The text of the page can still be selected. */
:where(a, button, label, summary, [role="button"], [role="tab"]) {
    -webkit-touch-callout: none;
    -webkit-user-select: none;
    user-select: none;
}

/*
 * The text size the person chose in the phone's settings. Only Safari and the
 * web views of Apple's systems know this font; its size becomes the root size,
 * and the components are sized in rem. The font shorthand resets the family
 * and the line height, so they are set again.
 */
@supports (font: -apple-system-body) {
    html {
        font: -apple-system-body;
        font-family: var(--font-sans);
        line-height: 1.5;
    }
}
```

With that font the root size is 17px at the phone's standard setting, and not 16px, so everything in `rem` is 6% larger than in a browser.

Then build, add the iOS project once, and sync after every build:

```bash
npm run build
npx cap add ios
npx cap sync ios
npx cap open ios
```

Commit the `ios` folder in your own app: the settings, the icons and the privacy manifest are in it.

## What keeps clear of what

Nothing is needed for these beyond `viewport-fit=cover`. The table is from the components' code.

| Edge | Components |
|---|---|
| Status bar and notch | AppBar, AppShell, BottomSheet at full height, Modal with `fullScreen`, PhotoViewer, Toaster at the top, ConnectionStatus |
| Home indicator | BottomTabBar, AppShell, BottomSheet, SlideUp, Drawer, Modal with `fullScreen`, PhotoViewer, StickyActionBar, FloatingActionButton, UnsavedChangesBar, Toaster, Page |
| Keyboard | BottomSheet, SlideUp, Modal, Drawer, CommandPalette, StickyActionBar, Toaster |

Two do not keep clear of the status bar yet (G79 and G80 in the repository's `docs/GAPS.md`). **Drawer** draws its title and close button under it: use a BottomSheet on a phone. **TopNavbar** adds no room at the top by itself: use an AppBar, or give it `class="pt-[env(safe-area-inset-top)]"`.

Start from AppShell with an AppBar as `header` and a BottomTabBar as `footer`. An iPhone has no Back button, and Capacitor does not turn on the swipe from the edge, so a page below a tab needs `backHref` on its AppBar. `createBackToClose` is for browsers and Android; on iOS it does no harm.

## Vibration, clipboard and links: `ZabiPlatformProvider`

Put it around the app and hand it your functions. Each is optional, and what you leave out works as in a browser. The library depends on no wrapper: these are your functions, with any plugin you like.

`src/lib/native.ts`

```ts
import { Browser } from "@capacitor/browser";
import { Clipboard } from "@capacitor/clipboard";
import { Capacitor } from "@capacitor/core";
import { Haptics, ImpactStyle, NotificationType } from "@capacitor/haptics";
import { Share } from "@capacitor/share";
import type { ZabiHapticMoment, ZabiPlatform } from "zabi-components";

async function vibrate(moment: ZabiHapticMoment): Promise<void> {
    switch (moment) {
        case "selection":
            // On iOS `selectionChanged` does nothing before `selectionStart`.
            await Promise.all([Haptics.selectionStart(), Haptics.selectionChanged(), Haptics.selectionEnd()]);
            return;
        case "toggle":
        case "pull-to-refresh":
            return Haptics.impact({ style: ImpactStyle.Light });
        case "swipe-action":
            return Haptics.impact({ style: ImpactStyle.Medium });
        case "destructive-confirm":
            return Haptics.notification({ type: NotificationType.Warning });
        // No `default`: a moment a later version adds does nothing until you choose.
    }
}

/** What the components get in the app. In a browser it is empty, and they work as on any web page. */
export const native: ZabiPlatform = Capacitor.isNativePlatform()
    ? {
          haptic: ({ moment }) => vibrate(moment),
          copy: ({ text }) => Clipboard.write({ string: text }),
          openLink: async ({ url }) => {
              // The App Store's own pages, such as the subscriptions, belong to the system. Capacitor hands it a new window.
              if (new URL(url).hostname === "apps.apple.com") window.open(url, "_blank");
              else await Browser.open({ url });
          },
      }
    : {};

/** Opens the share sheet. `url` is an address on your website: the app's own, `capacitor://localhost`, opens nowhere else. */
export async function share(content: { title: string; text?: string; url?: string }): Promise<void> {
    if (!(await Share.canShare()).value) return;
    // Closing the sheet without sharing rejects too, and is not an error.
    await Share.share(content).catch(() => {});
}
```

```svelte
<!-- src/routes/+layout.svelte -->
<ZabiPlatformProvider {...native}>
    <AppShell>…</AppShell>
</ZabiPlatformProvider>
```

- **`haptic({ moment })`** is called when the person does one of five things: `selection` (another segment of a SegmentedControl), `toggle` (a Toggle), `swipe-action` (an action of a SwipeableListItem), `pull-to-refresh` (pulled far enough, once in a pull) and `destructive-confirm` (the confirm button of a ConfirmDialog with `variant="danger"`). Not for a change your code makes. Without the function nothing vibrates. A minor release may add a moment.
- **`copy({ text })`** is used by CopyButton and CodeBlock. Throw or reject when it failed, and the button says so.
- **`openLink({ url })`** gets every press of a link to another site (`http:` or `https:`, another origin), with or without `target="_blank"`, also in your own markup. A handler of yours that calls `preventDefault()` keeps the link. Links with `download`, `mailto:` and `tel:` are left alone.

There is no function for sharing, because no component shares: call your own from a Button or an action, as `share` above.

## What differs from a browser

| | In the app | What to do |
|---|---|---|
| Link to another site | Capacitor cancels it and opens Safari, so the person leaves the app. SvelteKit has already noted that the page is on its way out, and does not ask `beforeNavigate` at the next navigation: a guard for unsaved changes is skipped once. | Give `openLink`. The person stays in the app and the guard works. |
| `target="_blank"` | On another site: opens Safari, as above. On a page of the app: nothing opens, since the system knows no `capacitor:` address. | No `target` on your own pages. |
| Address to share or copy | `location.href` is `capacitor://localhost/…`, which opens nowhere else. | Build it from your website's address. |
| Clipboard | CopyButton uses the browser's, which may be missing where the page does not count as secure. The button then says it could not copy. | Give `copy`. |
| Vibration | WebKit has no `navigator.vibrate`. | Give `haptic`. |
| Download (`download`, `blob:`) | Capacitor has no code for downloads. No component starts one; Button, IconButton and Chip pass the attribute on. | Write the file with `@capacitor/filesystem` and share it. |
| Choosing files | FileUpload and ImageUpload use the system's own chooser. It offers the camera, and iOS ends an app that opens it without saying why. | Put `NSCameraUsageDescription` in `Info.plist`; Capacitor's template has none. |
| Being offline | The app itself starts without a network, and ConnectionStatus asks `navigator.onLine`. | For the phone's own answer, pass `online` from `@capacitor/network`. |
| Back | No button and no swipe from the edge. | `backHref` on the AppBar. |
| Hover | Hover styles apply only where the device hovers. Tooltip opens on a tap. | Nothing. |
| Height of the screen | The components use `dvh`. There are no browser bars, so `100vh` is the same. | Nothing. |
| Light and dark, less motion, more contrast | Media queries, as in Safari. `data-theme="auto"` follows the phone. | Nothing. |
| Full screen | No component asks for it. PhotoViewer covers the page. | Nothing. |

## Delete my account

Apple requires an app in which people can make an account to let them delete it there: [guideline 5.1.1(v)](https://developer.apple.com/app-store/review/guidelines/#5.1.1) and [Offering account deletion in your app](https://developer.apple.com/support/offering-account-deletion-in-your-app/). In short:

- Easy to find, normally in the account settings, and not harder than it needs to be. Asking for a password or a code is allowed.
- The whole account and its data, not a pause. Say what the law makes you keep, and how long it takes if it is not done at once.
- With a subscription: say that Apple goes on billing until it is cancelled, and link to where that is done. Deleting has to be possible all the same.
- With Sign in with Apple: revoke the person's token on your server.

A page of its own, with a ConfirmDialog, does it. The dialog shows that it works, stays open when it fails and cannot be answered twice.

`src/routes/settings/delete-account/+page.svelte`

```svelte
<script lang="ts">
    import { Alert, Button, ConfirmDialog, pushToast } from "zabi-components";
    import { goto } from "$app/navigation";
    import { account, deleteAccount } from "#lib/account.ts";

    let asking = $state(false);
    let failed = $state(false);

    async function remove() {
        failed = false;
        // A rejection keeps the dialog open and goes to `onerror`.
        await deleteAccount();
        await goto("/", { replace: true });
        pushToast({ type: "success", message: "Your account has been deleted" });
    }
</script>

<div class="flex flex-col gap-3 text-body">
    <p>This deletes the account {account.email} and everything in it:</p>
    <ul class="list-disc space-y-1 ps-5">
        <li>your notes, on every device</li>
        <li>notes you have shared with others</li>
        <li>your name and email address</li>
    </ul>
    <p>The account is deleted at once, and you cannot get it back. We keep receipts for seven years, because the law says so.</p>
</div>

{#if account.hasSubscription}
    <Alert
        variant="warning"
        title="Your subscription goes on"
        message="Apple bills it, and deleting the account does not stop it. Cancel it first."
        live={false}
    />
    <Button variant="outline" href="https://apps.apple.com/account/subscriptions">Manage the subscription</Button>
{/if}

<Button variant="danger" onclick={() => (asking = true)}>Delete account…</Button>

<ConfirmDialog
    bind:open={asking}
    variant="danger"
    title="Delete your account?"
    message="Your notes are deleted now, on every device. You cannot get them back."
    confirmLabel="Delete account"
    cancelLabel="Keep account"
    onconfirm={remove}
    oncancel={() => (failed = false)}
    onerror={() => (failed = true)}
>
    {#if failed}
        <Alert variant="error" message="The account was not deleted. Check the connection and try again." />
    {/if}
</ConfirmDialog>
```

## A purchase screen

Something digital that is used in the app is normally sold through Apple's in-app purchase. The library has no purchase component: this is a RadioGroup, two Buttons and an Alert, and what may be said is between you and Apple. Before you send it in, read [guideline 3.1](https://developer.apple.com/app-store/review/guidelines/#in-app-purchase) and [Auto-renewable subscriptions](https://developer.apple.com/app-store/subscriptions/). They ask for:

- a way to restore purchases, or to sign in, for someone who has already paid;
- the name, the length and what is included, and the full price that is billed as the most prominent price;
- for a free trial, how long it is and what it costs afterwards;
- links to your terms and your privacy policy, in the app and in the App Store.

Take the price as the App Store writes it, never typed by hand. "Restore purchases" stays when the prices fail to load, and says so when there was nothing to restore.

`src/routes/plus/+page.svelte`

```svelte
<script lang="ts">
    import { onMount } from "svelte";
    import { Alert, Button, RadioGroup, Skeleton } from "zabi-components";
    import { buy, loadPlans, restore, type Plan } from "#lib/purchases.ts";

    let plans = $state<Plan[]>([]);
    let chosen = $state("");
    let busy = $state<"load" | "buy" | "restore" | null>("load");
    let answer = $state<{ variant: "success" | "info" | "error"; message: string }>();

    const plan = $derived(plans.find((candidate) => candidate.id === chosen));

    /** One request to the App Store at a time, and an answer for each way it can end. */
    async function ask(what: "load" | "buy" | "restore", request: () => Promise<typeof answer>) {
        busy = what;
        answer = undefined;
        try {
            answer = await request();
        } catch {
            answer = { variant: "error", message: "The App Store did not answer. Check the connection and try again." };
        } finally {
            busy = null;
        }
    }

    const load = () =>
        ask("load", async () => {
            plans = await loadPlans();
            chosen = plans[0]?.id ?? "";
            return undefined;
        });
    const subscribe = () =>
        ask("buy", async () => {
            const result = await buy(chosen);
            return result === "bought" ? { variant: "success", message: "You have Notes Plus. Thank you!" } : undefined;
        });
    const restorePurchases = () =>
        ask("restore", async () =>
            (await restore())
                ? { variant: "success", message: "Notes Plus is back on this phone." }
                : { variant: "info", message: "There is nothing to restore for this Apple account." },
        );

    onMount(() => void load());
</script>

<div class="flex flex-col gap-2">
    <h2 class="text-lg font-semibold text-headline">Notes on all your devices</h2>
    <p class="text-body">Notes Plus keeps your notes in step on every device and lets you share a list with others.</p>
</div>

{#if busy === "load"}
    <Skeleton class="h-32" />
{:else if plans.length === 0}
    <Button variant="outline" onclick={load}>Load the prices again</Button>
{:else}
    <RadioGroup
        legend="Choose a plan"
        options={plans.map(({ id, name, price, period }) => ({ value: id, label: `${price} a ${period}`, description: name }))}
        bind:value={chosen}
    />
{/if}

{#if answer}
    <Alert variant={answer.variant} message={answer.message} />
{/if}

{#if plan}
    <div class="flex flex-col gap-3">
        <Button size="lg" loading={busy === "buy"} disabled={busy === "restore"} onclick={subscribe}>
            Subscribe for {plan.price} a {plan.period}
        </Button>
        <p class="text-sm text-description">
            Renews every {plan.period} for {plan.price} until you cancel, in the phone's settings at the latest 24 hours before it renews.
        </p>
    </div>
{/if}

<!-- Always here, also when the prices did not load: someone who has paid does not need them. -->
<Button variant="outline" loading={busy === "restore"} disabled={busy === "buy"} onclick={restorePurchases}>Restore purchases</Button>

<p class="flex flex-wrap gap-x-4 text-sm">
    <a class="inline-flex min-h-11 items-center text-link underline" href="https://example.com/terms">Terms of use</a>
    <a class="inline-flex min-h-11 items-center text-link underline" href="https://example.com/privacy">Privacy policy</a>
</p>
```

`src/lib/purchases.ts` in the example stands in for a purchase plugin: it buys nothing.

## What to try on an iPhone

None of this has been seen on a phone. Try it in the app and not only in Safari, on one phone with a notch and one with a Home button, and write down the iOS version.

1. **Edges.** Upright and on its side: the bars, a BottomSheet at full height, a toast, PhotoViewer. No bar under the notch, and no gap that is there twice.
2. **Keyboard.** A field at the end of a page with a StickyActionBar, and one in a BottomSheet: the field and the button stay in sight. Does the keyboard come up when a dialog opens with focus in a field? With `@capacitor/keyboard` installed, try again: it can resize the web view.
3. **Vibration.** Each of the five moments, once each. Also with vibration turned off in the settings.
4. **Copy**, with and without `copy`: paste it in another app.
5. **Links.** Another site opens over the app and closes back to the same place. Then `mailto:` and a link to an App Store page. "Manage the subscription" opens the phone's own list.
6. **Share.** The sheet opens and closes, also when nothing is shared.
7. **Long press** on a tab, a button, a list row and a picture: no preview and no menu. Text in the page can still be selected, and SortableList still picks up a row.
8. **Text size.** The largest size in the settings, and the accessibility sizes: nothing cut off. Does the app follow a change without a restart?
9. **Pull to refresh and swipe.** They do not start by accident while scrolling, and the page does not bounce behind them.
10. **Pictures and files.** Photo library, camera and Files, with FileUpload and ImageUpload; a HEIC photo.
11. **Offline.** Flight mode while the app is open, and when it starts.
12. **Return.** Leave the app for a long while on a page below a tab, open many others, and come back: the same page is drawn.
13. **Light and dark** changed while the app is open: the clock can be read over the bar in both.
14. **VoiceOver** through one screen, a dialog and a toast. Reduce motion and Increase contrast on.
15. **A map**, if you have one: MapView draws with a worker, loaded from the app's own files.
