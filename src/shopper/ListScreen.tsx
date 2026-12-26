import { useState } from "react";
import { mayNeedLoan, type Details } from "@/leads/newLead";
import type { Words } from "@/words/words";
import { freeList } from "./freeList";
import styles from "./FreeList.module.css";
import { PanelButton } from "./PanelButton";
import screen from "./QuestionScreen.module.css";

/** The free list, before the shopper is asked who they are. */
export function ListScreen({
  details,
  words,
  onNext,
  onBack,
}: {
  details: Details;
  words: Words;
  onNext: () => void;
  onBack: () => void;
}) {
  const { list, questions } = words;
  const [copied, setCopied] = useState("");
  const things = freeList(details, words);
  const loan = mayNeedLoan(details);

  async function copy() {
    const lines = things.map(({ title, text }) => `- ${title}: ${text}`);
    try {
      await navigator.clipboard.writeText([...lines, ...(loan ? [list.social] : [])].join("\n"));
      setCopied(list.copied);
    } catch {
      setCopied(list.notCopied);
    }
  }

  return (
    <div className={screen.screen}>
      <h1 className={screen.question} tabIndex={-1} aria-describedby="list-help">{list.title}</h1>
      <p id="list-help">{list.help}</p>
      <ul className={styles.list}>
        {things.map(({ title, text }) => <li key={title}><strong>{title}</strong><span>{text}</span></li>)}
      </ul>
      {loan && <p className={styles.quiet}>{list.social}</p>}
      <PanelButton main onClick={onNext}>{loan ? list.ask : list.askCars}</PanelButton>
      <div className={screen.navigation}>
        <PanelButton onClick={onBack}>{questions.back}</PanelButton>
        <PanelButton onClick={() => void copy()}>{list.copy}</PanelButton>
      </div>
      <p role="status" className={styles.status}>{copied}</p>
    </div>
  );
}
