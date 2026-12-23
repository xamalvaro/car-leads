import { useState } from "react";
import { TIMINGS, UNSURE, type Amount, type Answers } from "@/budgetPlan/budgetPlan";
import { formatDollars } from "@/money/dollars";
import { fill, type Words } from "@/words/words";
import { OtherAmount } from "./OtherAmount";
import { PanelButton } from "./PanelButton";
import styles from "./QuestionScreen.module.css";
import { QUESTIONS, type Question } from "./steps";

/** The first question, the car's use, is on the landing page. */
type PanelQuestion = Exclude<Question, "carUse">;
type MoneyQuestion = Exclude<PanelQuestion, "timing">;

const SUGGESTED_AMOUNTS: Record<MoneyQuestion, readonly number[]> = {
  total: [300, 400, 500, 600, 800],
  insurance: [100, 150, 200, 250],
  gas: [50, 100, 150, 200],
  downPayment: [0, 500, 1000, 2000, 3000],
};

type Props = {
  answers: Partial<Answers>;
  words: Words;
  onAnswer: <Q extends Question>(question: Q, answer: Answers[Q]) => void;
  /** The shopper opened the box to type an amount. */
  onTyping: () => void;
};

export function QuestionScreen({
  question,
  onBack,
  onNext,
  ...props
}: Props & {
  question: PanelQuestion;
  onBack: () => void;
  onNext: () => void;
}) {
  const { answers, words } = props;
  const { title, help } = words.questions[question];
  // Only for a shopper who comes back: a first answer moves on by itself
  const [answeredBefore] = useState(answers[question] !== undefined);
  const number = QUESTIONS.indexOf(question) + 1;

  return (
    <div className={styles.screen}>
      <div className={styles.progress}>
        <span id="progress">
          {fill(words.questions.progress, {
            number: String(number),
            count: String(QUESTIONS.length),
          })}
        </span>
        <span className={styles.track}>
          <span
            className={styles.done}
            style={{ width: `${(number / (QUESTIONS.length + 1)) * 100}%` }}
          />
        </span>
      </div>
      <h1
        id="question"
        className={styles.question}
        tabIndex={-1}
        aria-describedby="progress help"
      >
        {title}
      </h1>
      <p id="help">{help}</p>
      <div role="group" aria-labelledby="question">
        {question === "timing" ? (
          <TimingChoices {...props} />
        ) : (
          <AmountChoices question={question} {...props} />
        )}
      </div>
      <div className={styles.navigation}>
        <PanelButton onClick={onBack}>{words.questions.back}</PanelButton>
        {answeredBefore && (
          <PanelButton main onClick={onNext}>
            {words.questions.next}
          </PanelButton>
        )}
      </div>
    </div>
  );
}

function TimingChoices({ answers, words, onAnswer }: Props) {
  return (
    <div className={`${styles.choices} ${styles.timings}`}>
      {TIMINGS.map((timing) => (
        <Choice
          key={timing}
          label={words.timing[timing]}
          selected={answers.timing === timing}
          onClick={() => onAnswer("timing", timing)}
        />
      ))}
    </div>
  );
}

function AmountChoices({
  question,
  answers,
  words,
  onAnswer,
  onTyping,
}: Props & { question: MoneyQuestion }) {
  const [typing, setTyping] = useState(false);
  const suggested = SUGGESTED_AMOUNTS[question];
  const answer: Amount | undefined = answers[question];
  const typed =
    typeof answer === "number" && !suggested.includes(answer) ? answer : undefined;

  return (
    <div className={styles.choices}>
      {suggested.map((amount) => (
        <Choice
          key={amount}
          label={
            question === "downPayment" && amount === 0
              ? words.noDownPayment
              : formatDollars(amount)
          }
          selected={!typing && answer === amount}
          onClick={() => {
            setTyping(false);
            onAnswer(question, amount);
          }}
        />
      ))}
      {question !== "total" && (
        <Choice
          label={words.questions.unsure}
          selected={!typing && answer === UNSURE}
          onClick={() => {
            setTyping(false);
            onAnswer(question, UNSURE);
          }}
        />
      )}
      {typing ? (
        <OtherAmount
          words={words.questions}
          least={question === "total" ? 1 : 0}
          initial={typed}
          onUse={(amount) => onAnswer(question, amount)}
        />
      ) : (
        <Choice
          label={typed === undefined ? words.questions.otherAmount : formatDollars(typed)}
          selected={typed !== undefined}
          onClick={() => {
            onTyping();
            setTyping(true);
          }}
        />
      )}
    </div>
  );
}

function Choice({
  label,
  selected,
  onClick,
}: {
  label: string;
  selected: boolean;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      className={styles.choice}
      aria-pressed={selected}
      onClick={onClick}
    >
      {label}
    </button>
  );
}
