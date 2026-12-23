import { describe, expect, it } from "vitest";
import type { Answers } from "@/budgetPlan/budgetPlan";
import { parseAnswers } from "@/shopper/answers";
import { nextStep, previousStep, stepToShow } from "@/shopper/steps";

const all: Answers = {
  carUse: "work",
  total: 500,
  insurance: "unsure",
  gas: 0,
  downPayment: 0,
  timing: "thisWeek",
};

const NOTHING_YET = { dealersFound: false, codeSent: false, sent: false };

describe("steps", () => {
  it("asks the questions in order, then shows the plan", () => {
    expect(nextStep({})).toBe("carUse");
    expect(nextStep({ carUse: "work", total: 500 })).toBe("insurance");
    expect(nextStep(all)).toBe("plan");
  });

  it("goes back one question, or to the plan when changing an answer", () => {
    expect(previousStep("gas", { carUse: "work", total: 500, insurance: 100 })).toBe("insurance");
    expect(previousStep("gas", all)).toBe("plan");
  });

  it("never skips a question, whatever the address says", () => {
    expect(stepToShow("plan", {}, NOTHING_YET)).toBe("carUse");
    expect(stepToShow("plan", { carUse: "work" }, NOTHING_YET)).toBe("total");
    expect(stepToShow("total", all, NOTHING_YET)).toBe("total");
    expect(stepToShow("plan", all, NOTHING_YET)).toBe("plan");
    expect(stepToShow("nonsense", all, NOTHING_YET)).toBe("carUse");
    expect(stepToShow(null, all, NOTHING_YET)).toBe("carUse");
  });

  it("asks for the ZIP code, then contact details, then the code", () => {
    const found = { ...NOTHING_YET, dealersFound: true };
    expect(stepToShow("sent", all, NOTHING_YET)).toBe("zipCode");
    expect(stepToShow("sent", all, found)).toBe("contact");
    expect(stepToShow("sent", all, { ...found, codeSent: true })).toBe("code");
    expect(stepToShow("contact", all, { ...found, codeSent: true })).toBe("contact");
  });

  it("offers no dealer without room for a car", () => {
    const found = { ...NOTHING_YET, dealersFound: true };
    expect(stepToShow("contact", { ...all, total: 150 }, found)).toBe("plan");
  });

  it("does not go back to the form once the request is sent", () => {
    const sent = { ...NOTHING_YET, sent: true };
    expect(stepToShow("contact", all, sent)).toBe("sent");
    expect(stepToShow("plan", all, sent)).toBe("plan");
  });
});

describe("parseAnswers", () => {
  it("reads back every answer", () => {
    expect(parseAnswers(JSON.stringify(all))).toEqual(all);
  });

  it("drops answers that make no sense", () => {
    const saved = { ...all, carUse: "racing", total: 0, insurance: -5, gas: "12", extra: 1 };
    expect(parseAnswers(JSON.stringify(saved))).toEqual({
      downPayment: 0,
      timing: "thisWeek",
    });
    expect(parseAnswers("null")).toEqual({});
    expect(parseAnswers(null)).toEqual({});
  });
});
