import Link from "next/link";
import office from "@/office/office.module.css";
import type { Language } from "@/language/language";
import { fill, type Words } from "@/words/words";
import { askedFor, askedForText } from "./askedFor";
import { dayFormat, momentFormat } from "./californiaDay";
import { ContactLinks } from "./ContactLinks";
import styles from "./leadTable.module.css";
import type { Lead } from "./leads";
import { timeSince } from "./urgency";

type Props = { leads: Lead[]; language: Language; words: Words };

export function LeadTable({ leads, language, words }: Props) {
  const { contact, dealerHome, leadStatus, languageNames } = words;
  if (!leads.length) return <p>{dealerHome.none}</p>;

  const time = momentFormat(language);
  const day = dayFormat(language);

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
              <Link className={office.contact} href={`/${language}/dealer/leads/${lead.id}`}>
                {lead.name}
              </Link>
              <span className={office.under}>{languageNames[lead.language]}, {lead.zipCode}</span>
            </th>
            <td className={styles.asked}>
              <strong data-coming={askedFor(lead).coming}>{askedForText(lead, language, words)}</strong>
              {lead.timing && <span className={office.under}>{contact.timings[lead.timing]}</span>}
            </td>
            <td>
              <ContactLinks {...lead} />
            </td>
            <td className={styles.status}>
              <span className={office.tag} data-tag={lead.status}>
                {leadStatus[lead.status]}
              </span>
              {lead.status === "new" && (
                <span className={office.under}>
                  {fill(dealerHome.waiting, { time: timeSince(lead.receivedAt, language) })}
                </span>
              )}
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
