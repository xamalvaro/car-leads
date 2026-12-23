import { asSession } from "@/database/database";
import type { Language } from "@/language/language";

export const LEAD_STATUSES = ["new", "reached", "came_in", "sold"] as const;

export type LeadStatus = (typeof LEAD_STATUSES)[number];

export type Lead = {
  id: string;
  status: LeadStatus;
  language: Language;
  name: string;
  mobile: string | null;
  email: string | null;
  zipCode: string;
  receivedAt: Date;
};

/** The signed-in dealer's leads, newest first. The database leaves out everyone else's. */
export async function listLeads(session: string): Promise<Lead[]> {
  const { rows } = await asSession(session, (database) =>
    database.query<Lead>(
      `select id, status, language, name, mobile, email,
         zip_code as "zipCode", created_at as "receivedAt"
       from app.leads order by created_at desc, id`,
    ),
  );
  return rows;
}
