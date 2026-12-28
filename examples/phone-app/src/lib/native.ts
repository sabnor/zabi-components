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

let openedAt = -Infinity;

async function openPage(url: string): Promise<void> {
    // The page slides in over the app. Until it covers the links, a second press would open another one.
    if (performance.now() - openedAt < 1000) return;
    openedAt = performance.now();
    // The App Store's own pages, such as the subscriptions, belong to the system. Capacitor hands it a new window.
    if (new URL(url).hostname === "apps.apple.com") window.open(url, "_blank");
    // The browser no longer opens the link, so a failure needs another way out.
    else await Browser.open({ url }).catch(() => window.open(url, "_blank"));
}

/** What the components get in the app. In a browser it is empty, and they work as on any web page. */
export const native: ZabiPlatform = Capacitor.isNativePlatform()
    ? {
          haptic: ({ moment }) => vibrate(moment),
          copy: ({ text }) => Clipboard.write({ string: text }),
          openLink: ({ url }) => openPage(url),
      }
    : {};

/** Opens the share sheet. `url` is an address on your website: the app's own, `capacitor://localhost`, opens nowhere else. */
export async function share(content: { title: string; text?: string; url?: string }): Promise<void> {
    if (!(await Share.canShare()).value) return;
    try {
        await Share.share(content);
    } catch (error) {
        // Closing the sheet without sharing rejects with this, and is not an error. The rest is for the caller to say.
        if (!(error instanceof Error && error.message === "Share canceled")) throw error;
    }
}
