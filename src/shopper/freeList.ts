import { mayNeedLoan, type Details } from "@/leads/newLead";
import { formatDollars } from "@/money/dollars";
import { fill, type Words } from "@/words/words";

type Answers = Pick<Details, "payment" | "incomeSource" | "incomeTime" | "downPayment" | "tradeIn">;

/** What to have ready at a dealership. It says what to bring and ask, never how likely a yes is. */
export function freeList(answers: Answers, { list }: Pick<Words, "list">): { title: string; text: string }[] {
  const { payment, incomeSource, incomeTime, downPayment, tradeIn } = answers;
  const loan = mayNeedLoan(answers);
  const income = [list.income[incomeSource ?? "unknown"]];
  if (incomeTime === "under6months") income.push(list.income.short);
  return [
    ...(payment === "cash" ? [list.cash] : []),
    ...(payment === "ownBank" ? [list.ownBank] : []),
    list.license,
    ...(loan ? [{ title: list.income.title, text: income.join(" ") }, list.home] : []),
    list.insurance,
    ...(payment === "cash" ? [] : [{ title: list.downPayment.title, text: downPaymentText(downPayment, list) }]),
    ...(tradeIn && tradeIn !== "none" ? [{ title: list.tradeIn.title, text: list.tradeIn[tradeIn] }] : []),
  ];
}

function downPaymentText(amount: Details["downPayment"], { downPayment }: Words["list"]) {
  if (amount === null) return downPayment.unknown;
  if (amount === 0) return downPayment.none;
  return fill(downPayment.some, { amount: formatDollars(amount) });
}
