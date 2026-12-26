"use client";

import { Fragment, useEffect, useRef, useState, useTransition, type ReactNode } from "react";
import forms from "@/forms/forms.module.css";
import type { Language } from "@/language/language";
import office from "@/office/office.module.css";
import { fill, type Words } from "@/words/words";
import { changePaused, submitChanges, submitNewDealer } from "./actions";
import { DealerForm } from "./DealerForm";
import type { Dealer } from "./dealers";

/** A dealer with its leads in numbers. The longest wait is null if no lead is new. */
export type DealerRow = Dealer & {
  leads: { thisWeek: number; stillNew: number; longestWait: string | null };
};

type Props = {
  dealers: DealerRow[];
  /** Which dealers the admin picked. News is about what was on the screen, so it goes. */
  show: string;
  signInAddress: string;
  words: Words["admin"];
  language: Language;
  languageNames: Words["languageNames"];
};

/** What the last save did: which dealer, or "new", and the emails that can now sign in. */
type News = { about: string; emails: string[]; show: string };

const EMPTY = { name: "", emails: "", zipCodes: "", languages: [] };

/** Where the admin works: the dealers, each with its buttons, and the form to add one. */
export function DealerDesk({
  dealers, show, signInAddress, words, language, languageNames,
}: Props) {
  const [saved, setNews] = useState<News | null>(null);
  /** The dealer as it was when its form opened, so that a save sends only what changed. */
  const [editing, setEditing] = useState<Dealer | null>(null);
  /** The dealer to ask about once more, and the ZIP codes that a pause would leave empty. */
  const [asking, setAsking] = useState<{ id: string; zipCodes: string[] } | null>(null);
  const [busy, startChange] = useTransition();
  const news = saved?.show === show ? saved : null;
  const forForms = { words, language, languageNames };

  function change({ id, paused }: Dealer, seen: string[] = []) {
    setNews(null);
    startChange(async () => {
      const zipCodes = await changePaused(id, !paused, seen);
      setAsking(zipCodes.length ? { id, zipCodes } : null);
    });
  }

  function open(dealer: Dealer) {
    setNews(null);
    setAsking(null);
    setEditing(editing?.id === dealer.id ? null : dealer);
  }

  /** The button that opened something gets the focus back when that closes. */
  function focusOn(button: "edit" | "pause", id: string) {
    document.getElementById(`${button}-${id}`)?.focus();
  }

  const tellThem = (emails: string[]) =>
    fill(words.tellThem, {
      address: signInAddress,
      emails: new Intl.ListFormat(`${language}-US`, { type: "disjunction" }).format(emails),
    });

  return (
    <>
      {!dealers.length && <p>{words.none}</p>}
      {dealers.length > 0 && (
        <table className={office.table}>
          <thead>
            <tr>
              <th>{words.dealer}</th>
              <th>{words.status}</th>
              <th>{words.leads}</th>
              <th>{words.serves}</th>
              <th>{words.change}</th>
            </tr>
          </thead>
          <tbody>
            {dealers.map((dealer) => {
              const { id, name, paused, emails, zipCodes, languages, leads } = dealer;
              const pause = paused ? words.resume : words.pause;
              const isAsked = asking?.id === id;
              const isEdited = editing?.id === id;
              const isNews = news?.about === id;
              return (
                <Fragment key={id}>
                  <tr>
                    <th scope="row">
                      {name}
                      {emails.map((email) => <Email key={email} email={email} />)}
                    </th>
                    <td>
                      <span className={office.tag} data-tag={paused ? "paused" : "active"}>
                        {paused ? words.paused : words.active}
                      </span>
                    </td>
                    <td data-label={words.leads}>
                      <span className={`${office.under} ${office.numbers}`}>
                        {fill(words.thisWeek, { count: String(leads.thisWeek) })}
                      </span>
                      <span className={office.under}>
                        {fill(words.stillNew, { count: String(leads.stillNew) })}
                      </span>
                      {leads.longestWait && (
                        <span className={office.under}>{leads.longestWait}</span>
                      )}
                    </td>
                    <td data-label={words.serves}>
                      {zipCodes.join(", ")}
                      <span className={office.under}>
                        {languages.map((one) => languageNames[one]).join(", ")}
                      </span>
                    </td>
                    <td>
                      <div className={forms.buttons}>
                        <button
                          id={`edit-${id}`} className={forms.quietButton}
                          aria-label={`${words.edit} ${name}`} aria-expanded={isEdited}
                          onClick={() => open(dealer)}
                        >
                          {words.edit}
                        </button>
                        <button
                          id={`pause-${id}`} className={forms.quietButton} disabled={busy}
                          aria-label={`${pause} ${name}`} onClick={() => change(dealer)}
                        >
                          {pause}
                        </button>
                      </div>
                    </td>
                  </tr>
                  {(isAsked || isEdited || isNews) && (
                    <tr className={office.opened}>
                      <td colSpan={5}>
                        {isAsked && (
                          <PauseQuestion
                            zipCodes={asking.zipCodes} words={words} language={language} busy={busy}
                            onPause={() => {
                              change(dealer, asking.zipCodes);
                              focusOn("edit", id);
                            }}
                            onKeep={() => {
                              setAsking(null);
                              focusOn("pause", id);
                            }}
                          />
                        )}
                        {isEdited && (
                          <DealerForm
                            {...forForms}
                            title={fill(words.editTitle, { name: editing.name })}
                            start={{
                              ...editing,
                              emails: editing.emails.join(", "),
                              zipCodes: editing.zipCodes.join(", "),
                            }}
                            buttons={{ save: words.save, anyway: words.saveAnyway }}
                            save={async (typed, seen) => {
                              const { name, emails, zipCodes, languages } = editing;
                              const before = { name, emails, zipCodes, languages };
                              const result = await submitChanges(id, before, typed, seen);
                              if (result.saved) {
                                const added = result.emails.filter((one) => !emails.includes(one));
                                setNews({ about: id, emails: added, show });
                                setEditing(null);
                              }
                              return result;
                            }}
                            onCancel={() => {
                              setEditing(null);
                              focusOn("edit", id);
                            }}
                          />
                        )}
                        {isNews && (
                          <Message>
                            {words.saved} {news.emails.length > 0 && tellThem(news.emails)}
                          </Message>
                        )}
                      </td>
                    </tr>
                  )}
                </Fragment>
              );
            })}
          </tbody>
        </table>
      )}
      <DealerForm
        {...forForms}
        title={words.addTitle}
        start={EMPTY}
        buttons={{ save: words.add, anyway: words.addAnyway }}
        save={async (typed, seen) => {
          setNews(null);
          const result = await submitNewDealer(typed, seen);
          if (result.saved) setNews({ about: "new", emails: result.emails, show });
          return result;
        }}
        news={
          news?.about === "new" && (
            <>
              <p>{words.added}</p>
              <p>{tellThem(news.emails)}</p>
            </>
          )
        }
      />
    </>
  );
}

