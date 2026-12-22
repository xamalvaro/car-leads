import { asSession } from "@/database/database";

/** How many leads the signed-in dealer has. The database leaves out everyone else's. */
export async function countLeads(session: string): Promise<number> {
  const { rows } = await asSession(session, (database) =>
    database.query<{ count: number }>("select count(*)::int as count from app.leads"),
  );
  return rows[0].count;
}
