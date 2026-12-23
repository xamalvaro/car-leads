import Link from "next/link";
import type { ReactNode } from "react";
import { CarDrawing } from "@/cars/CarDrawing";
import type { CarUse } from "@/cars/carUse";
import forms from "@/forms/forms.module.css";
import type { Language } from "@/language/language";
import { signOut } from "@/signIn/actions";
import type { Words } from "@/words/words";
import styles from "./office.module.css";

/** A parking bay in the side panel: shows how many, and tapping it shows only those. */
export type Bay = { href: string; label: string; count: number; current: boolean; car?: CarUse };

type Props = {
  language: Language;
  words: Words["signIn"];
  email: string;
  /** What the bays sort, for screen readers. */
  baysLabel: string;
  bays: Bay[];
  children: ReactNode;
};

/** The frame of the signed-in screens: parking bays at the side, the work next to them. */
export function Office({ language, words, email, baysLabel, bays, children }: Props) {
  return (
    <div className={styles.office} data-fills-window>
      <aside className={styles.side}>
        <div className={styles.sideContent}>
          <nav className={styles.bays} aria-label={baysLabel}>
            {bays.map(({ href, label, count, current, car }) => (
              <Link
                key={href}
                href={href}
                className={styles.bay}
                aria-current={current ? "true" : undefined}
              >
                <span className={styles.bayName}>
                  {label} <span className={styles.count}>{count}</span>
                </span>
                {car && <CarDrawing use={car} className={styles.bayCar} />}
              </Link>
            ))}
          </nav>
          <div className={styles.person}>
            <p>
              {words.signedInAs} <strong>{email}</strong>
            </p>
            <form action={signOut.bind(null, language)}>
              <button className={forms.quietButton}>{words.signOut}</button>
            </form>
          </div>
        </div>
      </aside>
      <main className={styles.work}>{children}</main>
    </div>
  );
}
