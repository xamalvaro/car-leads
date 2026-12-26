import type { Words } from "@/words/words";
import styles from "./FreeList.module.css";
import { PanelButton } from "./PanelButton";
import screen from "./QuestionScreen.module.css";
import { SentBefore } from "./SentBefore";

/** The landing page: what the site is for, and what the free list will cover. */
export function StartScreen({
  words,
  sentBefore = false,
  busy = false,
  onStart,
}: {
  words: Words;
  /** Whether they sent a request since this page was opened. */
  sentBefore?: boolean;
  busy?: boolean;
  onStart: () => void;
}) {
  const { landing } = words;
  return (
    <div className={screen.screen}>
      <h1 className={screen.question} tabIndex={-1}>{landing.headline}</h1>
      {/* Someone who already sent one knows how it works, and the button stays in sight */}
      {sentBefore ? <SentBefore words={words} /> : <p>{landing.intro}</p>}
      <PanelButton main busy={busy} onClick={onStart}>{landing.start}</PanelButton>
      <h2 className={styles.small}>{landing.looksAt}</h2>
      <ul className={styles.things}>
        {Object.values(landing.things).map((thing) => <li key={thing}>{thing}</li>)}
      </ul>
      <p className={styles.quiet}>{landing.notLender}</p>
    </div>
  );
}
