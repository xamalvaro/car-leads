import { describe, expect, it } from "vitest";
import { isPrice, messageLink, offerMessage, sendsBy } from "@/leads/offerMessage";
import { leadSummary } from "@/leads/leadSummary";
import type { Car } from "@/stock/car";
import { wordsFor } from "@/words/words";

const crv: Car = {
  id: "T1", year: 2021, make: "Honda", model: "CR-V", trim: "EX", bodyType: "suv", miles: 39400, price: 26400,
  listing: null,
};
const rav4: Car = { ...crv, id: "T2", make: "Toyota", model: "RAV4", trim: null, price: 25900 };
const lead: Parameters<typeof offerMessage>[0]["lead"] = {
  name: "Test Shopper", priceRange: null, request: "call", visitDay: null, contactMethod: "text",
  status: "new", history: [],
};
const shared = { lead, dealerName: "Sample Motors", again: false };

describe("offerMessage", () => {
  it("lists each car with its total price, and says what is extra", () => {
    const { body } = offerMessage({ ...shared, language: "en", cars: [crv, rav4] });
    expect(body).toContain("Hi Test, this is Sample Motors.\nHere are 2 cars");
    expect(body).toContain("1. 2021 Honda CR-V EX, 39,400 miles, $26,400\n2. 2021 Toyota RAV4, 39,400 miles, $25,900");
    expect(body).toContain("Taxes and government fees are extra");
  });

  it("gives each car's listing under it, but only a normal web address", () => {
    const listing = "https://dealer.example/cars/T1";
    const cars = [{ ...crv, listing }, { ...rav4, listing: "javascript:alert(1)" }];
    const { body } = offerMessage({ ...shared, language: "en", cars });
    expect(body).toContain(`$26,400\n${listing}\n2. 2021 Toyota RAV4`);
    expect(body).not.toContain("javascript");
  });

  it("says which car costs more than the price range they chose, and nothing about a cheaper one", () => {
    const cars = [{ ...crv, price: 21000 }, { ...rav4, price: 19000 }, { ...rav4, price: 14000 }];
    const { body } = offerMessage({
      ...shared, lead: { ...lead, priceRange: "from15000" }, language: "en", cars,
    });
    expect(body).toContain("$21,000 (above the price range you chose)");
    expect(body).toMatch(/\$19,000$/m);
    expect(body).toMatch(/\$14,000$/m);
  });

  it("does not greet as if for the first time when they already got cars", () => {
    const more = { ...shared, again: true };
    const { body } = offerMessage({ ...more, language: "en", cars: [crv, rav4] });
    expect(body).toContain("Hi Test, it’s Sample Motors again.\nHere are 2 more cars");
    expect(offerMessage({ ...more, language: "es", cars: [crv] }).body)
      .toContain("Hola otra vez, Test. Te escribimos de Sample Motors.\nAquí va un auto más");
  });

  // December 26 in Southern California, already the 27th in UTC.
  const at = new Date("2026-12-27T05:00:00Z");
  it.each([
    ["2026-12-26", "You asked to visit on Sat, Dec 26. What time suits you?", "¿A qué hora te queda bien?"],
    ["2026-12-25", "You asked to visit on Fri, Dec 25. Would you still like to come?", "¿Todavía quieres venir?"],
    [null, "You asked to visit. Which day suits you?", "¿Qué día te queda bien?"],
  ])("asks about the visit they wanted on %s", (visitDay, english, spanish) => {
    const visit = { ...lead, request: "visit" as const, visitDay };
    const body = (language: "en" | "es", changes: object = {}) =>
      offerMessage({ ...shared, lead: { ...visit, ...changes }, language, at, cars: [crv] }).body;
    expect(body("en")).toContain(`\n${english}\n`);
    expect(body("es")).toContain(spanish);
    // Someone who was there, or wanted no visit, is not asked.
    expect(body("en", { status: "came_in" })).not.toContain("You asked to visit");
    expect(body("en", { request: "call" })).not.toContain("You asked to visit");
    // What went out before they came in still reads as it did.
    const came = {
      before: { status: "new", badReason: null }, after: { status: "came_in", badReason: null },
      call: null, undoes: null, by: "person@example.com", at: new Date(at.getTime() + 1000),
    };
    expect(body("en", { status: "came_in", history: [came] })).toContain(english);
  });

  it("is in the shopper's language, and speaks of one car when it is one", () => {
    const { subject, body } = offerMessage({ ...shared, language: "es", cars: [crv] });
    expect(subject).toBe("Autos de Sample Motors");
    expect(body).toContain("Este auto lo elegimos para ti:");
    expect(body).toContain("39,400 millas, $26,400");
  });
});

