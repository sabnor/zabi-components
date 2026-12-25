/**
 * What a `ConnectionStatus` says. An app in another language passes its own
 * words through `strings`, or sets them once for the whole app with
 * `<ZabiStringsProvider strings={{ connectionStatus: … }}>`.
 */
export interface ConnectionStatusStrings {
    /** Shown and read out when the connection has been gone for `delay`. */
    lost: string;
    /** Shown for a few seconds and read out when it is back. */
    restored: string;
}

export const DEFAULT_CONNECTION_STATUS_STRINGS: ConnectionStatusStrings = {
    lost: "No connection",
    restored: "Connected again",
};

/** How long a drop may last before it is told, in milliseconds. */
export const CONNECTION_DELAY = 3000;

/** How long the return is shown. Longer than the few words take to read; nothing is lost with it. */
export const CONNECTION_RESTORED_FOR = 4000;
