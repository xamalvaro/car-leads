"use client";

import { Fragment, useEffect, useRef, useState, useTransition, type ReactNode } from "react";
import forms from "@/forms/forms.module.css";
import type { Language } from "@/language/language";
import office from "@/office/office.module.css";
import { fill, type Words } from "@/words/words";
import { changePaused, submitChanges, submitNewDealer } from "./actions";
import { DealerForm } from "./DealerForm";
import type { Dealer } from "./dealers";

/** A dealer with its leads in numbers. The longest wait is null if no lead is waiting. */
export type DealerRow = Dealer & {
  leads: { thisWeek: string; waiting: string; longestWait: { text: string; tooLong: boolean } | null };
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

/** What the last save did, to which dealer or "new". */
type News = {
  about: string;
  what: string;
  /** The ones that can now sign in. */
  emails: string[];
  /** The ones that no active dealer serves any more. */
  emptyZipCodes: string[];
  show: string;
};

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

  function change({ id, name, paused }: Dealer, seen: string[] = []) {
    setNews(null);
    startChange(async () => {
      const { saved, emptyZipCodes } = await changePaused(id, !paused, seen);
      setAsking(saved ? null : { id, zipCodes: emptyZipCodes });
      if (saved && emptyZipCodes.length) {
        setNews({ about: id, what: fill(words.nowPaused, { name }), emails: [], emptyZipCodes, show });
      }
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

  const newsText = ({ what, emails, emptyZipCodes }: News) =>
    [
      what,
      emptyZipCodes.length > 0 &&
        fill(words.leftEmpty, {
          zipCodes: new Intl.ListFormat(`${language}-US`).format(emptyZipCodes),
        }),
      emails.length > 0 &&
        fill(words.tellThem, {
          address: signInAddress,
          emails: new Intl.ListFormat(`${language}-US`, { type: "disjunction" }).format(emails),
        }),
    ]
      .filter(Boolean)
      .join(" ");
  // Pausing takes a dealer out of a list of only the active ones.
  const isGone = news && news.about !== "new" && !dealers.some(({ id }) => id === news.about);

  return (
    <>
      {isGone && <Message>{newsText(news)}</Message>}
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
                        {leads.thisWeek}
                      </span>
                      <span className={office.under}>{leads.waiting}</span>
                      {leads.longestWait &&
                        (leads.longestWait.tooLong ? (
                          <strong className={office.late}>{leads.longestWait.text}</strong>
                        ) : (
                          <span className={office.under}>{leads.longestWait.text}</span>
                        ))}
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
                                const { emptyZipCodes } = result.warnings;
                                setNews({ about: id, what: words.saved, emails: added, emptyZipCodes, show });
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
                        {isNews && <Message>{newsText(news)}</Message>}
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
          if (result.saved) {
            setNews({ about: "new", what: words.added, emails: result.emails, emptyZipCodes: [], show });
          }
          return result;
        }}
        news={
          // One of its own for each dealer added, so that it comes into view every time.
          news?.about === "new" && <Message key={news.emails.join()}>{newsText(news)}</Message>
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

/** Takes the focus when it appears, which brings it into view and has screen readers read it. */
function Message({ children }: { children: ReactNode }) {
  const message = useRef<HTMLParagraphElement>(null);
  useEffect(() => message.current?.focus(), []);
  // The list can change after it, and push the message out of view.
  useEffect(() => {
    if (document.activeElement === message.current) message.current?.scrollIntoView({ block: "nearest" });
  });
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