/** Breaks after the @ first, then after dots and dashes, and inside a word only if it must. */
function Email({ email }: { email: string }) {
  return (
    <span className={office.email}>
      {email.split(/(?<=@)/).map((half, index) => (
        <span key={index}>
          {half.split(/(?<=[.\-_+])/).map((part, place) => (
            <Fragment key={place}>{part}<wbr /></Fragment>
          ))}
        </span>
      ))}
    </span>
  );
}

/** Takes the focus when it appears, so that screen readers read it. */
function Message({ children }: { children: ReactNode }) {
  const message = useRef<HTMLParagraphElement>(null);
  useEffect(() => message.current?.focus(), []);
  return <p ref={message} tabIndex={-1} className={forms.news}>{children}</p>;
}

type QuestionProps = {
  zipCodes: string[];
  words: Words["admin"];
  language: Language;
  busy: boolean;
  onPause: () => void;
  onKeep: () => void;
};

/** Asked once, only when a pause leaves ZIP codes with nobody. */
function PauseQuestion({ zipCodes, words, language, busy, onPause, onKeep }: QuestionProps) {
  const list = new Intl.ListFormat(`${language}-US`).format(zipCodes);

  return (
    <div className={office.question}>
      <Message>{fill(words.emptyZipCodes, { zipCodes: list })}</Message>
      <div className={forms.buttons}>
        <button className={forms.quietButton} disabled={busy} onClick={onPause}>
          {words.pauseAnyway}
        </button>
        <button className={forms.quietButton} onClick={onKeep}>{words.dontPause}</button>
      </div>
    </div>
  );
}
