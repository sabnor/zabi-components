/**
 * Stands in for the purchase plugin of your choice and for your server.
 * Nothing here buys anything: replace the three functions, and keep their
 * shape or change the page.
 *
 * What the app is told only changes what the screen says. The server gives
 * access: the app sends it the transaction Apple signed, the server checks the
 * signature and asks Apple whether it still holds, and saves what the account
 * may use. Each request for something paid is checked there, not in the app.
 */
export interface Plan {
    id: string;
    name: string;
    /** As the App Store formats it, in the person's currency. Never written by hand. */
    price: string;
    period: string;
}

export async function loadPlans(): Promise<Plan[]> {
    return [
        { id: "plus.yearly", name: "Yearly", price: "€24.99", period: "year" },
        { id: "plus.monthly", name: "Monthly", price: "€2.99", period: "month" },
    ];
}

/**
 * - `bought`: your server has verified the transaction and given access.
 * - `pending`: someone else has to approve it, as a parent does with Ask to
 *   Buy, or the bank does. Nothing is bought yet. The answer comes later, also
 *   when the app has been closed: listen for transactions from its start.
 * - `cancelled`: the person closed Apple's sheet, which is not an error.
 */
export async function buy(_planId: string): Promise<"bought" | "pending" | "cancelled"> {
    await new Promise((resolve) => setTimeout(resolve, 800));
    return "cancelled";
}

/** Whether there was something to restore, and your server has verified it. */
export async function restore(): Promise<boolean> {
    await new Promise((resolve) => setTimeout(resolve, 800));
    return false;
}
