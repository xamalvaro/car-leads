import { describe, expect, it } from "vitest";
import { visitDays } from "@/leads/californiaDay";
import { furthestRequestStep, requestSteps } from "@/shopper/requestSteps";
import { stepToShow, type RequestProgress } from "@/shopper/steps";
import { typedRequest } from "../madeUpRequest";

const NOTHING_YET: RequestProgress = {
  carChosen: false,
  dealersFound: false,
  steps: requestSteps({ request: null, incomeSource: null }, false),
  furthest: "request",
  codeSent: false,
  sent: false,
};

describe("steps", () => {
  const withCar = { ...NOTHING_YET, carChosen: true };
  const found = { ...withCar, dealersFound: true };

  it("starts with a car, whatever the address says", () => {
    expect(stepToShow("send", NOTHING_YET)).toBe("carUse");
    expect(stepToShow(null, found)).toBe("carUse");
    expect(stepToShow("nonsense", found)).toBe("carUse");
  });

  it("asks for the ZIP code, then about the request, then the code", () => {
    expect(stepToShow("sent", withCar)).toBe("zipCode");
    expect(stepToShow("timing", found)).toBe("timing");
    expect(stepToShow("sent", found)).toBe("request");
    expect(stepToShow("payment", { ...found, furthest: "details" })).toBe("payment");
    expect(stepToShow("sent", { ...found, furthest: "send" })).toBe("send");
    expect(stepToShow("sent", { ...found, codeSent: true })).toBe("code");
    expect(stepToShow("details", { ...found, codeSent: true })).toBe("details");
  });

  it("does not go back to the form once the request is sent", () => {
    const sent = { ...withCar, sent: true };
    expect(stepToShow("send", sent)).toBe("sent");
    expect(stepToShow("zipCode", sent)).toBe("sent");
    expect(stepToShow(null, sent)).toBe("carUse");
  });
});

describe("the steps of a request", () => {
  const details = typedRequest({ details: { request: null, contactMethod: null, name: "" } }).details;

  it("asks for a day only for a visit, and about income only while that is on", () => {
    const call = requestSteps({ request: "call", incomeSource: "job" }, false);
    expect(call).toEqual([
      "timing", "priceRange", "request", "callTime", "contactMethod", "tradeIn", "downPayment", "payment",
      "details", "send",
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
    expect(furthestRequestStep(visit)).toBe("contactMethod");
    const ready = { ...details, request: "call", contactMethod: "call" } as const;
    expect(furthestRequestStep(ready)).toBe("details");
    expect(furthestRequestStep({ ...ready, name: "Test Shopper" })).toBe("send");
  });
});
