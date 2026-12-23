import office from "@/office/office.module.css";
import type { Language } from "@/language/language";
import type { Words } from "@/words/words";
import type { Lead } from "./leads";

type Props = { leads: Lead[]; language: Language; words: Words };

export function LeadTable({ leads, language, words }: Props) {
  const { dealerHome, leadStatus, languageNames } = words;
  if (!leads.length) return <p>{dealerHome.none}</p>;

  // The dealers are in Southern California, wherever the server runs.
  const time = new Intl.DateTimeFormat(`${language}-US`, {
    timeZone: "America/Los_Angeles",
    month: "short",
    day: "numeric",
    hour: "numeric",
    minute: "2-digit",
  });

  // A shopper typed the mobile and email, so only plain ones go into the links.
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
            <th scope="row">{lead.name}</th>
            <td>
              <span className={office.tag} data-tag={lead.status}>
                {leadStatus[lead.status]}
              </span>
            </td>
            <td>
              {lead.mobile && (
                <a className={office.contact} href={`tel:${lead.mobile.replace(/[^\d+]/g, "")}`}>{lead.mobile}</a>
              )}
              {lead.email && (
                <a className={office.contact} href={`mailto:${encodeURIComponent(lead.email)}`}>{lead.email}</a>
              )}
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
