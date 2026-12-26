import Link from "next/link";
import office from "@/office/office.module.css";
import type { Language } from "@/language/language";
import { fill, type Words } from "@/words/words";
import { askedFor, askedForText } from "./askedFor";
import { dayFormat, momentFormat } from "./californiaDay";
import { ContactLinks } from "./ContactLinks";
import styles from "./leadTable.module.css";
import type { Lead } from "./leads";
import { listQuery, type ListView } from "./listView";
import { isOpen } from "./status";
import { waitingText } from "./urgency";

type Props = { leads: Lead[]; view: ListView; language: Language; words: Words };

export function LeadTable({ leads, view, language, words }: Props) {
  const { contact, dealerHome, leadPage, leadStatus, languageNames } = words;
  if (!leads.length) return <p>{dealerHome.none}</p>;

  const time = momentFormat(language);
  const day = dayFormat(language);
  const days = (moments: Date[]) =>
    new Intl.ListFormat(`${language}-US`).format(new Set(moments.map((moment) => day.format(moment))));

  return (
    <table className={`${office.table} ${styles.leads}`}>
      <thead>
        <tr>
          <th>{dealerHome.shopper}</th>
          <th>{dealerHome.askedFor}</th>
          <th>{dealerHome.contact}</th>
          <th>{dealerHome.status}</th>
          <th>{dealerHome.received}</th>
        </tr>
      </thead>
      <tbody>
        {leads.map((lead) => (
          <tr key={lead.id}>
            <th scope="row">
              <Link className={office.contact} href={`/${language}/dealer/leads/${lead.id}${listQuery(view)}`}>
                {lead.name}
              </Link>
              <span className={office.under}>{languageNames[lead.language]}, {lead.zipCode}</span>
              {lead.alsoAsked.length > 0 && (
                <span className={office.under}>
                  {fill(leadPage.alsoAsked, { day: days(lead.alsoAsked) })}
                </span>
              )}
            </th>
            <td className={styles.asked}>
              <strong data-coming={askedFor(lead).coming}>{askedForText(lead, language, words)}</strong>
              {isOpen(lead.status) && askedFor(lead).passed && (
                <strong className={office.under}>{dealerHome.dayPassed}</strong>
              )}
              {lead.timing && <span className={office.under}>{contact.timings[lead.timing]}</span>}
            </td>
            <td>
              <ContactLinks {...lead} />
            </td>
            <td className={styles.status}>
              <span className={office.tag} data-tag={lead.status}>
                {leadStatus[lead.status]}
              </span>
              <span className={office.under}>
                {waitingText(lead, lead.lastSentAt !== null, language, words)}
              </span>
              {lead.status === "new" && lead.tries > 0 && (
                <span className={office.under}>
                  {fill(dealerHome.tries, { count: String(lead.tries) })}
                </span>
              )}
              {lead.lastSentAt && (
                <span className={office.under}>
                  {fill(dealerHome.carsSent, {
                    count: String(lead.carsSent), day: day.format(lead.lastSentAt),
                  })}
                </span>
              )}
              {lead.unconfirmed && (
                <strong className={office.under}>{dealerHome.unconfirmed}</strong>
              )}
            </td>
            <td data-label={dealerHome.received}>{time.format(lead.receivedAt)}</td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}
