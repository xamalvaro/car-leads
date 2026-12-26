import { describe, expect, it } from "vitest";
import { visitDays } from "@/leads/californiaDay";
import { contactSteps, furthestRequestStep, listSteps } from "@/shopper/requestSteps";
import { allSteps, stepToShow, type RequestProgress } from "@/shopper/steps";
import { typedRequest } from "../madeUpRequest";

const unanswered = typedRequest({ details: { request: null, contactMethod: null, name: "" } }).details;

const NOTHING_YET: RequestProgress = {
  started: false,
  carChosen: false,
  dealersFound: false,
  steps: allSteps(unanswered, false),
  furthest: "request",
  sent: false,
};

describe("steps", () => {
  const started = { ...NOTHING_YET, started: true };
  const withCar = { ...started, carChosen: true };
  const found = { ...withCar, dealersFound: true };

  it("starts on the first page, whatever the address says", () => {
    expect(stepToShow("send", NOTHING_YET)).toBe("start");
    expect(stepToShow(null, found)).toBe("start");
    expect(stepToShow("nonsense", found)).toBe("start");
    expect(stepToShow("send", started)).toBe("carUse");
  });

  it("gives the list before it asks for a ZIP code, then asks about the request", () => {
    const { steps } = NOTHING_YET;
    expect(steps.indexOf("list")).toBeLessThan(steps.indexOf("zipCode"));
    expect(stepToShow("list", withCar)).toBe("list");
    expect(stepToShow("sent", withCar)).toBe("zipCode");
    expect(stepToShow("timing", found)).toBe("timing");
    expect(stepToShow("sent", found)).toBe("request");
    expect(stepToShow("sent", { ...found, furthest: "send" })).toBe("send");
  });

  it("does not go back to the form once the request is sent", () => {
    const sent = { ...withCar, sent: true };
    expect(stepToShow("send", sent)).toBe("sent");
    expect(stepToShow("zipCode", sent)).toBe("sent");
    expect(stepToShow(null, sent)).toBe("start");
  });
});

describe("the steps of a request", () => {
  const details = unanswered;

  it("asks for a day only for a visit", () => {
    expect(contactSteps({ request: "call" })).toContain("callTime");
    expect(contactSteps({ request: "call" })).not.toContain("visitDay");
    expect(contactSteps({ request: "visit" })).toContain("visitDay");
    expect(contactSteps({ request: "visit" })).not.toContain("callTime");
  });

  it("asks about income only while that is on, and only for a loan", () => {
    const job = { payment: "dealerFinancing", incomeSource: "job" } as const;
    expect(listSteps(job, false)).toEqual(["payment", "downPayment", "tradeIn"]);
    expect(listSteps(job, true)).toContain("incomeTime");
    expect(listSteps({ ...job, incomeSource: null }, true)).toContain("incomeSource");
    expect(listSteps({ ...job, incomeSource: null }, true)).not.toContain("incomeTime");
    expect(listSteps({ ...job, payment: null }, true)).toContain("incomeRange");
    for (const payment of ["cash", "ownBank"] as const) {
      expect(listSteps({ ...job, payment }, true)).toEqual(["payment", "downPayment", "tradeIn"]);
    }
  });

  it("stops at the first question that cannot be skipped", () => {
    expect(furthestRequestStep(details)).toBe("request");
    expect(furthestRequestStep({ ...details, request: "call" })).toBe("contactMethod");
    expect(furthestRequestStep({ ...details, request: "visit" })).toBe("visitDay");
    const visit = { ...details, request: "visit", visitDay: visitDays()[0] } as const;
    expect(furthestRequestStep(visit)).toBe("contactMethod");
    const ready = { ...details, request: "call", contactMethod: "call" } as const;
    expect(furthestRequestStep(ready)).toBe("details");
    expect(furthestRequestStep({ ...ready, name: "Test Shopper" })).toBe("send");
  });
});
