import { UNSURE, type Amount } from "@/budgetPlan/budgetPlan";
import { asSession } from "@/database/database";
import type { Language } from "@/language/language";
import type { NewLead } from "./newLead";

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

export type Consent = { wording: string; formVersion: string };

/**
 * Saves a lead together with the shopper's consent. False if the dealer is not a
 * match for this shopper, or no longer.
 */
export async function createLead(
  lead: NewLead,
  language: Language,
  consent: Consent,
  mobileConfirmed: boolean,
): Promise<boolean> {
  const { answers, ad } = lead;
  const dollars = (amount: Amount) => (amount === UNSURE ? null : amount);
  const row = {
    dealer_id: lead.dealerId,
    language,
    zip_code: lead.zipCode,
    name: lead.name,
    mobile: lead.mobile,
    mobile_confirmed: mobileConfirmed,
    email: lead.email,
    contact_method: lead.contactMethod,
    wanted_car: lead.wantedCar,
    request: lead.request,
    visit_day: lead.visitDay,
    visit_time: lead.visitTime,
    call_time: lead.callTime,
    trade_in: lead.tradeIn,
    payment: lead.payment,
    income_range: lead.incomeRange,
    income_source: lead.incomeSource,
    income_time: lead.incomeTime,
    car_use: answers.carUse,
    total: answers.total,
    insurance: dollars(answers.insurance),
    gas: dollars(answers.gas),
    down_payment: dollars(answers.downPayment),
    timing: answers.timing,
    ad_source: ad.source,
    ad_campaign: ad.campaign,
    ad_content: ad.content,
  };
  const { rows } = await asSession(null, (database) =>
    database.query<{ saved: boolean }>("select app.create_lead($1, $2, $3) as saved", [
      row,
      consent.wording,
      consent.formVersion,
    ]),
  );
  return rows[0].saved;
}
