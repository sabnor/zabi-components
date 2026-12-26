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
