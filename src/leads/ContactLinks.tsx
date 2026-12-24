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
        <a className={office.contact} href={`mailto:${encodeURIComponent(email)}`}>{email}</a>
      )}
    </>
  );
}
