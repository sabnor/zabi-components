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
