import Link from "next/link";
import office from "@/office/office.module.css";
import type { Language } from "@/language/language";
import { fill, type Words } from "@/words/words";
import { momentFormat } from "./californiaDay";
import { ContactLinks } from "./ContactLinks";
import type { Lead } from "./leads";

type Props = { leads: Lead[]; language: Language; words: Words };

export function LeadTable({ leads, language, words }: Props) {
  const { dealerHome, leadStatus, languageNames } = words;
  if (!leads.length) return <p>{dealerHome.none}</p>;

  const time = momentFormat(language);

  return (
    <table className={office.table}>
      <thead>
        <tr>
          <th>{dealerHome.shopper}</th>
          <th>{dealerHome.status}</th>
          <th>{dealerHome.contact}</th>
          <th>{dealerHome.language}</th>
          <th>{dealerHome.zipCode}</th>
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
              {lead.carsSent > 0 && (
                <span className={office.under}>
                  {fill(dealerHome.carsSent, { count: String(lead.carsSent) })}
                </span>
              )}
            </th>
            <td>
              <span className={office.tag} data-tag={lead.status}>
                {leadStatus[lead.status]}
              </span>
            </td>
            <td>
              <ContactLinks {...lead} />
            </td>
            <td data-label={dealerHome.language}>{languageNames[lead.language]}</td>
            <td data-label={dealerHome.zipCode}>{lead.zipCode}</td>
            <td data-label={dealerHome.received}>{time.format(lead.receivedAt)}</td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}
