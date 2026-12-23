import { useState } from "react";
import { UNSURE, type Answers } from "@/budgetPlan/budgetPlan";
import { QUESTIONS, type Question } from "@/budgetPlan/questions";
import type { Words } from "@/words/words";
import { PanelButton } from "./PanelButton";
import {
  answerText,
  planAsText,
  planContent,
  type PlanCard,
} from "./planContent";
import styles from "./PlanScreen.module.css";

export function PlanScreen({
  answers,
  words,
  onChange,
  onFindDealer,
}: {
  answers: Answers;
  words: Words;
  onChange: (question: Question) => void;
  onFindDealer: () => void;
}) {
  const { plan, answerNames } = words;
  const { amount, amountMeaning, enough, cards } = planContent(answers, words);

  return (
    <div className={styles.plan}>
      <div className={styles.summary}>
        <h1 className={styles.title} tabIndex={-1}>
          {plan.title}
        </h1>
        <p>
          <strong
            className={
              enough ? styles.amount : `${styles.amount} ${styles.short}`
            }
          >
            {amount}
          </strong>{" "}
          <span className={styles.meaning}>{amountMeaning}</span>
        </p>
        <dl className={styles.sum}>
          {(["total", "insurance", "gas"] as const).map((question) => (
            <div key={question}>
              <dt>{answerNames[question]}</dt>
              <dd>
                {question !== "total" && answers[question] !== UNSURE && "− "}
                {answerText(question, answers, words)}
              </dd>
            </div>
          ))}
        </dl>
        <p className={styles.note}>{plan.note}</p>
        <div className={styles.actions}>
          {enough ? (
            <PanelButton main onClick={onFindDealer}>
              {plan.findDealer}
            </PanelButton>
          ) : (
            <PanelButton main onClick={() => onChange("total")}>
              {plan.changeNumbers}
            </PanelButton>
          )}
          <CopyButton text={planAsText(answers, words)} words={plan} />
        </div>
      </div>
      <div className={styles.details}>
        <div className={styles.cards}>
          {cards.map((card) => (
            <Card key={card.title} {...card} />
          ))}
        </div>
        <section aria-labelledby="change-one">
          <h2 id="change-one" className={styles.cardTitle}>
            {plan.changeOne}
          </h2>
          <div className={styles.answers}>
            {QUESTIONS.map((question) => (
              <button
                key={question}
                type="button"
                className={styles.answer}
                onClick={() => onChange(question)}
              >
                {answerNames[question]}{" "}
                <strong>{answerText(question, answers, words)}</strong>
              </button>
            ))}
          </div>
        </section>
      </div>
    </div>
  );
}

function Card({ title, text, list, warning }: PlanCard) {
  const List = list?.kind === "steps" ? "ol" : "ul";

  return (
    <section
      className={warning ? `${styles.card} ${styles.warning}` : styles.card}
    >
      <h2 className={styles.cardTitle}>{title}</h2>
      {text && <p>{text}</p>}
      {list && (
        <List className={styles[list.kind]}>
          {list.items.map((item) => (
            <li key={item}>{item}</li>
          ))}
        </List>
      )}
    </section>
  );
}

function CopyButton({
  text,
  words,
}: {
  text: string;
  words: Words["plan"];
}) {
  const [message, setMessage] = useState("");

  async function copy() {
    setMessage(""); // So a second copy is read out too
    try {
      await navigator.clipboard.writeText(text);
      setMessage(words.copied);
    } catch {
      setMessage(words.copyFailed);
    }
  }

  return (
    <>
      <PanelButton onClick={copy}>
        {words.copy}
      </PanelButton>
      <p role="status" className={styles.message}>
        {message}
      </p>
    </>
  );
}
