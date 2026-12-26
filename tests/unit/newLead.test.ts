import { describe, expect, it } from "vitest";
import { visitDays } from "@/leads/californiaDay";
import { checkNewLead, readMobile, type Details, type TypedRequest } from "@/leads/newLead";
import { typedRequest } from "../madeUpRequest";

// Eight in the evening on December 23 in California, already the 24th in Europe.
const now = new Date("2026-12-24T04:00:00Z");

function check(details: Partial<Details>, rest: Partial<TypedRequest> = {}, askIncome = false) {
  const typed = typedRequest({ ...rest, details });
  return checkNewLead(typed, { askIncome, now });
}

describe("visitDays", () => {
  it("offers the next seven days in Southern California", () => {
    expect(visitDays(now)).toEqual([
      "2026-12-24", "2026-12-25", "2026-12-26", "2026-12-27",
      "2026-12-28", "2026-12-29", "2026-12-30",
    ]);
  });

  it("stays right when the clocks change", () => {
    expect(visitDays(new Date("2027-03-13T20:00:00Z"))).toHaveLength(7);
    expect(visitDays(new Date("2027-03-13T20:00:00Z"))[1]).toBe("2027-03-15");
  });
});

describe("readMobile", () => {
  it.each(["9515550100", "(951) 555-0100", "+1 951.555.0100", "1-951-555-0100"])(
    "reads %s",
    (typed) => expect(readMobile(typed)).toBe("951-555-0100"),
  );

  it.each(["", "555-0100", "0515550100", "951555010", "95155501000", "951-555-01OO"])(
    "refuses %s",
    (typed) => expect(readMobile(typed)).toBeNull(),
  );
});

describe("checkNewLead", () => {
  it("names everything that is missing", () => {
    const empty = { request: null, contactMethod: null, name: " ", mobile: "" };
    expect(check(empty, { agreed: false }).problems).toEqual([
      "request", "name", "consent",
    ]);
    expect(check({ ...empty, request: "visit" }).problems).toEqual(["contactMethod", "name"]);
  });

  it("asks only for the mobile number or the email it will use", () => {
    const visit = { request: "visit", visitDay: "2026-12-24" } as const;
    for (const request of [{ request: "call" } as const, visit]) {
      const byEmail = { ...request, contactMethod: "email", mobile: "" } as const;
      expect(check(byEmail).problems).toEqual(["email"]);
      expect(check({ ...byEmail, email: "shopper@example.com" }).problems).toEqual([]);
      expect(check({ ...request, contactMethod: "text", mobile: "" }).problems).toEqual(["mobile"]);
    }
  });

  it("leaves out what the form was not showing", () => {
    const { lead } = check({
      email: "not shown", visitDay: "2026-12-25",
    });
    expect(lead).toMatchObject({ email: null, visitDay: null });
  });

  it.each([
    [{ visitDay: null }, []],
    [{ visitDay: "2026-12-23" }, ["visitDay"]],
    [{ visitDay: "2026-12-31" }, ["visitDay"]],
    [{ visitDay: "2026-12-30" }, []],
  ])("a visit with %o has the problems %o", (visit, problems) => {
    expect(check({ request: "visit", ...(visit as Partial<Details>) }).problems).toEqual(problems);
  });

  it("keeps an income range only while the question is on, and never needs one", () => {
    expect(check({ incomeRange: "from3000" }).lead?.incomeRange).toBeNull();
    expect(check({ incomeRange: "from3000" }, {}, true).lead?.incomeRange).toBe("from3000");
    expect(check({ incomeRange: null }, {}, true).problems).toEqual([]);
  });

  it("keeps no income for someone who needs no dealership loan", () => {
    const income = { incomeRange: "from3000", incomeSource: "job", incomeTime: "from2years" } as const;
    const nothing = { incomeRange: null, incomeSource: null, incomeTime: null };
    for (const payment of ["cash", "ownBank"] as const) {
      expect(check({ ...income, payment }, {}, true).lead).toMatchObject(nothing);
    }
    expect(check({ ...income, payment: "notSure" }, {}, true).lead).toMatchObject(income);
  });

  it("keeps where income comes from only while the question is on", () => {
    const income = { incomeSource: "job", incomeTime: "from2years" } as const;
    expect(check(income).lead).toMatchObject({ incomeSource: null, incomeTime: null });
    expect(check(income, {}, true).lead).toMatchObject(income);
    // For how long means nothing without a source
    expect(check({ incomeTime: "from2years" }, {}, true).lead?.incomeTime).toBeNull();
  });

  it("keeps the best time to call only for a call", () => {
    expect(check({ callTime: "evening" }).lead?.callTime).toBe("evening");
    expect(check({ callTime: "evening", contactMethod: "text" }).lead?.callTime).toBeNull();
    const visit = { request: "visit", visitDay: "2026-12-30" } as const;
    expect(check({ ...visit, callTime: "evening" }).lead?.callTime).toBeNull();
  });

  it("keeps a trade-in and a way to pay, and needs neither", () => {
    const answers = { tradeIn: "stillPaying", payment: "ownBank" } as const;
    expect(check(answers).lead).toMatchObject(answers);
    expect(check({}).lead).toMatchObject({ tradeIn: null, payment: null });
    expect(check({ tradeIn: "a boat" as never }).lead?.tradeIn).toBeNull();
  });

  it("keeps how soon and a down payment, and needs neither", () => {
    const answers = { timing: "thisMonth", downPayment: 0 } as const;
    expect(check(answers).lead).toMatchObject(answers);
    expect(check({}).lead).toMatchObject({ timing: null, downPayment: null });
    expect(check({ downPayment: 750 as never }).lead?.downPayment).toBeNull();
    // Someone who pays the whole price puts nothing "down"
    expect(check({ ...answers, payment: "cash" }).lead?.downPayment).toBeNull();
  });

  it("keeps a price range, and does not need one", () => {
    expect(check({ priceRange: "from15000" }).lead?.priceRange).toBe("from15000");
    expect(check({}).lead?.priceRange).toBeNull();
    expect(check({ priceRange: "$17,500" as never }).lead?.priceRange).toBeNull();
  });

  it("refuses cars and ZIP codes the form cannot send", () => {
    expect(() => check({}, { carUse: "racing" as never })).toThrow();
    expect(() => check({}, { zipCode: "9255" })).toThrow();
  });
});
