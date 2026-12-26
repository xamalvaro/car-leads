import { describe, expect, it } from "vitest";
import { freeList } from "@/shopper/freeList";
import { wordsFor } from "@/words/words";
import { typedRequest } from "../madeUpRequest";

const words = wordsFor("en");
const { list } = words;
const unanswered = typedRequest().details;
const titles = (answers: Partial<typeof unanswered>) =>
  freeList({ ...unanswered, ...answers }, words).map(({ title }) => title);

describe("the free list", () => {
  it("is useful even when every question was skipped", () => {
    expect(titles({})).toEqual([
      list.license.title, list.income.title, list.home.title, list.insurance.title, list.downPayment.title,
    ]);
  });

  it("leaves out loan papers for someone who pays cash or uses their own bank", () => {
    expect(titles({ payment: "cash" })).toEqual([list.cash.title, list.license.title, list.insurance.title]);
    expect(titles({ payment: "ownBank" })).toContain(list.ownBank.title);
    expect(titles({ payment: "ownBank" })).not.toContain(list.income.title);
  });

  it("uses the shopper's own answers", () => {
    const text = freeList(
      { payment: "dealerFinancing", incomeSource: "ownBusiness", incomeTime: "under6months", downPayment: 2000, tradeIn: "stillPaying" },
      words,
    ).map(({ text }) => text);
    expect(text).toContain(`${list.income.ownBusiness} ${list.income.short}`);
    expect(text).toContain("You said $2,000. Ask if they take cash, a card or a check.");
    expect(text).toContain(list.tradeIn.stillPaying);
    expect(titles({ tradeIn: "none" })).not.toContain(list.tradeIn.title);
  });
});
