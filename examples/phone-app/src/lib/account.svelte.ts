import { notes } from "#lib/notes.svelte.ts";

/** Who is signed in; `null` is nobody. */
export const session = $state<{ account: { email: string; hasSubscription: boolean } | null }>({
    account: { email: "sam@example.com", hasSubscription: true },
});

/**
 * Stands in for the request to your server, which does the deleting:
 *
 * - It deletes the account of the session it has verified, never one named in
 *   the request. The key that may delete accounts stays on the server: whatever
 *   is in the app can be read by anyone who has it.
 * - It can be asked twice. When the first answer was lost, the account may be
 *   gone already: for a session it once gave out itself, answer that it is done.
 * - With Sign in with Apple it also revokes the person's token.
 *
 * Reject for anything but a clear answer that the account is deleted.
 */
export async function deleteAccount(): Promise<void> {
    await new Promise((resolve) => setTimeout(resolve, 800));
}

/** Takes the person out of this phone: the session, and all the app has kept. Add what yours keeps, such as a database or files. */
export function forgetAccount(): void {
    session.account = null;
    notes.list = [];
    localStorage.clear();
    sessionStorage.clear();
}
