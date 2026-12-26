/**
 * Stands in for your server. The real one deletes the account and what belongs
 * to it, and with Sign in with Apple also revokes the person's token.
 */
export async function deleteAccount(): Promise<void> {
    await new Promise((resolve) => setTimeout(resolve, 800));
}

export const account = { email: "sam@example.com", hasSubscription: true };
