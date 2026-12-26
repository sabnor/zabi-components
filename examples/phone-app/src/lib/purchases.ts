/**
 * Stands in for the purchase plugin of your choice. Nothing here buys
 * anything: replace the three functions, and keep their shape or change the page.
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

/** `cancelled`: the person closed Apple's sheet, which is not an error. */
export async function buy(_planId: string): Promise<"bought" | "cancelled"> {
    await new Promise((resolve) => setTimeout(resolve, 800));
    return "cancelled";
}

/** Whether there was something to restore. */
export async function restore(): Promise<boolean> {
    await new Promise((resolve) => setTimeout(resolve, 800));
    return false;
}
