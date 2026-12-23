import forms from "@/forms/forms.module.css";
import office from "@/office/office.module.css";
import type { Words } from "@/words/words";
import { changePaused } from "./actions";
import type { Dealer } from "./dealers";

type Props = { dealers: Dealer[]; words: Words["admin"]; languageNames: Words["languageNames"] };

/** The dealers on the admin screen, each with a button that pauses or resumes it. */
export function DealerTable({ dealers, words, languageNames }: Props) {
  if (!dealers.length) return <p>{words.none}</p>;

  return (
    <table className={office.table}>
      <thead>
        <tr>
          <th>{words.dealer}</th>
          <th>{words.status}</th>
          <th>{words.zipCodes}</th>
          <th>{words.languages}</th>
          <th>{words.change}</th>
        </tr>
      </thead>
      <tbody>
        {dealers.map(({ id, name, paused, emails, zipCodes, languages }) => {
          const change = paused ? words.resume : words.pause;
          return (
            <tr key={id}>
              <th scope="row">
                {name}
                <span className={office.under}>{emails.join(", ")}</span>
              </th>
              <td>
                <span className={office.tag} data-tag={paused ? "paused" : "active"}>
                  {paused ? words.paused : words.active}
                </span>
              </td>
              <td data-label={words.zipCodes}>{zipCodes.join(", ")}</td>
              <td data-label={words.languages}>{languages.map((language) => languageNames[language]).join(", ")}</td>
              <td>
                <form action={changePaused.bind(null, id, !paused)}>
                  <button className={forms.quietButton} aria-label={`${change} ${name}`}>
                    {change}
                  </button>
                </form>
              </td>
            </tr>
          );
        })}
      </tbody>
    </table>
  );
}
