import {
  budgetPlan,
  UNSURE,
  type Amount,
  type Answers,
  type BudgetPlan,
} from "@/budgetPlan/budgetPlan";
import { formatDollars } from "@/money/dollars";
import { fill, type Words } from "@/words/words";
import { QUESTIONS, type Question } from "./steps";

export type PlanCard = {
  title: string;
  text?: string;
  list?: { kind: "steps" | "questions" | "checklist"; items: string[] };
  warning?: boolean;
};

/** A budget plan in the shopper's language, for the screen and for copying. */
export type PlanContent = {
  amount: string;
  amountMeaning: string;
  /** The shopper has room for a car, so a type of car and a dealer make sense. */
  enough: boolean;
  cards: PlanCard[];
};

export function planContent(answers: Answers, words: Words): PlanContent {
  const result = budgetPlan(answers);
  const { left, missing, verdict } = result;
  const { left: meanings } = words.plan;

  return {
    amount: formatDollars(Math.abs(left)),
    amountMeaning: left < 0 ? meanings.over : meanings[missing ?? "complete"],
    enough: verdict.kind === "enough",
    cards: cardsFor(result, answers, words),
  };
}

function cardsFor(
  { left, missing, verdict }: BudgetPlan,
  answers: Answers,
  words: Words,
): PlanCard[] {
  const { plan } = words;
  const missingCard: PlanCard = {
    title: plan.missing.title,
    text: fill(plan.missing.text, { amount: formatDollars(left) }),
    list: {
      kind: "questions",
      items: (["insurance", "gas"] as const)
        .filter((cost) => answers[cost] === UNSURE)
        .map((cost) => plan.missing[cost]),
    },
    warning: true,
  };

  // Without room for a car, advice about visiting a dealer would mislead.
  if (verdict.kind === "overspent") return [{ ...plan.overspent, warning: true }];
  if (verdict.kind === "tooLittle") {
    return [{ ...plan.tooLittle, warning: true }, ...(missing ? [missingCard] : [])];
  }

  const { covers, amount } = verdict.tellDealer;
  const { title: bringTitle, ...documents } = plan.bring;
  return [
    ...(missing ? [missingCard] : []),
    plan.carType[verdict.carUse],
    {
      title: plan.firstSteps.title,
      list: { kind: "steps", items: Object.values(plan.firstSteps[answers.timing]) },
    },
    {
      title: plan.askDealer.title,
      text: plan.askDealer.text,
      list: {
        kind: "questions",
        items: [
          fill(plan.askDealer[covers], { amount: formatDollars(amount) }),
          plan.askDealer.fullPrice,
          plan.askDealer.mechanic,
        ],
      },
    },
    downPaymentCard(answers.downPayment, words),
    { title: bringTitle, list: { kind: "checklist", items: Object.values(documents) } },
  ];
}

function downPaymentCard(amount: Amount, { plan }: Words): PlanCard {
  if (amount === UNSURE) return plan.downPayment.unsure;
  if (amount === 0) return plan.downPayment.none;
  const { title, text } = plan.downPayment.some;
  return { title: fill(title, { amount: formatDollars(amount) }), text };
}

/** One answer in words, such as "$400" or "I'm not sure". */
export function answerText(question: Question, answers: Answers, words: Words) {
  if (question === "carUse") return words.carUse[answers.carUse];
  if (question === "timing") return words.timing[answers.timing];
  if (question === "downPayment" && answers.downPayment === 0) return words.noDownPayment;
  const amount = answers[question];
  return amount === UNSURE ? words.questions.unsure : formatDollars(amount);
}

/** The plan as plain text, to paste in a message. */
export function planAsText(answers: Answers, words: Words) {
  const { amount, amountMeaning, cards } = planContent(answers, words);
  const sections = [
    [words.plan.title, `${amount} ${amountMeaning}`],
    QUESTIONS.map(
      (question) =>
        `${words.answerNames[question]}: ${answerText(question, answers, words)}`,
    ),
    ...cards.map(({ title, text, list }) => [
      title,
      ...(text ? [text] : []),
      ...(list?.items ?? []).map((item) => `- ${item}`),
    ]),
    [words.plan.note],
  ];
  return sections.map((lines) => lines.join("\n")).join("\n\n");
}
