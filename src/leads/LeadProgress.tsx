"use client";

import { useRef, useState, useTransition } from "react";
import forms from "@/forms/forms.module.css";
import { fill, type Words } from "@/words/words";
import styles from "./leadPage.module.css";
import type { OpenLead } from "./leads";
import { recordChange } from "./offerActions";
import { Problem } from "./Problem";
import { BAD_REASONS, LEAD_STATUSES, type LeadChange } from "./status";

type Props = {
  lead: Pick<OpenLead, "id" | "status" | "badReason">;
  /** How many things were recorded so far. */
  seen: number;
  /** The last thing recorded, by whom and when. */
  lastChange: string | null;
  /** Null when calling is not the way to reach them. */
  call: { name: string; mobile: string; bestTime: string | null; tries: string | null } | null;
  words: Words;
};

/** Which buttons were pressed, so that a problem shows right below them. */
type Place = "call" | "status" | "reason" | "undo";

/** Calls the shopper, and records with one tap how it went and where the lead stands. */
export function LeadProgress({ lead, seen, lastChange, call, words: { leadPage, leadStatus } }: Props) {
  const [problem, setProblem] = useState<{ at: Place; text: string } | null>(null);
  const [asksReason, setAsksReason] = useState(false);
  const [working, startWork] = useTransition();
  const title = useRef<HTMLHeadingElement>(null);

  function record(change: LeadChange, at: Place) {
    // A second tap while the first is on its way would count twice.
    if (working) return;
    setProblem(null);
    startWork(async () => {
      try {
        const result = await recordChange(lead.id, seen, change);
        if (result === "changedMeanwhile") setProblem({ at, text: leadPage.changedMeanwhile });
        setAsksReason(false);
        // The button that was pressed can be gone, so the keyboard needs somewhere to go on.
        if (change.kind === "undo" || (change.kind === "status" && change.badReason)) {
          title.current?.focus();
        }
      } catch {
        setProblem({ at, text: leadPage.failed });
      }
    });
  }

  // Buttons can go away when a colleague changed the lead. The ones for the status stay.
  const gone = (problem?.at === "call" && !call) || (problem?.at === "reason" && !asksReason);
  const problemAt = (place: Place) =>
    problem && place === (gone ? "status" : problem.at) && <Problem text={problem.text} />;

  return (
    <>
      {call && (
        <section className={forms.band} aria-labelledby="call">
          <h2 id="call" className={forms.title}>{fill(leadPage.callTitle, { name: call.name })}</h2>
          <p>{[call.bestTime, leadPage.callTalk].filter(Boolean).join(" ")}</p>
          <div className={styles.buttons}>
            <a className={forms.mainButton} href={`tel:${call.mobile.replace(/[^\d+]/g, "")}`}>
              {fill(leadPage.callNumber, { mobile: call.mobile })}
            </a>
            <button
              className={forms.quietButton}
              onClick={() => record({ kind: "call", result: "reached" }, "call")}
            >
              {leadPage.calledReached}
            </button>
            <button
              className={forms.quietButton}
              onClick={() => record({ kind: "call", result: "noAnswer" }, "call")}
            >
              {leadPage.calledNoAnswer}
            </button>
          </div>
          {problemAt("call")}
          {call.tries && <p>{call.tries}</p>}
        </section>
      )}
      <section className={styles.progress} aria-labelledby="progress">
        <h2 id="progress" ref={title} tabIndex={-1} className={forms.title}>{leadPage.progressTitle}</h2>
        <div className={styles.statuses}>
          {LEAD_STATUSES.map((status) => (
            <button
              key={status}
              className={forms.quietButton}
              aria-pressed={lead.status === status}
              aria-expanded={status === "bad" ? asksReason : undefined}
              onClick={() =>
                status === "bad"
                  ? setAsksReason(!asksReason)
                  : record({ kind: "status", status, badReason: null }, "status")
              }
            >
              {leadStatus[status]}
            </button>
          ))}
        </div>
        {problemAt("status")}
        {asksReason && (
          <div role="group" aria-labelledby="bad-reason" className={styles.reasons}>
            <p id="bad-reason">{leadPage.badReasonTitle}</p>
            <div className={styles.buttons}>
              {BAD_REASONS.map((badReason) => (
                <button
                  key={badReason}
                  className={forms.quietButton}
                  aria-pressed={lead.badReason === badReason}
                  onClick={() => record({ kind: "status", status: "bad", badReason }, "reason")}
                >
                  {leadPage.badReasons[badReason]}
                </button>
              ))}
            </div>
            {problemAt("reason")}
          </div>
        )}
        <div className={styles.last}>
          <p role="status">{lastChange}</p>
          {lastChange && (
            <button className={forms.quietButton} onClick={() => record({ kind: "undo" }, "undo")}>
              {leadPage.undo}
            </button>
          )}
        </div>
        {problemAt("undo")}
      </section>
    </>
  );
}
