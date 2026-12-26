import { createSignInLink, startSession } from "@/signIn/signIn";

/** Signs in the way a person does, with a link. */
export async function signInAs(email: string) {
  const link = await createSignInLink(email);
  const session = link && (await startSession(link.token));
  if (!session) throw new Error(`Could not sign in as ${email}`);
  return session;
}