describe("messageLink", () => {
  const message = { subject: "Cars & more", body: "Hi & welcome\n$1?" };

  it("opens a text to a shopper with a mobile number", () => {
    const shopper = { contactMethod: "call", mobile: "951-555-0100", email: null } as const;
    expect(messageLink(shopper, message)).toBe(
      "sms:+19515550100?&body=Hi%20%26%20welcome%0A%241%3F",
    );
  });

  it("opens an email that nothing typed by the shopper can change", () => {
    const shopper = { contactMethod: "email", mobile: null, email: "a?bcc=b@example.com" } as const;
    expect(messageLink(shopper, message)).toBe(
      "mailto:a%3Fbcc%3Db%40example.com?subject=Cars%20%26%20more&body=Hi%20%26%20welcome%0A%241%3F",
    );
  });

  it("follows how they want to be contacted", () => {
    const both = { mobile: "951-555-0100", email: "a@example.com" };
    expect(sendsBy({ ...both, contactMethod: "email" })).toBe("email");
    expect(sendsBy({ ...both, contactMethod: "text" })).toBe("text");
    expect(sendsBy({ ...both, mobile: null, contactMethod: "text" })).toBe("email");
  });
});

it.each([[17000, true], [0, false], [-5, false], [1.5, false], [NaN, false], ["17000", false], [1e6, false]])(
  "isPrice(%j) is %j",
  (price, expected) => expect(isPrice(price)).toBe(expected),
);

describe("leadSummary", () => {
  const nothing = {
    carUse: "family", priceRange: null, downPayment: null, timing: null, tradeIn: null, payment: null,
    request: "call", visitDay: null, callTime: null, contactMethod: "call", language: "es",
  } as const;
  const summary = (told: object, language: "en" | "es" = "en") =>
    leadSummary({ ...nothing, ...told }, language, wordsFor(language));

  it("puts everything they told us in one line", () => {
    const told = {
      priceRange: "from15000", downPayment: 2000, timing: "thisWeek", tradeIn: "paidOff",
      payment: "cash", callTime: "evening",
    };
    expect(summary(told)).toBe(
      "Family car, $15,000 to $19,999, $2,000 down, needs it this week, paid-off trade-in, pays cash, " +
        "call in the evening, speaks Spanish.",
    );
    expect(summary(told, "es")).toContain("lo necesita esta semana, deja a cuenta un auto ya pagado");
  });

  it("leaves no gap or guess where they skipped a question", () => {
    expect(summary({})).toBe("Family car, wants a call, speaks Spanish.");
    // What an old document lacks, and answers that say nothing.
    expect(summary({ timing: undefined, downPayment: undefined, tradeIn: "none", payment: "notSure" }))
      .toBe("Family car, wants a call, speaks Spanish.");
    expect(summary({ downPayment: 0, priceRange: "under15000" }))
      .toBe("Family car, less than $15,000, nothing to put down yet, wants a call, speaks Spanish.");
    expect(summary({ downPayment: 5000 })).toContain("$5,000 or more down");
  });

  it("goes by a visit first, with or without a day, and otherwise by how to contact them", () => {
    expect(summary({ request: "visit", visitDay: "2026-12-27" })).toContain("wants to visit on Sun, Dec 27,");
    expect(summary({ request: "visit" })).toContain("wants to visit,");
    expect(summary({ contactMethod: "text", callTime: "evening" })).toBe("Family car, wants a text, speaks Spanish.");
    expect(summary({ request: "something new", contactMethod: "email" })).toContain("car, wants an email,");
  });
});
