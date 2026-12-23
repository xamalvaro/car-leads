import { describe, expect, it } from "vitest";
import type { Answers } from "@/budgetPlan/budgetPlan";
import { visitDays } from "@/leads/californiaDay";
import { parseAnswers } from "@/shopper/answers";
import { furthestRequestStep, requestSteps } from "@/shopper/requestSteps";
import { nextStep, previousStep, stepToShow, type RequestProgress } from "@/shopper/steps";
import { typedRequest } from "../madeUpRequest";

const all: Answers = {
  carUse: "work",
  total: 500,
  insurance: "unsure",
  gas: 0,
  downPayment: 0,
  timing: "thisWeek",
};

const NOTHING_YET: RequestProgress = {
  dealersFound: false,
  steps: requestSteps({ request: null, incomeSource: null }, false),
  furthest: "request",
  codeSent: false,
  sent: false,
};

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

  it("asks for the ZIP code, then about the request, then the code", () => {
    const found = { ...NOTHING_YET, dealersFound: true };
    expect(stepToShow("sent", all, NOTHING_YET)).toBe("zipCode");
    expect(stepToShow("sent", all, found)).toBe("request");
    expect(stepToShow("payment", all, { ...found, furthest: "details" })).toBe("payment");
    expect(stepToShow("sent", all, { ...found, furthest: "send" })).toBe("send");
    expect(stepToShow("sent", all, { ...found, codeSent: true })).toBe("code");
    expect(stepToShow("details", all, { ...found, codeSent: true })).toBe("details");
  });

  it("offers no dealer without room for a car", () => {
    const found = { ...NOTHING_YET, dealersFound: true };
    expect(stepToShow("request", { ...all, total: 150 }, found)).toBe("plan");
  });

  it("does not go back to the form once the request is sent", () => {
    const sent = { ...NOTHING_YET, sent: true };
    expect(stepToShow("send", all, sent)).toBe("sent");
    expect(stepToShow("plan", all, sent)).toBe("plan");
  });
});

describe("the steps of a request", () => {
  const details = typedRequest({ details: { request: null, contactMethod: null, name: "" } }).details;

  it("asks for a day only for a visit, and about income only while that is on", () => {
    const call = requestSteps({ request: "call", incomeSource: "job" }, false);
    expect(call).toEqual([
      "request", "callTime", "contactMethod", "tradeIn", "payment", "details", "send",
    ]);
    const visit = requestSteps({ request: "visit", incomeSource: null }, true);
    expect(visit).toContain("visitDay");
    expect(visit).not.toContain("callTime");
    expect(visit).toContain("incomeSource");
    expect(visit).not.toContain("incomeTime");
    expect(requestSteps({ request: "call", incomeSource: "job" }, true)).toContain("incomeTime");
  });

  it("stops at the first question that cannot be skipped", () => {
    expect(furthestRequestStep(details)).toBe("request");
    expect(furthestRequestStep({ ...details, request: "call" })).toBe("contactMethod");
    expect(furthestRequestStep({ ...details, request: "visit" })).toBe("visitDay");
    const visit = { ...details, request: "visit", visitDay: visitDays()[0] } as const;
    expect(furthestRequestStep(visit)).toBe("visitTime");
    const ready = { ...details, request: "call", contactMethod: "call" } as const;
    expect(furthestRequestStep(ready)).toBe("details");
    expect(furthestRequestStep({ ...ready, name: "Test Shopper" })).toBe("send");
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
