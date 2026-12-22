import forms from "@/forms/forms.module.css";
import type { Words } from "@/words/words";
import { changePaused } from "./actions";
import type { Dealer } from "./dealers";

type Props = { dealer: Dealer; words: Words["admin"]; languageNames: Words["languageNames"] };

/** One dealer on the admin screen, with the button that pauses or resumes it. */
export function DealerCard({ dealer, words, languageNames }: Props) {
  const change = dealer.paused ? words.resume : words.pause;

  return (
    <li className={forms.panel}>
      <div className={forms.bar}>
        <div>
          <h2 className={forms.title}>{dealer.name}</h2>
          <p>{dealer.paused ? words.paused : words.active}</p>
        </div>
        <form action={changePaused.bind(null, dealer.id, !dealer.paused)}>
          <button className={forms.quietButton} aria-label={`${change} ${dealer.name}`}>
            {change}
          </button>
        </form>
      </div>
      <dl className={forms.facts}>
        <div>
          <dt>{words.email}</dt>
          <dd>{dealer.emails.join(", ")}</dd>
        </div>
        <div>
          <dt>{words.zipCodes}</dt>
          <dd>{dealer.zipCodes.join(", ")}</dd>
        </div>
        <div>
          <dt>{words.languages}</dt>
          <dd>{dealer.languages.map((language) => languageNames[language]).join(", ")}</dd>
        </div>
      </dl>
    </li>
  );
}
