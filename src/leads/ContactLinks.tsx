import { Fragment } from "react";
import office from "@/office/office.module.css";
import type { Lead } from "./leads";

/** Calls or emails the shopper. They typed these, so only plain ones go into the links. */
export function ContactLinks({ mobile, email }: Pick<Lead, "mobile" | "email">) {
  return (
    <>
      {mobile && (
        <a className={office.contact} href={`tel:${mobile.replace(/[^\d+]/g, "")}`}>{mobile}</a>
      )}
      {email && (
        <a className={office.contact} href={`mailto:${encodeURIComponent(email)}`}><Breakable text={email} /></a>
      )}
    </>
  );
}

/** Lets a long email go on to the next line after a dot or an @, not in the middle of a word. */
function Breakable({ text }: { text: string }) {
  return text.split(/(?<=[@._+-])/).map((part, index) => (
    <Fragment key={index}>
      {index > 0 && <wbr />}
      {part}
    </Fragment>
  ));
}
