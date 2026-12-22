import { Pool } from "pg";
import { createSignInLink, startSession } from "@/signIn/signIn";
import { ownerAddress, PORTS } from "../../database/addresses.mts";

/** The database owner, whom the access rules do not stop. For setup and for checking. */
export const owner = new Pool({ connectionString: ownerAddress(PORTS.databaseTests) });

/** Signs in the way a person does, with a link. */
export async function signInAs(email: string) {
  const link = await createSignInLink(email);
  const session = link && (await startSession(link.token));
  if (!session) throw new Error(`Could not sign in as ${email}`);
  return session;
}
