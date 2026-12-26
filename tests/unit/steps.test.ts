import { describe, expect, it } from "vitest";
import { visitDays } from "@/leads/californiaDay";
import { contactSteps, furthestRequestStep, listSteps, placeOf, REQUEST_LENGTH } from "@/shopper/requestSteps";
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

  it("goes to the deciding question when the one asked for no longer applies", () => {
    const steps = allSteps({ ...unanswered, payment: "cash", request: "call", contactMethod: "text" }, true);
    const texted = { ...found, steps, furthest: "details" } as const;
    expect(stepToShow("callTime", texted)).toBe("request");
    expect(stepToShow("visitDay", texted)).toBe("request");
    expect(stepToShow("downPayment", texted)).toBe("payment");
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

  it("asks for a day and how to confirm it only for a visit, and for a time only for a call", () => {
    const between = (answers: Pick<typeof details, "request" | "contactMethod">) => {
      const steps = contactSteps(answers);
      return steps.slice(steps.indexOf("request") + 1, steps.indexOf("details"));
    };
    expect(between({ request: "call", contactMethod: "call" })).toEqual(["callTime"]);
    for (const contactMethod of ["text", "email"] as const) {
      expect(between({ request: "call", contactMethod })).toEqual([]);
    }
    for (const contactMethod of [null, "call", "email"] as const) {
      expect(between({ request: "visit", contactMethod })).toEqual(["visitDay", "contactMethod"]);
    }
  });

  it("does not ask about a down payment for someone who pays the whole price", () => {
    expect(listSteps({ payment: "cash", incomeSource: null }, false)).toEqual(["payment", "tradeIn"]);
  });

  it("asks about income only while that is on, and only for a loan", () => {
    const job = { payment: "dealerFinancing", incomeSource: "job" } as const;
    expect(listSteps(job, false)).toEqual(["payment", "downPayment", "tradeIn"]);
    expect(listSteps(job, true)).toContain("incomeTime");
    expect(listSteps({ ...job, incomeSource: null }, true)).toContain("incomeSource");
    expect(listSteps({ ...job, incomeSource: null }, true)).not.toContain("incomeTime");
    expect(listSteps({ ...job, payment: null }, true)).toContain("incomeRange");
    for (const payment of ["cash", "ownBank"] as const) {
      expect(listSteps({ ...job, payment }, true)).not.toContain("incomeRange");
      expect(listSteps({ ...job, payment }, true)).not.toContain("incomeSource");
    }
    expect(listSteps({ ...job, payment: "ownBank" }, true)).toContain("downPayment");
  });

  it("never counts down along the way, whatever they answer", () => {
    const answers = [
      { payment: "cash", request: "call", contactMethod: "text" },
      { payment: "notSure", request: "call", contactMethod: "call" },
      { payment: "ownBank", request: "visit", contactMethod: "call", incomeSource: "job" },
      { payment: null, request: "call", contactMethod: "email", incomeSource: "job" },
    ] as const;
    for (const given of answers) {
      for (const askIncome of [false, true]) {
        const list = listSteps({ ...details, ...given }, askIncome);
        for (const steps of [list, contactSteps({ ...details, ...given })]) {
          const places = steps.map((step) => placeOf(step, askIncome));
          const numbers = places.map(({ number }) => number);
          expect(numbers).toEqual([...numbers].sort());
          expect(numbers[0]).toBe(1);
          expect(new Set(places.map(({ count }) => count))).toEqual(new Set([numbers.at(-1)]));
        }
      }
    }
    // What the ZIP code screen promises
    expect(placeOf("priceRange", false)).toEqual({ number: 1, count: REQUEST_LENGTH });
  });

  it("stops at the first question that cannot be skipped", () => {
    expect(furthestRequestStep(details)).toBe("request");
    expect(furthestRequestStep({ ...details, request: "call" })).toBe("request");
    // No day yet is fine, but one that has passed is not
    expect(furthestRequestStep({ ...details, request: "visit" })).toBe("contactMethod");
    const past = { ...details, request: "visit", visitDay: "2026-01-01" } as const;
    expect(furthestRequestStep(past)).toBe("visitDay");
    const visit = { ...details, request: "visit", visitDay: visitDays()[0] } as const;
    expect(furthestRequestStep(visit)).toBe("contactMethod");
    const ready = { ...details, request: "call", contactMethod: "call" } as const;
    expect(furthestRequestStep(ready)).toBe("details");
    expect(furthestRequestStep({ ...ready, name: "Test Shopper" })).toBe("send");
  });
});
